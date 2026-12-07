import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect } from '@playwright/test';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CREDS_FILE = path.join(__dirname, '..', '.auth', 'e2e-users.json');

export function loadE2eUsers() {
  return JSON.parse(fs.readFileSync(CREDS_FILE, 'utf8'));
}

/**
 * Attaches strict runtime monitors to a Playwright Page:
 * - Uncaught JS exceptions (`pageerror`)
 * - Server 5xx API failures (`status >= 500`)
 * - React/runtime console errors (ignoring expected 401/403/422 negative test probes when allowed)
 */
export function attachRuntimeGuard(page, { allowStatuses = [] } = {}) {
  const pageErrors = [];
  const serverErrors = [];
  const consoleErrors = [];

  page.on('pageerror', (err) => {
    pageErrors.push(err.message || String(err));
  });

  page.on('response', (res) => {
    const status = res.status();
    if (status >= 500 && !allowStatuses.includes(status)) {
      serverErrors.push(`${status} ${res.request().method()} ${res.url()}`);
    } else if (status === 429) {
      serverErrors.push(`429 ${res.request().method()} ${res.url()}`);
    }
  });

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      // Ignore expected browser network logs for intentional 401/403/404/422 negative tests
      if (allowStatuses.some((code) => text.includes(String(code)))) return;
      if (text.includes('Failed to load resource: the server responded with a status of 401')) return;
      consoleErrors.push(text);
    }
  });

  return {
    pageErrors,
    serverErrors,
    consoleErrors,
    assertClean(contextLabel = '') {
      const prefix = contextLabel ? `[${contextLabel}] ` : '';
      expect(pageErrors, `${prefix}Uncaught page errors`).toEqual([]);
      expect(serverErrors, `${prefix}HTTP 5xx server errors`).toEqual([]);
      expect(consoleErrors, `${prefix}Browser console errors`).toEqual([]);
    },
    reset() {
      pageErrors.length = 0;
      serverErrors.length = 0;
      consoleErrors.length = 0;
    },
  };
}

/**
 * Logs in through the REAL `/login` UI form and verifies redirection to the role's dashboard.
 */
export async function loginViaUi(page, role) {
  const users = loadE2eUsers();
  const creds = users[role];
  if (!creds) throw new Error(`Unknown E2E role: ${role}`);

  const targetUrl = role === 'admin' ? '/login?role=admin' : `/login?role=${role}`;
  await page.goto(targetUrl, { waitUntil: 'domcontentloaded' });

  const emailInput = page.locator('form input[type="text"]').first();
  const passwordInput = page.locator('form input[type="password"]').first();

  await expect(emailInput).toBeVisible();
  await emailInput.fill(creds.email);
  await passwordInput.fill(creds.password);

  await page.locator('form button[type="submit"]').click();

  const expectedDashboard = `/${role}/dashboard`;
  await page.waitForURL((url) => url.pathname.startsWith(expectedDashboard), { timeout: 25_000 });
  await page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => {});

  // Dismiss student onboarding tour if it pops up on first login
  const closeTourBtn = page.locator('[role="dialog"] button[aria-label*="إغلاق" i], [role="dialog"] button[aria-label*="Close" i], button:has-text("إغلاق الشرح"), button:has-text("تخطي")').first();
  if (await closeTourBtn.isVisible({ timeout: 2500 }).catch(() => false)) {
    await closeTourBtn.click().catch(() => {});
    await page.waitForTimeout(200);
  }
}

/**
 * Verifies a visited route rendered real, healthy UI content with zero ErrorBoundary crashes or broken images.
 */
export async function assertRouteHealthy(page, routePath, guard) {
  await page.goto(routePath, { waitUntil: 'domcontentloaded' });
  await page.waitForLoadState('networkidle').catch(() => {});
  // Wait briefly for lazy Suspense chunk to settle
  await page.waitForTimeout(400);

  // Must not bounce back to /login
  expect(page.url(), `Route ${routePath} redirected unexpectedly to login`).not.toContain('/login');

  // Verify meaningful rendered body content and no React ErrorBoundary crash screen
  const bodyText = await page.evaluate(() => (document.body.innerText || '').trim());
  expect(bodyText.length, `Route ${routePath} rendered blank page`).toBeGreaterThan(30);
  expect(bodyText, `Route ${routePath} hit an error boundary`).not.toMatch(
    /حدث خطأ غير متوقع في هذا القسم|Unexpected error in this module|Something went wrong/i
  );

  // Check visible images loaded cleanly (skip external unsplash if offline, check local assets)
  const brokenLocalImages = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('img'))
      .filter((img) => img.offsetParent !== null && img.src && img.src.startsWith(window.location.origin))
      .filter((img) => !img.complete || img.naturalWidth === 0)
      .map((img) => img.src);
  });
  expect(brokenLocalImages, `Broken local images on ${routePath}`).toEqual([]);

  guard.assertClean(routePath);
}
