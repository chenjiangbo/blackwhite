import { NextRequest, NextResponse } from 'next/server';

import { gatewayAdminFetch, gatewayJsonResponse } from '@/lib/gateway';

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.toString();
  const path = query ? `/v1/admin/apps?${query}` : '/v1/admin/apps';
  const response = await gatewayAdminFetch(path);
  return gatewayJsonResponse(response);
}

export async function POST(request: NextRequest) {
  const body = await request.text();
  const response = await gatewayAdminFetch('/v1/admin/apps', {
    method: 'POST',
    headers: {
      'Content-Type': request.headers.get('content-type') ?? 'application/json',
    },
    body,
  });
  return gatewayJsonResponse(response);
}
