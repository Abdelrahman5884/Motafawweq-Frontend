import { test, expect } from '@playwright/test';
import { attachRuntimeGuard, assertRouteHealthy, loginViaUi } from './helpers/e2e-utils.js';

const CENTER_ROUTES = [
  '/center/dashboard',
  '/center/groups',
  '/center/halls',
  '/center/operations',
  '/center/billing',
  '/center/notifications',
  '/center/settings',
];

const ADMIN_TABS = [
  'overview',
  'users',
  'courses',
  'financials',
  'champions',
  'announcements',
  'system',
];

test.describe('05. Center, Parent & Super Admin Complete E2E User Journeys', () => {
  test('Center Portal: logs in as Pro Center and verifies all 7 center views', async ({ page }) => {
    test.setTimeout(90_000);
    const guard = attachRuntimeGuard(page);

    await loginViaUi(page, 'center');

    for (const route of CENTER_ROUTES) {
      await assertRouteHealthy(page, route, guard);
    }

    guard.assertClean('Center Full Journey');
  });

  test('Parent Portal: logs in as Parent, verifies linked student and notifications', async ({ page }) => {
    test.setTimeout(60_000);
    const guard = attachRuntimeGuard(page);

    await loginViaUi(page, 'parent');

    await assertRouteHealthy(page, '/parent/dashboard', guard);
    const dashboardText = await page.evaluate(() => document.body.innerText);
    expect(dashboardText).toMatch(/طالب اختبار|E2E-STD-99|متابعة|Parent/i);

    await assertRouteHealthy(page, '/parent/notifications', guard);

    guard.assertClean('Parent Full Journey');
  });

  test('Super Admin Portal: logs in as Admin and verifies all 7 Command Center tabs + notifications', async ({ page }) => {
    test.setTimeout(120_000);
    const guard = attachRuntimeGuard(page);

    await loginViaUi(page, 'admin');

    for (const tab of ADMIN_TABS) {
      await assertRouteHealthy(page, `/admin/dashboard?tab=${tab}`, guard);
    }

    await assertRouteHealthy(page, '/admin/notifications', guard);

    guard.assertClean('Admin Full Journey');
  });
});
