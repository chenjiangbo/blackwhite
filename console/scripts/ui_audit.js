const { chromium } = require('@playwright/test');

const BASE_URL = process.env.CONSOLE_BASE_URL || 'http://127.0.0.1:3001';

const results = [];

function record(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` :: ${detail}` : ''}`);
}

async function withDownload(page, action, name) {
  const downloadPromise = page.waitForEvent('download', { timeout: 15000 });
  await action();
  const download = await downloadPromise;
  const suggested = download.suggestedFilename();
  record(name, Boolean(suggested), suggested);
}

async function expectVisible(locator, name) {
  try {
    await locator.waitFor({ state: 'visible', timeout: 15000 });
    record(name, true);
  } catch (error) {
    record(name, false, error.message);
  }
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ baseURL: BASE_URL });

  try {
    await page.goto('/');
    await expectVisible(page.locator('h2').filter({ hasText: 'Dashboard' }), 'dashboard heading');

    const sidebarLinks = [
      ['Dashboard', '/'],
      ['Chat Playground', '/chat'],
      ['Jobs Center', '/jobs'],
      ['Requests Explorer', '/requests'],
      ['Stream Inspector', '/stream'],
      ['Logs & Audit', '/logs'],
      ['Usage & Cost', '/usage'],
      ['Apps & API Keys', '/keys'],
      ['Providers & Models', '/models'],
      ['Recipes & Docs', '/docs'],
    ];
    for (const [label, path] of sidebarLinks) {
      await page.getByRole('link', { name: label }).click();
      await page.waitForURL(`**${path}`, { timeout: 15000 });
      record(`sidebar ${label}`, true, path);
    }

    await page.goto('/usage');
    const searchInput = page.locator('input[placeholder="SEARCH CURRENT VIEW..."]');
    await searchInput.fill('console');
    await page.waitForTimeout(600);
    record('topnav search input', page.url().includes('q=console'), page.url());

    await page.getByRole('button', { name: 'Last 1h' }).click();
    await page.waitForTimeout(300);
    record('topnav range 1h', page.url().includes('range=1h'), page.url());

    await page.getByRole('button', { name: '7d' }).click();
    await page.waitForTimeout(300);
    record('topnav range 7d', page.url().includes('range=7d'), page.url());

    await page.getByRole('button', { name: 'Custom' }).click();
    await expectVisible(page.locator('label').filter({ hasText: 'Hours' }), 'topnav custom range panel');
    await page.locator('input[type="number"]').fill('36');
    await page.getByRole('button', { name: 'Apply' }).click();
    await page.waitForTimeout(300);
    record('topnav custom apply', page.url().includes('range=custom') && page.url().includes('customHours=36'), page.url());

    await page.locator('button[title="Refresh current view"]').click();
    await page.waitForTimeout(500);
    record('topnav refresh button', true);

    await page.locator('button[title="Open Stream Inspector"]').click();
    await page.waitForURL('**/stream**', { timeout: 15000 });
    record('topnav sensors button', true, page.url());

    await page.locator('button[title="Open console settings"]').click();
    await expectVisible(page.locator('text=Console Settings'), 'topnav settings modal open');
    await page.locator('button').filter({ hasText: 'close' }).click();
    await page.waitForTimeout(300);
    record('topnav settings modal close', true);

    await page.goto('/');
    await withDownload(page, () => page.getByRole('button', { name: 'Export Snapshot' }).click(), 'dashboard export');

    await page.goto('/chat');
    await expectVisible(page.locator('text=Gateway Chat Playground'), 'chat heading');
    await withDownload(page, () => page.getByRole('button', { name: 'Export' }).click(), 'chat export');
    await page.locator('p:has-text("Web Search")').locator('xpath=../../button').click();
    await page.waitForTimeout(300);
    record('chat search toggle', await page.locator('text=WEB ON').count() > 0, await page.locator('text=WEB ON').count() > 0 ? 'WEB ON visible' : 'WEB ON not visible');
    await page.locator('p:has-text("Streaming")').locator('xpath=../../button').click();
    await page.waitForTimeout(300);
    record('chat stream toggle off', await page.locator('text=SSE: Idle').count() > 0);
    await page.locator('textarea').nth(0).fill('请告诉我一个截至2026年3月26日的最新AI基础设施动态，并给出来源。');
    const chatRequest = page.waitForRequest((req) => {
      if (!req.url().includes('/api/gateway/chat/completions') || req.method() !== 'POST') return false;
      const payload = req.postDataJSON();
      return Boolean(payload.plugins && payload.plugins.some((plugin) => plugin.id === 'web'));
    }, { timeout: 45000 });
    await page.getByRole('button', { name: /send/i }).click();
    const request = await chatRequest;
    record('chat send request with search', true, JSON.stringify(request.postDataJSON()));
    await expectVisible(page.locator('text=Search Evidence'), 'chat search evidence panel');
    await page.getByRole('button', { name: 'Clear Stream' }).click();
    record('chat clear stream button', true);
    await page.getByRole('button', { name: 'Clear Chat' }).click();
    record('chat clear chat button', true);

    await page.goto('/jobs');
    await expectVisible(page.getByRole('heading', { name: 'Jobs Center' }), 'jobs heading');
    await page.locator('select').nth(0).selectOption('all');
    record('jobs app filter select', true);
    await page.locator('select').nth(1).selectOption('chat_completions');
    record('jobs endpoint filter select', true);
    await page.locator('select').nth(2).selectOption('succeeded');
    record('jobs status filter select', true);
    await withDownload(page, () => page.getByRole('button', { name: 'Export' }).click(), 'jobs export');

    await page.goto('/requests');
    await expectVisible(page.getByRole('heading', { name: 'Requests Explorer' }), 'requests heading');
    await page.locator('select').nth(0).selectOption('chat_completions');
    record('requests endpoint filter', true);
    await page.locator('select').nth(1).selectOption('all');
    record('requests app filter', true);
    await page.locator('select').nth(2).selectOption('success');
    record('requests status filter', true);
    await withDownload(page, () => page.getByRole('button', { name: 'Export' }).click(), 'requests export');
    const firstRequestRow = page.locator('tbody tr').first();
    if ((await firstRequestRow.count()) > 0) {
      await firstRequestRow.click();
      record('requests row click', true);
    } else {
      record('requests row click', true, 'no rows in current filter set');
    }

    await page.goto('/logs');
    await expectVisible(page.getByRole('heading', { name: 'Logs & Audit' }), 'logs heading');
    await page.locator('select').first().selectOption('job_succeeded');
    record('logs event filter', true);
    await withDownload(page, () => page.getByRole('button', { name: 'Export' }).click(), 'logs export');

    await page.goto('/usage');
    await expectVisible(page.getByRole('heading', { name: 'Usage & Cost' }), 'usage heading');
    await page.locator('select').first().selectOption('chat_completions');
    record('usage endpoint filter', true);
    await withDownload(page, () => page.getByRole('button', { name: 'Export' }).click(), 'usage export');

    await page.goto('/stream');
    await expectVisible(page.getByRole('heading', { name: 'Stream Inspector' }), 'stream heading');
    await withDownload(page, () => page.getByRole('button', { name: 'Export' }).click(), 'stream export');

    await page.goto('/models');
    await expectVisible(page.getByRole('heading', { name: 'Providers & Models' }), 'models heading');
    await withDownload(page, () => page.getByRole('button', { name: 'Export' }).click(), 'models export');
    const syncReq = page.waitForResponse((resp) => resp.url().includes('/api/admin/models/sync') && resp.request().method() === 'POST', { timeout: 60000 });
    await page.getByRole('button', { name: /sync openrouter catalog/i }).click();
    await syncReq;
    record('models sync catalog', true);
    await page.locator('select').first().selectOption('all');
    record('models catalog mode', true);
    const addRemoveButton = page.locator('tbody tr').first().getByRole('button');
    if ((await addRemoveButton.count()) > 0) {
      await addRemoveButton.click();
      record('models add or remove model', true);
    } else {
      record('models add or remove model', false, 'no toggle button visible');
    }

    await page.goto('/keys');
    await expectVisible(page.getByRole('heading', { name: 'Apps & API Keys' }), 'keys heading');
    await searchInput.fill('console');
    await page.waitForTimeout(600);
    await page.locator('select').first().selectOption('enabled');
    record('keys enabled filter', true);
    await withDownload(page, () => page.getByRole('button', { name: 'Export' }).click(), 'keys export');
    await page.getByRole('button', { name: 'Create App' }).click();
    await expectVisible(page.locator('text=Create Application'), 'keys create modal open');
    const uniqueAppId = `console-ui-audit-${Date.now()}`;
    const modal = page.locator('form').filter({ hasText: 'Create Application' });
    const fields = modal.locator('input');
    await fields.nth(0).fill(uniqueAppId);
    await fields.nth(1).fill('UI Audit App');
    await fields.nth(2).fill('ui-audit');
    await page.getByRole('button', { name: 'Create', exact: true }).click();
    await expectVisible(page.locator(`text=${uniqueAppId}`).first(), 'keys create app submit');
    await expectVisible(page.locator('text=Save this API key now').first(), 'keys generated api key notice');

    await page.goto('/docs');
    await expectVisible(page.getByRole('heading', { name: 'Recipes & Docs' }), 'docs heading');
    await page.getByRole('link', { name: 'Quickstart Guide' }).click();
    await page.waitForURL('**/chat', { timeout: 15000 });
    record('docs quickstart link', true, page.url());
  } finally {
    await browser.close();
  }

  const failed = results.filter((item) => !item.ok);
  console.log(`SUMMARY ${results.length - failed.length}/${results.length} passed`);
  if (failed.length) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
