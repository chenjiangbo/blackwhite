import { NextRequest, NextResponse } from 'next/server';

import { gatewayAppFetch, gatewayJsonResponse } from '@/lib/gateway';

type Params = {
  params: Promise<{ jobId: string }>;
};

export async function POST(_request: NextRequest, { params }: Params) {
  const { jobId } = await params;
  const response = await gatewayAppFetch(`/jobs/${jobId}/cancel`, {
    method: 'POST',
  });
  return gatewayJsonResponse(response);
}
