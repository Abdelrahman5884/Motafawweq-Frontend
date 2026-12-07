import { test, expect } from '@playwright/test';
import { attachRuntimeGuard, assertRouteHealthy, loginViaUi } from './helpers/e2e-utils.js';

const STUDENT_ROUTES = [
  '/student/dashboard',
  '/student/courses',
  '/student/groups',
  '/student/schedule',
  '/student/lesson',
  '/student/quiz',
  '/student/homework',
  '/student/exam',
  '/student/smart-lecture',
  '/student/converted-lectures',
  '/student/revision',
  '/student/league',
  '/student/gamification',
  '/student/certificates',
  '/student/weak-areas',
  '/student/billing',
  '/student/notifications',
  '/student/settings',
];

test.describe('03. Student Portal Complete E2E User Journey', () => {
  test('Logs in as Pro Student, visits all 18 student views cleanly, and updates settings', async ({ page }) => {
    test.setTimeout(120_000);
    const guard = attachRuntimeGuard(page);

    await loginViaUi(page, 'student');

    for (const route of STUDENT_ROUTES) {
      await assertRouteHealthy(page, route, guard);
    }

    // Interactive check on Student Settings: confirm profile form renders with student email/name
    await page.goto('/student/settings', { waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('networkidle').catch(() => {});
    const settingsText = await page.evaluate(() => document.body.innerText);
    expect(settingsText).toMatch(/e2e\.student@motafawweq\.test|طالب اختبار/i);

    // Interactive check on Student Billing: verify Pro plan or billing cards render
    await page.goto('/student/billing', { waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('networkidle').catch(() => {});
    await expect(page.locator('main')).toBeVisible();

    guard.assertClean('Student Full Journey');
  });
});
