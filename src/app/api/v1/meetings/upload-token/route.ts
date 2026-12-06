import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth';
import { createR2PresignedUploadUrl, getPrivateBlobToken, isR2Configured } from '@/lib/blob';

const ALLOWED_AUDIO_TYPES = [
  'audio/webm',
  'audio/webm;codecs=opus',
  'audio/mp4',
  'audio/ogg',
  'audio/ogg;codecs=opus',
  'audio/wav',
  'audio/mpeg',
  'audio/x-m4a',
];

export async function POST(request: Request): Promise<NextResponse> {
  const rawBody = await request.json();

  if (rawBody?.action === 'presign') {
    const userPayload = getAuthenticatedUser(request);
    if (!userPayload) {
      return NextResponse.json({ error: 'Unauthorized: Please login to upload meeting recording.' }, { status: 401 });
    }

    if (!isR2Configured()) {
      return NextResponse.json({ mode: 'vercel' });
    }

    const pathname = typeof rawBody.pathname === 'string' ? rawBody.pathname.trim() : '';
    const contentType = typeof rawBody.contentType === 'string' && rawBody.contentType.trim()
      ? rawBody.contentType.trim()
      : 'audio/webm';

    if (!pathname || pathname.includes('..')) {
      return NextResponse.json({ error: 'Invalid upload pathname.' }, { status: 400 });
    }

    if (!ALLOWED_AUDIO_TYPES.some((t) => contentType.startsWith(t.split(';')[0]))) {
      return NextResponse.json({ error: 'Unsupported audio content type.' }, { status: 400 });
    }

    const presigned = await createR2PresignedUploadUrl(pathname, contentType);
    return NextResponse.json({ mode: 'r2', ...presigned });
  }

  const body = rawBody as HandleUploadBody;

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      token: getPrivateBlobToken(),
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const userPayload = getAuthenticatedUser(request);
        if (!userPayload) {
          throw new Error('Unauthorized: Please login to upload meeting recording.');
        }

        return {
          allowedContentTypes: ALLOWED_AUDIO_TYPES,
          maximumSizeInBytes: 500 * 1024 * 1024, // 500 MB
          tokenPayload: JSON.stringify({
            userId: userPayload.id,
            clientPayload,
          }),
        };
      },
      onUploadCompleted: async () => {
        // Upload completed hook
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (error: any) {
    console.error('Direct blob upload token error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to generate upload token' },
      { status: 400 }
    );
  }
}
