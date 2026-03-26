import { NextResponse } from 'next/server';

import {
  getGatewayAdminApiKey,
  getGatewayBaseUrl,
  getGatewayConsoleApiKey,
  getGatewayConsoleAppId,
} from '@/lib/env';

function joinUrl(path: string): string {
  const baseUrl = getGatewayBaseUrl().replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${baseUrl}${normalizedPath}`;
}

function mergeHeaders(
  baseHeaders: Record<string, string>,
  requestHeaders?: HeadersInit
): Headers {
  const headers = new Headers(baseHeaders);
  if (requestHeaders) {
    const incoming = new Headers(requestHeaders);
    incoming.forEach((value, key) => {
      headers.set(key, value);
    });
  }
  return headers;
}

export async function gatewayAdminFetch(path: string, init?: RequestInit): Promise<Response> {
  return fetch(joinUrl(path), {
    ...init,
    headers: mergeHeaders(
      {
        'X-Admin-Key': getGatewayAdminApiKey(),
      },
      init?.headers
    ),
    cache: 'no-store',
  });
}

export async function gatewayAppFetch(path: string, init?: RequestInit): Promise<Response> {
  return fetch(joinUrl(path), {
    ...init,
    headers: mergeHeaders(
      {
        'X-App-Id': getGatewayConsoleAppId(),
        Authorization: `Bearer ${getGatewayConsoleApiKey()}`,
      },
      init?.headers
    ),
    cache: 'no-store',
  });
}

export async function gatewayJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Gateway request failed with ${response.status}`);
  }
  return (await response.json()) as T;
}

export async function gatewayJsonResponse(response: Response): Promise<NextResponse> {
  const contentType = response.headers.get('content-type') ?? 'application/json';
  const body = await response.text();
  return new NextResponse(body, {
    status: response.status,
    headers: {
      'Content-Type': contentType,
    },
  });
}
