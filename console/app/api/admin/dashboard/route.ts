import { NextRequest, NextResponse } from 'next/server';

import { gatewayAdminFetch, gatewayJsonResponse } from '@/lib/gateway';

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.toString();
  const response = await gatewayAdminFetch(query ? `/v1/admin/dashboard?${query}` : '/v1/admin/dashboard');
  return gatewayJsonResponse(response);
}
