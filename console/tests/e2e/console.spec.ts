import { expect, test } from '@playwright/test';

test.describe('Gateway Console', () => {
  test('dashboard and navigation render live modules', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    await expect(page.getByText('System Operational').or(page.getByText('Loading System State')).or(page.getByText('System Needs Attention'))).toBeVisible();

    await page.getByRole('link', { name: 'Jobs Center' }).click();
    await expect(page.getByRole('heading', { name: 'Jobs Center' })).toBeVisible();

    await page.getByRole('link', { name: 'Usage & Cost' }).click();
    await expect(page.getByRole('heading', { name: 'Usage & Cost' })).toBeVisible();
  });

  test('chat supports sync mode and shows provider/search controls', async ({ page }) => {
    await page.goto('/chat');
    await expect(page.getByRole('heading', { name: /Gateway Chat Playground/i })).toBeVisible();

    const streamToggle = page.getByText('Streaming').locator('..').locator('button').first();
    const searchToggle = page.getByText('Web Search').locator('..').locator('button').first();
    await streamToggle.click();
    await searchToggle.click();

    const requestPromise = page.waitForRequest((request) => {
      if (!request.url().includes('/api/gateway/chat/completions') || request.method() !== 'POST') {
        return false;
      }
      const payload = request.postDataJSON() as { plugins?: Array<{ id?: string }> };
      return Boolean(payload.plugins?.some((plugin) => plugin.id === 'web'));
    });

    await page.getByPlaceholder('Type a message to validate gateway behavior...').fill('请告诉我一个截至2026年3月26日的最新AI基础设施动态，并给出来源。');
    await page.getByRole('button', { name: /send/i }).click();

    await requestPromise;
    await expect(page.getByText('SEARCH')).toBeVisible();
    await expect(page.getByText('WEB ON')).toBeVisible();
    await expect(page.getByText('Search Evidence')).toBeVisible();
    await expect(page.getByText('Protocol Debug')).toBeVisible();
  });

  test('jobs, requests, logs, usage and keys pages expose live controls', async ({ page }) => {
    await page.goto('/jobs');
    await expect(page.getByRole('heading', { name: 'Jobs Center' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Export' })).toBeVisible();

    await page.goto('/requests');
    await expect(page.getByRole('heading', { name: 'Requests Explorer' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Export' })).toBeVisible();

    await page.goto('/logs');
    await expect(page.getByRole('heading', { name: 'Logs & Audit' })).toBeVisible();

    await page.goto('/usage');
    await expect(page.getByRole('heading', { name: 'Usage & Cost' })).toBeVisible();

    await page.goto('/keys');
    await expect(page.getByRole('heading', { name: 'Apps & API Keys' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create App' })).toBeVisible();

    await page.goto('/models');
    await expect(page.getByRole('heading', { name: 'Providers & Models' })).toBeVisible();
    await expect(page.getByRole('button', { name: /sync openrouter catalog/i })).toBeVisible();
  });
});
