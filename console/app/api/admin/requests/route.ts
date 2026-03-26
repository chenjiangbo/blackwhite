import { NextRequest, NextResponse } from 'next/server';

import { gatewayAdminFetch, gatewayJsonResponse } from '@/lib/gateway';

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.toString();
  const path = query ? `/v1/admin/requests?${query}` : '/v1/admin/requests';
  const response = await gatewayAdminFetch(path);
  return gatewayJsonResponse(response);
}
