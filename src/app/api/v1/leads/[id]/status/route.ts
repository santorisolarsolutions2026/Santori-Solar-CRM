import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAuthenticatedUser, getUserPermissions, getUserSession } from '@/lib/auth';

// Transition validation matrix
const TRANSITIONS: Record<number, { to: number[]; roles: string[] }> = {
  1: { to: [2, 3, 4, 5, 6, 8, 10, 11], roles: ['consultant', 'psa', 'tl', 'manager'] },
  2: { to: [2, 3, 4, 5, 6, 8, 10, 11], roles: ['consultant', 'psa'] },
  3: { to: [3, 4, 5, 6, 7, 8, 10, 11], roles: ['consultant', 'psa'] },
  4: { to: [3], roles: ['manager', 'admin', 'director', 'sales_head'] }, // reactivate only
  5: { to: [2, 3, 4, 6, 8, 10, 11], roles: ['consultant', 'psa'] },
  6: { to: [], roles: [] }, // terminal
  7: { to: [3, 4, 5, 6, 8], roles: ['consultant', 'tl', 'manager'] },
  8: { to: [9, 14], roles: ['consultant', 'tl'] },
  9: { to: [3, 4, 8, 9, 13, 14], roles: ['consultant', 'tl', 'manager'] },
  10: { to: [2, 3, 4, 5, 6, 8], roles: ['consultant', 'psa'] },
  11: { to: [2, 3, 4, 5, 6, 8], roles: ['consultant', 'psa'] },
  12: { to: [], roles: [] }, // terminal
  13: { to: [13], roles: ['operations', 'manager', 'admin', 'director', 'sales_head'] }, // terminal but allows installation status self-transition
  14: { to: [3, 4, 6, 12], roles: ['consultant', 'tl', 'manager'] },
  16: { to: [2, 3, 4, 5, 6, 8, 10, 11], roles: ['consultant', 'psa', 'tl', 'manager'] },
};

// Helper to generate order code
function getLeadDepartment(statusNum: number, orderStatus: string | null): string {
  if ([1, 2, 3, 5, 7, 10, 11, 16].includes(statusNum)) return 'PSA';
  if ([8, 9, 14].includes(statusNum)) return 'Sales';
  if (statusNum === 13) {
    if (orderStatus === 'submitted') return 'Finance';
    if (['finance_verified', 'ops_assigned', 'completed'].includes(orderStatus || '')) return 'Operations';
  }
  return 'Admin';
}

