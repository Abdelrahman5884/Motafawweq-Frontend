import { test, expect } from '@playwright/test';
import { attachRuntimeGuard, assertRouteHealthy, loginViaUi } from './helpers/e2e-utils.js';

const TEACHER_ROUTES = [
  '/teacher/dashboard',
  '/teacher/courses',
  '/teacher/classes',
  '/teacher/schedule',
  '/teacher/students',
  '/teacher/exams',
  '/teacher/homework',
  '/teacher/studio',
  '/teacher/workspace',
  '/teacher/league',
  '/teacher/certificates',
  '/teacher/financials',
  '/teacher/billing',
  '/teacher/processing',
  '/teacher/notifications',
  '/teacher/settings',
];

test.describe('04. Teacher Portal Complete E2E User Journey', () => {
  test('Logs in as Pro Teacher, visits all 16 teacher views, and interacts with Courses & Classes', async ({ page }) => {
    test.setTimeout(120_000);
    const guard = attachRuntimeGuard(page);

    await loginViaUi(page, 'teacher');

    for (const route of TEACHER_ROUTES) {
      await assertRouteHealthy(page, route, guard);
    }

    // Interactive check on Teacher Courses: open New Course modal/drawer if available
    await page.goto('/teacher/courses', { waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('networkidle').catch(() => {});
    const createBtn = page.locator('main button').filter({ hasText: /إنشاء|جديد|New Course|Create/i }).first();
    if (await createBtn.isVisible().catch(() => false)) {
      await createBtn.click();
      await page.waitForTimeout(300);
      await page.keyboard.press('Escape');
    }

    // Interactive check on Teacher Settings: verify profile details loaded
    await page.goto('/teacher/settings', { waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('networkidle').catch(() => {});
    const teacherSettingsText = await page.evaluate(() => document.body.innerText);
    expect(teacherSettingsText).toMatch(/e2e\.teacher@motafawweq\.test|معلم اختبار/i);

    guard.assertClean('Teacher Full Journey');
  });
});
