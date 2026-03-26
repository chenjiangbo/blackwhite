import { NextRequest, NextResponse } from 'next/server';

import { gatewayAdminFetch, gatewayJsonResponse } from '@/lib/gateway';

type Params = {
  params: Promise<{ appId: string }>;
};

export async function PATCH(request: NextRequest, { params }: Params) {
  const { appId } = await params;
  const body = await request.text();
  const response = await gatewayAdminFetch(`/v1/admin/apps/${appId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': request.headers.get('content-type') ?? 'application/json',
    },
    body,
  });
  return gatewayJsonResponse(response);
}