async function generateOrderCode() {
  const lastOrder = await prisma.order.findFirst({
    orderBy: { id: 'desc' },
    select: { id: true },
  });
  let nextId = (lastOrder?.id || 0) + 1;
  let attempts = 0;
  const maxAttempts = 15;

  while (attempts < maxAttempts) {
    const code = `ORD-${String(nextId).padStart(5, '0')}`;
    const existing = await prisma.order.findUnique({
      where: { orderCode: code },
      select: { id: true },
    });
    if (!existing) {
      return code;
    }
    nextId++;
    attempts++;
  }
  return `ORD-${Date.now()}`;
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userPayload = getAuthenticatedUser(req);
    if (!userPayload) {
      return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 401 });
    }

    const { id } = await params;
    const leadId = parseInt(id, 10);
    if (isNaN(leadId)) {
      return NextResponse.json({ success: false, message: 'Invalid Lead ID.' }, { status: 400 });
    }

    const lead = await prisma.lead.findUnique({
      where: { id: leadId },
    });

    if (!lead) {
      return NextResponse.json({ success: false, message: 'Lead not found.' }, { status: 404 });
    }

    const body = await req.json();
    const { to_status, remark, sub_status, followup_at, formB, formC, clearHistory, rescheduleDate, rescheduleTime, isDialerCall, callDurationSec } = body;

    const toStatusNum = parseInt(to_status, 10);
    if (isNaN(toStatusNum) || toStatusNum < 1 || toStatusNum > 14) {
      return NextResponse.json({ success: false, message: 'Invalid target status.' }, { status: 400 });
    }

    const { role: userRole, permissions: userPermissions, department } = await getUserSession(userPayload.id);

    // Revert to Fresh Lead (Stage 1) restriction check: Only Admin / Director can perform this action
    const isUserAdmin = ['admin', 'director'].includes(userPayload.role) || userPayload.role?.startsWith('admin:');
    if (toStatusNum === 1) {
      if (!isUserAdmin) {
        return NextResponse.json({
          success: false,
          message: 'Forbidden. Reverting a lead to Fresh Lead status can only be performed by an Admin.'
        }, { status: 403 });
      }
    }

    const hasChangeStatus = userPermissions.includes('leads:change_status') || userPermissions.includes('sales:stage_change') || isUserAdmin || department?.name === 'IT';
    const isInstallationUpdate = toStatusNum === 13 && lead.status === 13 && userPermissions.includes('orders:submit_installation');

    if (!hasChangeStatus && !isInstallationUpdate) {
      return NextResponse.json({ success: false, message: 'Forbidden. You do not have permission to change lead status.' }, { status: 403 });
    }

    if (toStatusNum === 8) {
      const hasBookMeeting = userPermissions.includes('sales:meeting_book') || userPermissions.includes('leads:book_meeting') || isUserAdmin || department?.name === 'IT';
      if (!hasBookMeeting) {
        return NextResponse.json({ success: false, message: 'Forbidden. You do not have permission to book customer meetings.' }, { status: 403 });
      }
    }

    if (!remark) {
      return NextResponse.json({ success: false, message: 'Remark is mandatory for status change.' }, { status: 400 });
    }

    // Check if lead is unassigned and locked
    const isLeadUnassigned = !lead.assignedConsultantId && !lead.assignedTlId && !lead.assignedManagerId;
    if (isLeadUnassigned && toStatusNum !== 1 && toStatusNum !== 0) {
      if (!formB?.assignedExecutiveId && !formB?.assignedMemberId) {
        return NextResponse.json({
          success: false,
          message: 'This lead is unassigned and locked. Please assign a team member before changing status or taking actions.'
        }, { status: 400 });
      }
    }

    // Verify Department Ownership / Hierarchy Ownership
    const userDeptName = department?.name || '';
    const leadOrder = await prisma.order.findFirst({ where: { leadId } });
    const leadDeptName = getLeadDepartment(lead.status, leadOrder?.status || null);

    const isDeptMember = userDeptName === leadDeptName || (userDeptName === 'Sales' && leadDeptName === 'PSA') || (userDeptName === 'PSA' && leadDeptName === 'Sales');
    const isAdminOrIt = isUserAdmin || userDeptName === 'IT' || userDeptName === 'Admin';

    const { getSubordinateIds } = await import('@/lib/hierarchy');
    const subordinateIds = await getSubordinateIds(userPayload.id);
    const allowedHierarchyIds = [userPayload.id, ...subordinateIds];
    const isAssignedToHierarchy = [lead.assignedConsultantId, lead.assignedTlId, lead.assignedManagerId, lead.createdById]
      .filter(Boolean)
      .some(id => allowedHierarchyIds.includes(id!));

    if (!isDeptMember && !isAdminOrIt && !isAssignedToHierarchy) {
      return NextResponse.json({
        success: false,
        message: `Forbidden. Only members of the ${leadDeptName} department or supervisors in the reporting hierarchy can update this lead right now.`
      }, { status: 403 });
    }

    // Prepare updates
    const updateData: any = {
      status: toStatusNum,
      updatedAt: new Date(),
    };

    // When a lead is changed/reverted to Fresh, it automatically becomes UNASSIGNED
    if (toStatusNum === 1 || toStatusNum === 0) {
      updateData.assignedConsultantId = null;
      updateData.assignedTlId = null;
      updateData.assignedManagerId = null;
      updateData.assignedTeamId = null;
    }

    let meetingBookingData: any = null;
    let orderCreationData: any = null;
    let finalStatusNum = toStatusNum;

    // Mandatory Task Rule Verification (Sales to Finance check)
    if (toStatusNum === 13) {
      const uncompletedTasks = await prisma.leadTask.findMany({
        where: {
          leadId,
          isMandatory: true,
          isCompleted: false,
          stageNum: 9, // Sales tasks
        },
      });
      if (uncompletedTasks.length > 0) {
        return NextResponse.json({
          success: false,
          message: `Cannot transition to Finance queue. The following mandatory Sales tasks are incomplete: ${uncompletedTasks.map(t => t.taskName).join(', ')}.`
        }, { status: 400 });
      }
    }

    // 1. Transition Checks (Admin, Director, and Sales Head can bypass standard matrix, but must follow terminal constraints)
    const isAdminOrSalesHead = ['admin', 'director', 'sales_head'].includes(userPayload.role) || userPermissions.includes('leads:view_all');
    const rule = TRANSITIONS[lead.status];

    // Enforce permission checks for converting leads to orders (Stage 13)
    if (toStatusNum === 13 && !userPermissions.includes('orders:create')) {
      return NextResponse.json({ success: false, message: 'Forbidden. You do not have permission to convert leads to orders.' }, { status: 403 });
    }

    // Block transition to Stage 6 (Already Installed) if a meeting has been booked or completed, or if lead is in Stage 13
    if (toStatusNum === 6) {
      if (lead.status === 13) {
        return NextResponse.json({ success: false, message: 'Cannot mark as Already Installed once the lead is sent to the orders queue.' }, { status: 400 });
      }
      const meetingCount = await prisma.meetingBooking.count({
        where: { leadId },
      });
      if (meetingCount > 0 || lead.status === 8 || lead.status === 9) {
        return NextResponse.json({ success: false, message: 'Cannot mark as Already Installed once a meeting has been booked or completed.' }, { status: 400 });
      }
    }

    if (!isAdminOrSalesHead) {
      if (!rule) {
        return NextResponse.json({ success: false, message: `Invalid source status: ${lead.status}` }, { status: 400 });
      }

      // Check if target status is allowed in pipeline flow
      if (!rule.to.includes(toStatusNum)) {
        return NextResponse.json({ success: false, message: `Transition from stage ${lead.status} to ${toStatusNum} is not allowed.` }, { status: 400 });
      }
    }

    // 2. Specific Form Validations

    // Stage 3 - Follow Up
    if (toStatusNum === 3) {
      if (!sub_status || !['warm', 'hot'].includes(sub_status)) {
        return NextResponse.json({ success: false, message: 'Sub-status (warm/hot) is required for Follow Up stage.' }, { status: 422 });
      }
      if (!followup_at) {
        return NextResponse.json({ success: false, message: 'Follow Up Date & Time is required.' }, { status: 422 });
      }
      updateData.statusSub = sub_status;
      updateData.followupAt = new Date(followup_at);
      updateData.isActive = true;
    }

    // Stage 5 - Call Later
    if (toStatusNum === 5) {
      if (!followup_at) {
        return NextResponse.json({ success: false, message: 'Call Back Date & Time is required.' }, { status: 422 });
      }
      updateData.followupAt = new Date(followup_at);
      updateData.isActive = true;
    }

    // Stage 12 - Can't Fit Solar
    if (toStatusNum === 12) {
      if (!sub_status) {
        return NextResponse.json({ success: false, message: 'Reason is required for Can\'t Fit Solar.' }, { status: 422 });
      }
      updateData.statusSub = sub_status;
      updateData.isActive = false; // Disqualified
    }

    // Stage 4 - Not Interested / Stage 6 - Already Installed
    if (toStatusNum === 4) {
      updateData.isActive = false; // Inactive
    }
    if (toStatusNum === 6) {
      // Check if there are already completed installation images for this order
      const order = await prisma.order.findUnique({
        where: { leadId },
        include: {
          installationImages: {
            where: { status: 'completed' }
          }
        }
      });
      const hasCompletedImages = order && order.installationImages.length > 0;
      updateData.isActive = !hasCompletedImages; // Remains active if no completed images exist yet
    }

    // Stage 8 - Meeting Booked (Form B validation)
    if (toStatusNum === 8) {
      if (!formB) {
        return NextResponse.json({ success: false, message: 'Form B (Meeting Booking Details) is required.' }, { status: 422 });
      }
      let {
        address,
        pinCode,
        mobile,
        mobileAlt,
        meetingDate,
        meetingTime,
        avgMonthlyBill,
        connectionType,
        assignedExecutiveId,
        notes,
      } = formB;

      // Fallback/Resolve connectionType if empty or missing
      if (!connectionType) {
        connectionType = lead.connectionType || 'residential';
      }

      // Fallback/Resolve assignedExecutiveId if empty or missing
      if (!assignedExecutiveId) {
        assignedExecutiveId = lead.assignedConsultantId?.toString() || userPayload.id?.toString() || '';
      }

      const missingFields = [];
      if (!address) missingFields.push('address');
      if (!pinCode) missingFields.push('pinCode');
      if (!mobile) missingFields.push('mobile');
      if (!meetingDate) missingFields.push('meetingDate');
      if (!meetingTime) missingFields.push('meetingTime');
      if (!avgMonthlyBill) missingFields.push('avgMonthlyBill');
      if (!connectionType) missingFields.push('connectionType');
      if (!assignedExecutiveId) missingFields.push('assignedExecutiveId');

      if (missingFields.length > 0) {
        return NextResponse.json({ success: false, message: `Missing required Form B fields: ${missingFields.join(', ')}.` }, { status: 422 });
      }

      // Resolve masked fields if they were submitted by a PSA user
      const resolvedAddress = address === '[Masked for PSA]' ? lead.address : address;
      
      let resolvedMobile = mobile;
      if (mobile.includes('X') || mobile.includes('x')) {
        resolvedMobile = lead.mobile;
      }
      
      let resolvedMobileAlt = mobileAlt;
      if (mobileAlt && (mobileAlt.includes('X') || mobileAlt.includes('x'))) {
        resolvedMobileAlt = lead.mobileAlt;
      }

      // Prevent duplicate bookings on same date and time
      const duplicateBooking = await prisma.meetingBooking.findFirst({
        where: {
          leadId,
          meetingDate,
          meetingTime,
        },
      });
      if (duplicateBooking) {
        return NextResponse.json({ success: false, message: 'A meeting is already booked for this customer at the specified date and time.' }, { status: 400 });
      }

      meetingBookingData = {
        address: resolvedAddress,
        pinCode,
        mobile: resolvedMobile,
        mobileAlt: resolvedMobileAlt,
        meetingDate,
        meetingTime,
        avgMonthlyBill: parseFloat(avgMonthlyBill),
        connectionType,
        assignedExecutiveId: parseInt(assignedExecutiveId, 10),
        notes,
      };

      // Sync lead details with Form B address if updated
      updateData.address = resolvedAddress;
      updateData.pinCode = pinCode;
      updateData.connectionType = connectionType;

      const selectedMemberId = parseInt(assignedExecutiveId || formB.assignedMemberId, 10);
      if (!isNaN(selectedMemberId)) {
        const assignedMember = await prisma.user.findUnique({
          where: { id: selectedMemberId },
          include: { department: true, designation: true },
        });

        if (assignedMember) {
          const { getAncestorIds } = await import('@/lib/hierarchy');
          const ancestorIds = await getAncestorIds(assignedMember.id);
          const ancestors = await prisma.user.findMany({
            where: { id: { in: ancestorIds } },
            include: { department: true, designation: true },
          });

          const desName = (assignedMember.designation?.name || '').toLowerCase();
          const roleLower = (assignedMember.role || '').toLowerCase();

          if (desName.includes('manager') || roleLower === 'manager' || roleLower === 'sales_head') {
            updateData.assignedManagerId = assignedMember.id;
            updateData.assignedTlId = null;
            updateData.assignedConsultantId = null;
          } else if (desName.includes('tl') || desName.includes('team leader') || roleLower === 'tl' || roleLower === 'psa_tl') {
            updateData.assignedTlId = assignedMember.id;
            updateData.assignedConsultantId = null;
            const manager = ancestors.find(a => (a.designation?.name || '').toLowerCase().includes('manager') || a.role === 'manager' || a.role === 'sales_head');
            if (manager) updateData.assignedManagerId = manager.id;
          } else {
            updateData.assignedConsultantId = assignedMember.id;
            const tl = ancestors.find(a => (a.designation?.name || '').toLowerCase().includes('tl') || (a.designation?.name || '').toLowerCase().includes('team leader') || a.role === 'tl' || a.role === 'psa_tl');
            if (tl) updateData.assignedTlId = tl.id;
            const manager = ancestors.find(a => (a.designation?.name || '').toLowerCase().includes('manager') || a.role === 'manager' || a.role === 'sales_head');
            if (manager) updateData.assignedManagerId = manager.id;
          }
        }
      }
    }

    // Stage 9 - Meeting Done (Form C validation)
    if (toStatusNum === 9) {
      if (!formC || !formC.outcome) {
        return NextResponse.json({ success: false, message: 'Form C (Meeting Outcome) is required.' }, { status: 422 });
      }

      const { outcome, remark: formCRemark, sub_status: formCSubStatus, followup_at: formCFollowUpAt } = formC;

      if (outcome === 'sale_done') {
        finalStatusNum = 13;
        updateData.status = 13;
        // Proceed with Stage 13 Setup only if order doesn't exist yet
        const existingOrder = await prisma.order.findUnique({
          where: { leadId },
        });
        if (!existingOrder) {
          const orderCode = await generateOrderCode();
          orderCreationData = {
            orderCode,
            connectionNumber: lead.connectionNumber || '',
            systemSizeKw: 0.0,
            totalValue: 0.0,
            downPayment: 0.0,
            paymentMethod: 'cash',
            remainingMethod: 'cash',
            clientType: 'on_grid',
            subsidyApplicable: false,
            submittedById: userPayload.id,
            status: 'draft',
          };
        }
      } else if (outcome === 'follow_up') {
        finalStatusNum = 3;
        updateData.status = 3;
        if (!formCSubStatus || !['warm', 'hot'].includes(formCSubStatus)) {
          return NextResponse.json({ success: false, message: 'Sub-status (warm/hot) is required for Follow Up outcome.' }, { status: 422 });
        }
        if (!formCFollowUpAt) {
          return NextResponse.json({ success: false, message: 'Follow Up Date & Time is required.' }, { status: 422 });
        }
        updateData.statusSub = formCSubStatus;
        updateData.followupAt = new Date(formCFollowUpAt);
      } else if (outcome === 'not_interested') {
        finalStatusNum = 4;
        updateData.status = 4;
        updateData.statusSub = formCSubStatus || 'Price'; // Dropdown reason
        updateData.isActive = false;
      } else if (outcome === 'meeting_done') {
        finalStatusNum = 9;
        updateData.status = 9;
        if (!formCSubStatus || !['warm', 'hot'].includes(formCSubStatus)) {
          return NextResponse.json({ success: false, message: 'Sub-status (warm/hot) is required for Meeting Done outcome.' }, { status: 422 });
        }
        if (!formCFollowUpAt) {
          return NextResponse.json({ success: false, message: 'Follow Up Date & Time is required.' }, { status: 422 });
        }
        updateData.statusSub = formCSubStatus;
        updateData.followupAt = new Date(formCFollowUpAt);
      } else {
        return NextResponse.json({ success: false, message: 'Invalid outcome selected.' }, { status: 422 });
      }
    }

    // Stage 13 - Direct Sale Done Setup
    if (toStatusNum === 13 && finalStatusNum === 13) {
      // Create draft order if it doesn't exist
      const existingOrder = await prisma.order.findUnique({
        where: { leadId },
      });
      if (!existingOrder) {
        const orderCode = await generateOrderCode();
        orderCreationData = {
          orderCode,
          connectionNumber: lead.connectionNumber || '',
          systemSizeKw: 0.0,
          totalValue: 0.0,
          downPayment: 0.0,
          paymentMethod: 'cash',
          remainingMethod: 'cash',
          clientType: 'on_grid',
          subsidyApplicable: false,
          submittedById: userPayload.id,
          status: 'draft',
        };
      }
    }

    // Stage 14 - Meeting Cancelled (Route to targeted stages)
    let shouldLogMeetingCancelled = false;
    if (toStatusNum === 14) {
      shouldLogMeetingCancelled = true;
      if (sub_status === 'Not Interested') {
        finalStatusNum = 4;
        updateData.statusSub = 'Price';
        updateData.isActive = false;
      } else if (sub_status === 'Reschedule Meeting') {
        if (!rescheduleDate || !rescheduleTime) {
          return NextResponse.json({ success: false, message: 'Reschedule Date and Time are required.' }, { status: 422 });
        }
        finalStatusNum = 8;
        updateData.statusSub = null;
        updateData.followupAt = null;
        updateData.isActive = true;
      } else if (sub_status === 'Book Meeting Again') {
        finalStatusNum = 3;
        updateData.statusSub = 'warm';
        updateData.followupAt = new Date(); // prompt them to book ASAP
        updateData.isActive = true;
      } else if (sub_status === "Can't Fit Solar") {
        finalStatusNum = 12;
        updateData.statusSub = 'Other';
        updateData.isActive = false;
      } else if (sub_status === 'Already Installed') {
        finalStatusNum = 6;
        updateData.isActive = false;
      } else {
        // Just keep it 14 if it's 'Other'
        finalStatusNum = 14;
        updateData.statusSub = sub_status;
      }
      updateData.status = finalStatusNum;
    }

    // 3. Auto-flagging Unreachable Leads
    // Check if new status is DNP (2), call disconnected (10), switch off (11)
    if ([2, 10, 11].includes(finalStatusNum)) {
      // Find the last 4 log entries for this lead
      const pastLogs = await prisma.leadActivityLog.findMany({
        where: { leadId },
        orderBy: { createdAt: 'desc' },
        take: 4,
        select: { toStatus: true },
      });

      // Including the current transition, check if we have 5 consecutive failed attempts
      const allFailed = [finalStatusNum, ...pastLogs.map((l) => l.toStatus)].every((status) =>
        [2, 10, 11].includes(status)
      );

      if (allFailed && pastLogs.length >= 4) {
        updateData.isUnreachable = true;
      }
    } else {
      // Transitioning to any active/reachable stage automatically clears unreachable flag
      updateData.isUnreachable = false;
    }

    // Run DB transaction
    const updatedLead = await prisma.$transaction(async (tx) => {
      // If reverting to Fresh Lead (Stage 1 or 0):
      const isRevertFresh = (finalStatusNum === 1 || finalStatusNum === 0 || toStatusNum === 1 || toStatusNum === 0);
      if (isRevertFresh) {
        // 1. Deactivate all active assignments in the EmployeeAssignment table
        await tx.employeeAssignment.updateMany({
          where: { leadId, isActive: true },
          data: { isActive: false },
        });

        // 2. Erase all associated orders and sub-records
        const orders = await tx.order.findMany({ where: { leadId }, select: { id: true } });
        const orderIds = orders.map(o => o.id);
        if (orderIds.length > 0) {
          await tx.installationImage.deleteMany({ where: { orderId: { in: orderIds } } });
          await tx.orderDocument.deleteMany({ where: { orderId: { in: orderIds } } });
          await tx.payment.deleteMany({ where: { orderId: { in: orderIds } } });
          await tx.order.deleteMany({ where: { id: { in: orderIds } } });
        }

        // 3. Delete meeting bookings, tasks, and activities
        await tx.meetingBooking.deleteMany({ where: { leadId } });
        await tx.leadTask.deleteMany({ where: { leadId } });
        await tx.activity.deleteMany({ where: { leadId } });

        // 4. Wipe previous activity and audit logs
        await tx.leadActivityLog.deleteMany({ where: { leadId } });
        await tx.auditLog.deleteMany({ where: { leadId } });

        // 5. Reset pipeline & sub-status fields
        updateData.statusSub = null;
        updateData.isUnreachable = false;
        updateData.isActive = true;
        updateData.followupAt = null;
      }

      // Handle rescheduling: update latest MeetingBooking
      if (toStatusNum === 14 && sub_status === 'Reschedule Meeting') {
        const latestBooking = await tx.meetingBooking.findFirst({
          where: { leadId },
          orderBy: { createdAt: 'desc' },
        });
        if (latestBooking) {
          await tx.meetingBooking.update({
            where: { id: latestBooking.id },
            data: {
              meetingDate: rescheduleDate,
              meetingTime: rescheduleTime,
              notes: remark || null,
            },
          });
        }
      }

      const res = await tx.lead.update({
        where: { id: leadId },
        data: updateData,
        include: {
          consultant: { select: { name: true } },
          tl: { select: { id: true } },
          manager: { select: { id: true } },
        },
      });

      // Create Lead Activity Log
      if (shouldLogMeetingCancelled && finalStatusNum !== 14) {
        // First log the cancellation so the audit picks it up
        await tx.leadActivityLog.create({
          data: {
            leadId,
            userId: userPayload.id,
            fromStatus: lead.status,
            toStatus: 14,
            remark: `Meeting Cancelled: ${remark}`,
          },
        });
        // Then log the target transition
        await tx.leadActivityLog.create({
          data: {
            leadId,
            userId: userPayload.id,
            fromStatus: 14,
            toStatus: finalStatusNum,
            remark: finalStatusNum === 8 ? `Meeting Rescheduled to ${rescheduleDate} at ${rescheduleTime}` : `Auto-routed to Stage ${finalStatusNum} from Meeting Cancelled`,
          },
        });
      } else if (isRevertFresh) {
        await tx.leadActivityLog.create({
          data: {
            leadId,
            userId: userPayload.id,
            fromStatus: null,
            toStatus: 1,
            remark: `Lead #${lead.leadCode || lead.id} created in system for customer ${lead.customerName}.`,
            createdAt: lead.createdAt || new Date(),
          },
        });
      } else {
        await tx.leadActivityLog.create({
          data: {
            leadId,
            userId: userPayload.id,
            fromStatus: lead.status,
            toStatus: finalStatusNum,
            remark,
          },
        });
      }

      // Create Audit Log entry
      await tx.auditLog.create({
        data: {
          leadId,
          tableName: 'Lead',
          recordId: leadId,
          fieldName: 'status',
          oldValue: lead.status.toString(),
          newValue: finalStatusNum.toString(),
          userId: userPayload.id,
        },
      });

      // Log specific activity type in central Activity table
      let activityType = 'STATUS_CHANGED';
      if (finalStatusNum === 8) {
        activityType = 'MEETING_BOOKED';
      } else if (finalStatusNum === 9) {
        activityType = 'MEETING_DONE';
      } else if (finalStatusNum === 13) {
        activityType = 'SALE_DONE';
      } else if (finalStatusNum === 3) {
        activityType = 'FOLLOW_UP';
      } else if ([2, 5, 10, 11].includes(finalStatusNum) || isDialerCall) {
        activityType = 'CALL_MADE';
      }

      await tx.activity.create({
        data: {
          employeeId: userPayload.id,
          leadId,
          activityType,
          metadata: JSON.stringify({
            fromStatus: lead.status,
            toStatus: finalStatusNum,
            remark,
            ...(isDialerCall ? { source: 'power_dialer', callDurationSec: Number(callDurationSec) || 0 } : {}),
          }),
        },
      });

      // Create Meeting Booking if present
      if (meetingBookingData) {
        await tx.meetingBooking.create({
          data: {
            leadId,
            bookedById: userPayload.id,
            ...meetingBookingData,
          },
        });
      }

      // Create Order if present
      if (orderCreationData) {
        await tx.order.create({
          data: {
            leadId,
            ...orderCreationData,
          },
        });
      }

      return res;
    });

    return NextResponse.json({
      success: true,
      data: updatedLead,
      message: 'Status updated successfully',
    });
  } catch (error: any) {
    console.error('Update lead status error:', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error', errors: { details: error.message } },
      { status: 500 }
    );
  }
}
