import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAuthenticatedUser, getUserPermissions } from '@/lib/auth';
import { resolveTransferStage, PROSPECT_STAGE_ID } from '@/lib/prospectTransfer';

export async function POST(req: Request) {
  try {
    const userPayload = getAuthenticatedUser(req);
    if (!userPayload) {
      return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 401 });
    }

    const userPermissions = await getUserPermissions(userPayload.id);
    const canAssign = userPermissions.includes('leads:assign') || 
                      userPermissions.includes('sales:lead_assign') || 
                      ['admin', 'director'].includes(userPayload.role);

    if (!canAssign) {
      return NextResponse.json(
        { success: false, message: 'Forbidden. You do not have permission to assign or reassign leads.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { leadIds, assigneeId, targetUserId, assignedManagerId, assignedTlId, assignedConsultantId, status } = body;

    if (!Array.isArray(leadIds) || leadIds.length === 0) {
      return NextResponse.json({ success: false, message: 'Please select at least one lead.' }, { status: 400 });
    }

    const singleAssigneeId = assigneeId || targetUserId;
    const updateData: any = {};

    if (singleAssigneeId !== undefined && singleAssigneeId !== 'UNCHANGED') {
      if (singleAssigneeId === null || singleAssigneeId === '' || singleAssigneeId === 'UNASSIGN') {
        updateData.assignedManagerId = null;
        updateData.assignedTlId = null;
        updateData.assignedConsultantId = null;
      } else {
        const targetIdNum = Number(singleAssigneeId);
        const { resolveHierarchyAssignments } = await import('@/lib/hierarchy');
        const resolved = await resolveHierarchyAssignments(targetIdNum);
        updateData.assignedManagerId = resolved.assignedManagerId;
        updateData.assignedTlId = resolved.assignedTlId;
        updateData.assignedConsultantId = resolved.assignedConsultantId;
      }
    } else {
      if (assignedManagerId !== undefined) {
        updateData.assignedManagerId = assignedManagerId === null || assignedManagerId === '' || assignedManagerId === 'UNASSIGN' ? null : Number(assignedManagerId);
      }
      if (assignedTlId !== undefined) {
        updateData.assignedTlId = assignedTlId === null || assignedTlId === '' || assignedTlId === 'UNASSIGN' ? null : Number(assignedTlId);
      }
      if (assignedConsultantId !== undefined) {
        updateData.assignedConsultantId = assignedConsultantId === null || assignedConsultantId === '' || assignedConsultantId === 'UNASSIGN' ? null : Number(assignedConsultantId);
      }
    }

    if (status !== undefined && status !== null && status !== 'UNCHANGED') {
      if (Number(status) === 0) {
        return NextResponse.json(
          { success: false, message: 'Cannot manually move leads to Uninitiated (Stage 0).' },
          { status: 400 }
        );
      }
      updateData.status = Number(status);
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ success: false, message: 'No assignment or status changes specified.' }, { status: 400 });
    }

    const isAdmin = ['admin', 'director'].includes(userPayload.role) || userPayload.role?.startsWith('admin:');

    if (status !== undefined && status !== null && Number(status) === 1) {
      if (!isAdmin) {
        return NextResponse.json({
          success: false,
          message: 'Forbidden. Reverting leads to Fresh Lead status can only be performed by an Admin.'
        }, { status: 403 });
      }

      // Reverting to Fresh Lead automatically returns the lead to Unassigned
      updateData.assignedManagerId = null;
      updateData.assignedTlId = null;
      updateData.assignedConsultantId = null;
      updateData.assignedTeamId = null;
    }

    if (!isAdmin) {
      const { getSubordinateIds } = await import('@/lib/hierarchy');
      const subordinateIds = await getSubordinateIds(userPayload.id);

      const targetAssigneeId = singleAssigneeId !== undefined && singleAssigneeId !== 'UNCHANGED' && singleAssigneeId !== null && singleAssigneeId !== '' && singleAssigneeId !== 'UNASSIGN'
        ? Number(singleAssigneeId)
        : (updateData.assignedConsultantId ?? updateData.assignedTlId ?? updateData.assignedManagerId);

      if (targetAssigneeId && targetAssigneeId !== userPayload.id && !subordinateIds.includes(targetAssigneeId)) {
        return NextResponse.json({
          success: false,
          message: 'Forbidden. You can only assign leads to yourself or team members in your hierarchy tree.'
        }, { status: 403 });
      }
    }

    // Fetch leads to inspect their current statuses and assignments
    const leads = await prisma.lead.findMany({
      where: { id: { in: leadIds } },
      select: { id: true, status: true, leadCode: true, assignedManagerId: true, assignedTlId: true, assignedConsultantId: true },
    });

    // Update leads inside a database transaction to calculate promotion individually
    const result = await prisma.$transaction(async (tx) => {
      const logEntries: any[] = [];

      if (Number(status) === 1) {
        // 1. Deactivate all active assignments in EmployeeAssignment table for target leads
        await tx.employeeAssignment.updateMany({
          where: { leadId: { in: leadIds }, isActive: true },
          data: { isActive: false },
        });

        // 2. Erase all associated orders and sub-records
        const orders = await tx.order.findMany({
          where: { leadId: { in: leadIds } },
          select: { id: true },
        });
        const orderIds = orders.map(o => o.id);
        if (orderIds.length > 0) {
          await tx.installationImage.deleteMany({ where: { orderId: { in: orderIds } } });
          await tx.orderDocument.deleteMany({ where: { orderId: { in: orderIds } } });
          await tx.payment.deleteMany({ where: { orderId: { in: orderIds } } });
          await tx.order.deleteMany({ where: { id: { in: orderIds } } });
        }

        // 3. Delete meeting bookings, tasks, and activities
        await tx.meetingBooking.deleteMany({ where: { leadId: { in: leadIds } } });
        await tx.leadTask.deleteMany({ where: { leadId: { in: leadIds } } });
        await tx.activity.deleteMany({ where: { leadId: { in: leadIds } } });

        // 4. Wipe previous activity and audit logs
        await tx.leadActivityLog.deleteMany({ where: { leadId: { in: leadIds } } });
        await tx.auditLog.deleteMany({ where: { leadId: { in: leadIds } } });

        // 5. Reset pipeline & sub-status fields
        updateData.statusSub = null;
        updateData.isUnreachable = false;
        updateData.isActive = true;
        updateData.followupAt = null;
      }

      const autoPromoteLeadIds: number[] = [];
      const prospectLeadIds: number[] = [];
      const prospectReactivateIds: number[] = [];
      const standardLeadIds: number[] = [];
      const hasExplicitStatus = status !== undefined && status !== null && status !== 'UNCHANGED';
      const hasAnyNewAssignee =
        updateData.assignedManagerId !== undefined ||
        updateData.assignedTlId !== undefined ||
        updateData.assignedConsultantId !== undefined;

      for (const lead of leads) {
        const finalManagerId = updateData.assignedManagerId !== undefined ? updateData.assignedManagerId : lead.assignedManagerId;
        const finalTlId = updateData.assignedTlId !== undefined ? updateData.assignedTlId : lead.assignedTlId;
        const finalConsId = updateData.assignedConsultantId !== undefined ? updateData.assignedConsultantId : lead.assignedConsultantId;

        let newStatus = hasExplicitStatus ? Number(status) : lead.status;
        let movedToProspect = false;

        if (!hasExplicitStatus) {
          const transferRes = resolveTransferStage({
            currentStatus: lead.status,
            oldConsultantId: lead.assignedConsultantId,
            newConsultantId: updateData.assignedConsultantId !== undefined ? finalConsId : null,
            hasAnyNewAssignee: hasAnyNewAssignee && (finalManagerId !== null || finalTlId !== null || finalConsId !== null),
          });
          newStatus = transferRes.nextStatus;
          movedToProspect = transferRes.movedToProspect;

          if (newStatus === 1 && lead.status === 0) {
            autoPromoteLeadIds.push(lead.id);
          } else if (newStatus === PROSPECT_STAGE_ID && movedToProspect) {
            if (transferRes.reactivated) {
              prospectReactivateIds.push(lead.id);
            } else {
              prospectLeadIds.push(lead.id);
            }
          } else {
            standardLeadIds.push(lead.id);
          }
        } else {
          standardLeadIds.push(lead.id);
        }

        if (Number(status) === 1) {
          logEntries.push({
            leadId: lead.id,
            userId: userPayload.id,
            fromStatus: null,
            toStatus: 1,
            remark: `Lead #${lead.leadCode || lead.id} created in system.`,
          });
        } else {
          logEntries.push({
            leadId: lead.id,
            userId: userPayload.id,
            fromStatus: lead.status,
            toStatus: newStatus,
            remark: hasExplicitStatus
              ? `Bulk updated pipeline status to Stage ${status} (${userPayload.name}).`
              : `Bulk updated team assignments. Updated fields: ${Object.keys(updateData).join(', ')}.${
                  newStatus === 1 && lead.status === 0
                    ? ' Status auto-promoted to Fresh Lead.'
                    : movedToProspect
                    ? ` Moved from Stage ${lead.status} to Prospect on reassignment.`
                    : ''
                }`,
          });
        }
      }

      if (autoPromoteLeadIds.length > 0) {
        await tx.lead.updateMany({
          where: { id: { in: autoPromoteLeadIds } },
          data: { ...updateData, status: 1 },
        });
      }

      if (prospectLeadIds.length > 0) {
        await tx.lead.updateMany({
          where: { id: { in: prospectLeadIds } },
          data: { ...updateData, status: PROSPECT_STAGE_ID },
        });
      }

      if (prospectReactivateIds.length > 0) {
        await tx.lead.updateMany({
          where: { id: { in: prospectReactivateIds } },
          data: { ...updateData, status: PROSPECT_STAGE_ID, isActive: true },
        });
      }

      if (standardLeadIds.length > 0) {
        await tx.lead.updateMany({
          where: { id: { in: standardLeadIds } },
          data: updateData,
        });
      }

      if (logEntries.length > 0) {
        await tx.leadActivityLog.createMany({
          data: logEntries,
        });
      }

      return { count: leads.length };
    }, {
      maxWait: 10000,
      timeout: 30000,
    });

    return NextResponse.json({
      success: true,
      message: `Successfully reassigned ${result.count} lead(s).`,
      count: result.count,
    });
  } catch (error: any) {
    console.error('Bulk lead assign error:', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error', errors: { details: error.message } },
      { status: 500 }
    );
  }
}
