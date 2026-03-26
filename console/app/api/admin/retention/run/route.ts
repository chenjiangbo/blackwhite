import { NextResponse } from 'next/server';

import { gatewayAdminFetch, gatewayJsonResponse } from '@/lib/gateway';

export async function POST() {
  const response = await gatewayAdminFetch('/v1/admin/retention/run', { method: 'POST' });
  return gatewayJsonResponse(response);
}
