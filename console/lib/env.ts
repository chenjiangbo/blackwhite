function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is required`);
  }
  return value;
}

export function getGatewayBaseUrl(): string {
  return requireEnv('GATEWAY_BASE_URL');
}

export function getGatewayAdminApiKey(): string {
  return requireEnv('GATEWAY_ADMIN_API_KEY');
}

export function getGatewayConsoleAppId(): string {
  return requireEnv('GATEWAY_CONSOLE_APP_ID');
}

export function getGatewayConsoleApiKey(): string {
  return requireEnv('GATEWAY_CONSOLE_API_KEY');
}
