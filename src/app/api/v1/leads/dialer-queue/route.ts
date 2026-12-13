import { NextResponse } from 'next/server';
import { prisma, Prisma } from '@/lib/db';
import { getAuthenticatedUser, getUserSession } from '@/lib/auth';
import { getLeadVisibilityCondition } from '@/lib/hierarchy';

export const dynamic = 'force-dynamic';

const CALLABLE_STATUSES = [1, 2, 3, 5, 10, 11, 16];

function getStatusPriority(status: number, statusSub: string | null): number {
  if (status === 3 || status === 5) {
    if (statusSub === 'hot') return 1;
    if (statusSub === 'warm') return 2;
    return 3;
  }
  if (status === 1) return 4;
  if (status === 16) return 5;
  return 6;
}

export async function GET(req: Request) {
  try {
    const userPayload = getAuthenticatedUser(req);
    if (!userPayload) {
      return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 401 });
    }

    const { role: userRole, permissions: userPermissions } = await getUserSession(userPayload.id);
    if (!userPermissions.includes('leads:view')) {
      return NextResponse.json({ success: false, message: 'Forbidden. You do not have permission to view leads.' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const filter = (searchParams.get('filter') || 'all').toLowerCase();
    const idsParam = searchParams.get('ids') || '';

    const visibilityCondition = await getLeadVisibilityCondition(userPayload.id, userRole, userPermissions);
    const andConditions: Prisma.LeadWhereInput[] = [
      visibilityCondition,
      { isActive: true },
    ];

    if (idsParam.trim()) {
      const parsedIds = idsParam
        .split(',')
        .map((v) => parseInt(v.trim(), 10))
        .filter((n) => !isNaN(n) && n > 0);

      if (parsedIds.length === 0) {
        return NextResponse.json({ success: true, data: [] });
      }
      andConditions.push({
        id: { in: parsedIds },
        status: { in: CALLABLE_STATUSES },
      });
    } else {
      let statusFilter: Prisma.IntFilter = { in: CALLABLE_STATUSES };
      if (filter === 'fresh') statusFilter = { equals: 1 };
      else if (filter === 'followup') statusFilter = { in: [3, 5] };
      else if (filter === 'prospect') statusFilter = { equals: 16 };
      else if (filter === 'dnp') statusFilter = { in: [2, 10, 11] };

      andConditions.push({ status: statusFilter });
    }

    const leads = await prisma.lead.findMany({
      where: { AND: andConditions },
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
        updatedAt: true,
        activityLogs: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: {
            remark: true,
            createdAt: true,
          },
        },
      },
      orderBy: [{ followupAt: 'asc' }, { updatedAt: 'desc' }],
      take: 100,
    });

    const sorted = [...leads].sort((a, b) => {
      const pDiff = getStatusPriority(a.status, a.statusSub) - getStatusPriority(b.status, b.statusSub);
      if (pDiff !== 0) return pDiff;
      if (a.followupAt && b.followupAt) {
        return new Date(a.followupAt).getTime() - new Date(b.followupAt).getTime();
      }
      if (a.followupAt) return -1;
      if (b.followupAt) return 1;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

    const formatted = sorted.map((l) => ({
      id: l.id,
      leadCode: l.leadCode,
      customerName: l.customerName,
      mobile: l.mobile,
      mobileAlt: l.mobileAlt,
      city: l.city,
      division: l.division,
      state: l.state,
      connectionType: l.connectionType,
      sanctionedLoadKw: l.sanctionedLoadKw,
      status: l.status,
      statusSub: l.statusSub,
      followupAt: l.followupAt,
      lastRemark: l.activityLogs[0]?.remark || null,
      lastActivityAt: l.activityLogs[0]?.createdAt || null,
    }));

    return NextResponse.json({ success: true, data: formatted });
  } catch (error: any) {
    console.error('Dialer queue fetch error:', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error', errors: { details: error.message } },
      { status: 500 }
    );
  }
}
