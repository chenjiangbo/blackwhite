import { NextResponse } from 'next/server';

import { gatewayAdminFetch, gatewayJsonResponse } from '@/lib/gateway';

export async function GET() {
  const response = await gatewayAdminFetch('/v1/admin/retention');
  return gatewayJsonResponse(response);
}
