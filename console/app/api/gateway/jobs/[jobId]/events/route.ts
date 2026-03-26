import { NextRequest } from 'next/server';

import { gatewayAppFetch } from '@/lib/gateway';

type Params = {
  params: Promise<{ jobId: string }>;
};

export async function GET(_request: NextRequest, { params }: Params) {
  const { jobId } = await params;
  const response = await gatewayAppFetch(`/jobs/${jobId}/events`, {
    headers: {
      Accept: 'text/event-stream',
    },
  });

  return new Response(response.body, {
    status: response.status,
    headers: {
      'Content-Type': response.headers.get('content-type') ?? 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
