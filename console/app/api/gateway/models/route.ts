import { NextResponse } from 'next/server';

import { gatewayAppFetch, gatewayJsonResponse } from '@/lib/gateway';

export async function GET() {
  const response = await gatewayAppFetch('/v1/models');
  return gatewayJsonResponse(response);
}
