import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAuthenticatedUser, getUserSession } from '@/lib/auth';
import { getLeadVisibilityCondition } from '@/lib/hierarchy';

export const dynamic = 'force-dynamic';

const CALLABLE_STATUSES = [1, 2, 3, 5, 10, 11, 16];

export async function GET(req: Request) {
  try {
    const userPayload = getAuthenticatedUser(req);
    if (!userPayload) {
      return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 401 });
    }

    const { permissions } = await getUserSession(userPayload.id);
    if (!permissions.includes('leads:view')) {
      return NextResponse.json({ success: false, message: 'Forbidden.' }, { status: 403 });
    }

    const items = await prisma.dialerQueueItem.findMany({
      where: { userId: userPayload.id },
      orderBy: [{ completedAt: 'desc' }, { createdAt: 'asc' }],
      include: {
        lead: {
          select: {
            id: true,
            leadCode: true,
            customerName: true,
            mobile: true,
            mobileAlt: true,
            city: true,
            division: true,
            state: true,
            connectionType: true,
            sanctionedLoadKw: true,
            status: true,
            statusSub: true,
            followupAt: true,
            isActive: true,
            activityLogs: {
              orderBy: { createdAt: 'desc' },
              take: 1,
              select: { remark: true },
            },
          },
        },
      },
    });

    const toCall = [];
    const completed = [];

    for (const item of items) {
      if (!item.lead || !item.lead.isActive) continue;

      const leadData = {
        id: item.lead.id,
        leadCode: item.lead.leadCode,
        customerName: item.lead.customerName,
        mobile: item.lead.mobile,
        mobileAlt: item.lead.mobileAlt,
        city: item.lead.city,
        division: item.lead.division,
        state: item.lead.state,
        connectionType: item.lead.connectionType,
        sanctionedLoadKw: item.lead.sanctionedLoadKw,
        status: item.lead.status,
        statusSub: item.lead.statusSub,
        followupAt: item.lead.followupAt ? item.lead.followupAt.toISOString() : null,
        lastRemark: item.lead.activityLogs?.[0]?.remark || null,
      };

      if (item.bucket === 'completed') {
        completed.push({
          lead: leadData,
          outcomeStatus: item.outcomeStatus ?? item.lead.status,
          outcomeLabel: item.outcomeLabel || 'Updated',
          callDurationSec: 0,
          remark: item.remark || leadData.lastRemark || '',
          completedAt: (item.completedAt || item.updatedAt).toISOString(),
        });
      } else {
        toCall.push(leadData);
      }
    }

    return NextResponse.json({
      success: true,
      data: { toCall, completed },
    });
  } catch (error) {
    console.error('GET /api/v1/dialer-queue error:', error);
    return NextResponse.json({ success: false, message: 'Failed to load dialer queue.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const userPayload = getAuthenticatedUser(req);
    if (!userPayload) {
      return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 401 });
    }

    const { role: userRole, permissions: userPermissions } = await getUserSession(userPayload.id);
    if (!userPermissions.includes('leads:view')) {
      return NextResponse.json({ success: false, message: 'Forbidden.' }, { status: 403 });
    }

    const body = await req.json();
    const rawIds: unknown[] = Array.isArray(body?.leadIds) ? body.leadIds : [];
    const leadIds = Array.from(
      new Set(
        rawIds
          .map((v) => parseInt(String(v), 10))
          .filter((n) => !isNaN(n) && n > 0)
      )
    );

    if (leadIds.length === 0) {
      return NextResponse.json({ success: false, message: 'No valid lead IDs provided.' }, { status: 400 });
    }

    const visibilityCondition = await getLeadVisibilityCondition(userPayload.id, userRole, userPermissions);
    const callableLeads = await prisma.lead.findMany({
      where: {
        AND: [
          visibilityCondition,
          { id: { in: leadIds } },
          { isActive: true },
          { status: { in: CALLABLE_STATUSES } },
        ],
      },
      select: { id: true },
    });

    const callableIds = callableLeads.map((l) => l.id);
    const nonCallableCount = Math.max(0, leadIds.length - callableIds.length);

    if (callableIds.length === 0) {
      return NextResponse.json({
        success: true,
        added: 0,
        skippedDuplicates: 0,
        nonCallableCount,
      });
    }

    const existing = await prisma.dialerQueueItem.findMany({
      where: {
        userId: userPayload.id,
        leadId: { in: callableIds },
      },
      select: { leadId: true, bucket: true },
    });

    const existingMap = new Map(existing.map((e) => [e.leadId, e.bucket]));
    let added = 0;
    let skippedDuplicates = 0;

    for (const leadId of callableIds) {
      const currentBucket = existingMap.get(leadId);
      if (currentBucket === 'to_call') {
        skippedDuplicates += 1;
        continue;
      }

      await prisma.dialerQueueItem.upsert({
        where: {
          userId_leadId: { userId: userPayload.id, leadId },
        },
        update: {
          bucket: 'to_call',
          outcomeStatus: null,
          outcomeLabel: null,
          remark: null,
          completedAt: null,
        },
        create: {
          userId: userPayload.id,
          leadId,
          bucket: 'to_call',
        },
      });
      added += 1;
    }

    return NextResponse.json({
      success: true,
      added,
      skippedDuplicates,
      nonCallableCount,
    });
  } catch (error) {
    console.error('POST /api/v1/dialer-queue error:', error);
    return NextResponse.json({ success: false, message: 'Failed to add leads to dialer queue.' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const userPayload = getAuthenticatedUser(req);
    if (!userPayload) {
      return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 401 });
    }

    const body = await req.json();
    const action = body?.action;
    const leadId = parseInt(String(body?.leadId), 10);

    if (isNaN(leadId) || leadId <= 0) {
      return NextResponse.json({ success: false, message: 'Invalid leadId.' }, { status: 400 });
    }

    if (action === 'complete') {
      const outcomeStatus = parseInt(String(body?.outcomeStatus), 10);
      await prisma.dialerQueueItem.upsert({
        where: {
          userId_leadId: { userId: userPayload.id, leadId },
        },
        update: {
          bucket: 'completed',
          outcomeStatus: isNaN(outcomeStatus) ? null : outcomeStatus,
          outcomeLabel: typeof body?.outcomeLabel === 'string' ? body.outcomeLabel : null,
          remark: typeof body?.remark === 'string' ? body.remark : null,
          completedAt: new Date(),
        },
        create: {
          userId: userPayload.id,
          leadId,
          bucket: 'completed',
          outcomeStatus: isNaN(outcomeStatus) ? null : outcomeStatus,
          outcomeLabel: typeof body?.outcomeLabel === 'string' ? body.outcomeLabel : null,
          remark: typeof body?.remark === 'string' ? body.remark : null,
          completedAt: new Date(),
        },
      });
      return NextResponse.json({ success: true });
    }

    if (action === 'requeue') {
      await prisma.dialerQueueItem.updateMany({
        where: { userId: userPayload.id, leadId },
        data: {
          bucket: 'to_call',
          outcomeStatus: null,
          outcomeLabel: null,
          remark: null,
          completedAt: null,
        },
      });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, message: 'Invalid action.' }, { status: 400 });
  } catch (error) {
    console.error('PATCH /api/v1/dialer-queue error:', error);
    return NextResponse.json({ success: false, message: 'Failed to update dialer queue.' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const userPayload = getAuthenticatedUser(req);
    if (!userPayload) {
      return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const leadIdParam = searchParams.get('leadId');
    const bucketParam = searchParams.get('bucket');

    if (leadIdParam) {
      const leadId = parseInt(leadIdParam, 10);
      if (isNaN(leadId) || leadId <= 0) {
        return NextResponse.json({ success: false, message: 'Invalid leadId.' }, { status: 400 });
      }
      await prisma.dialerQueueItem.deleteMany({
        where: { userId: userPayload.id, leadId },
      });
      return NextResponse.json({ success: true });
    }

    if (bucketParam === 'to_call' || bucketParam === 'completed') {
      await prisma.dialerQueueItem.deleteMany({
        where: { userId: userPayload.id, bucket: bucketParam },
      });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, message: 'Specify leadId or bucket.' }, { status: 400 });
  } catch (error) {
    console.error('DELETE /api/v1/dialer-queue error:', error);
    return NextResponse.json({ success: false, message: 'Failed to clear dialer queue.' }, { status: 500 });
  }
}
