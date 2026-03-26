import { NextRequest, NextResponse } from 'next/server';

import { gatewayAppFetch } from '@/lib/gateway';

export async function POST(request: NextRequest) {
  const body = await request.text();
  const response = await gatewayAppFetch('/proxy/openrouter/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': request.headers.get('content-type') ?? 'application/json',
      Accept: request.headers.get('accept') ?? 'application/json',
    },
    body,
  });

  const contentType = response.headers.get('content-type') ?? 'application/json';
  if (contentType.includes('text/event-stream')) {
    return new Response(response.body, {
      status: response.status,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    });
  }

  return new Response(await response.text(), {
    status: response.status,
    headers: {
      'Content-Type': contentType,
    },
  });
}
