import { NextRequest, NextResponse } from 'next/server';

import { gatewayAdminFetch, gatewayJsonResponse } from '@/lib/gateway';

type Params = {
  params: Promise<{ modelId: string[] }>;
};

export async function PATCH(request: NextRequest, { params }: Params) {
  const { modelId } = await params;
  const resolvedModelId = modelId.join('/');
  const body = await request.text();
  const response = await gatewayAdminFetch(`/v1/admin/models/${encodeURIComponent(resolvedModelId)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': request.headers.get('content-type') ?? 'application/json',
    },
    body,
  });
  return gatewayJsonResponse(response);
}
