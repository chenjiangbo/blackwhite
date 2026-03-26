export const RANGE_TO_HOURS: Record<string, number> = {
  '1h': 1,
  '24h': 24,
  '7d': 24 * 7,
};

export function resolveSinceHours(range: string | null, customHours: string | null, defaultHours = 24): number {
  if (range === 'custom') {
    const parsed = Number(customHours);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return defaultHours;
    }
    return Math.floor(parsed);
  }
  if (range && range in RANGE_TO_HOURS) {
    return RANGE_TO_HOURS[range];
  }
  return defaultHours;
}

export function buildApiUrl(path: string, params: Record<string, string | number | boolean | null | undefined>): string {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') {
      return;
    }
    searchParams.set(key, String(value));
  });
  const query = searchParams.toString();
  return query ? `${path}?${query}` : path;
}

export function downloadText(filename: string, content: string, type = 'application/json') {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
