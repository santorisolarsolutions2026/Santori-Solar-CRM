import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAuthenticatedUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

let plantLocationsCache: { payload: any; timestamp: number } | null = null;
const PLANT_CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes

export function invalidatePlantLocationsCache() {
  plantLocationsCache = null;
}

export async function GET(req: Request) {
  try {
    const userPayload = getAuthenticatedUser(req);
    if (!userPayload) {
      return NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 401 });
    }

    const url = new URL(req.url);
    const forceFresh = url.searchParams.get('fresh') === 'true';

    if (!forceFresh && plantLocationsCache && Date.now() - plantLocationsCache.timestamp < PLANT_CACHE_TTL_MS) {
      return NextResponse.json(plantLocationsCache.payload);
    }

    // High performance query: Only fetch scalar coordinates and essential marker display data
    const plants = await prisma.order.findMany({
      where: {
        latitude: { not: null },
        longitude: { not: null },
      },
      select: {
        id: true,
        orderCode: true,
        connectionNumber: true,
        systemSizeKw: true,
        clientType: true,
        status: true,
        isInstalled: true,
        actualInstallationAt: true,
        isCommissioned: true,
        actualCommissionedAt: true,
        latitude: true,
        longitude: true,
        installationImages: {
          select: {
            id: true,
            status: true,
            filePath: true,
            fileName: true,
          },
          orderBy: { id: 'desc' },
        },
        lead: {
          select: {
            id: true,
            customerName: true,
            mobile: true,
            address: true,
            city: true,
            division: true,
            state: true,
          },
        },
      },
      orderBy: { id: 'desc' },
    });

    const payload = {
      success: true,
      data: plants,
      count: plants.length,
    };

    plantLocationsCache = { payload, timestamp: Date.now() };

    return NextResponse.json(payload);
  } catch (error: any) {
    console.error('Error fetching plant locations:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to fetch plant locations.' },
      { status: 500 }
    );
  }
}
