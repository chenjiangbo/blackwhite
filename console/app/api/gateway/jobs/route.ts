import { NextRequest, NextResponse } from 'next/server';

import { gatewayAppFetch, gatewayJsonResponse } from '@/lib/gateway';

export async function POST(request: NextRequest) {
  const body = await request.text();
  const response = await gatewayAppFetch('/jobs/openrouter/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': request.headers.get('content-type') ?? 'application/json',
    },
    body,
  });
  return gatewayJsonResponse(response);
}
