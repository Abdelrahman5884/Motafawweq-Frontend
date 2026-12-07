import { test, expect } from '@playwright/test';
import { attachRuntimeGuard, loginViaUi } from './helpers/e2e-utils.js';

test.describe('06. End-to-End Interactive Workflows (Sidebar Nav, Real Logout, Admin Telemetry)', () => {
  test('Student navigates via live Sidebar links and performs a full Logout clearing session', async ({ page }) => {
    const guard = attachRuntimeGuard(page, { allowStatuses: [401] });

    await loginViaUi(page, 'student');

    // Navigate via real Sidebar links (SPA client-side routing — no full page reload!)
    const sidebar = page.locator('aside, [role="complementary"]').first();
    await expect(sidebar).toBeVisible();

    await sidebar.locator('a[href="/student/courses"]').first().click();
    await page.waitForURL((u) => u.pathname === '/student/courses', { timeout: 15_000 });

    await sidebar.locator('a[href="/student/homework"]').first().click();
    await page.waitForURL((u) => u.pathname === '/student/homework', { timeout: 15_000 });

    await sidebar.locator('a[href="/student/lesson"]').first().click();
    await page.waitForURL((u) => u.pathname === '/student/lesson', { timeout: 15_000 });
    await page.waitForLoadState('networkidle').catch(() => {});

    // Verify new student sees friendly empty state (NOT a 403 permission error!)
    const lessonBody = await page.evaluate(() => document.body.innerText);
    expect(lessonBody).not.toMatch(/ليس لديك الصلاحيات الكافية|403/i);

    // Click real Logout button in top header
    const logoutBtn = page.locator('button[aria-label*="خروج" i], button[aria-label*="Logout" i], button[title*="خروج" i], button[title*="Logout" i], header button:has-text("تسجيل الخروج"), header button:has-text("Logout")').first();
    await expect(logoutBtn).toBeVisible();
    await logoutBtn.click();

    // Confirm logout modal if the app asks for confirmation
    const confirmLogout = page.locator('[role="dialog"] button, .modal button').filter({ hasText: /خروج|تأكيد|Logout|Confirm/i }).first();
    if (await confirmLogout.isVisible({ timeout: 2000 }).catch(() => false)) {
      await confirmLogout.click();
    }

    // Must leave student portal and clear auth tokens
    await page.waitForURL((u) => u.pathname === '/' || u.pathname.startsWith('/login'), { timeout: 15_000 });

    // Trying to go back to /student/dashboard after logout must redirect to /login
    await page.goto('/student/dashboard', { waitUntil: 'domcontentloaded' });
    await page.waitForURL((u) => u.pathname === '/login', { timeout: 15_000 });

    guard.assertClean('Student Sidebar + Logout Flow');
  });

  test('Admin System Health & Telemetry tab renders live Server/DB/Queue/Storage diagnostics cleanly', async ({ page }) => {
    const guard = attachRuntimeGuard(page);

    await loginViaUi(page, 'admin');
    await page.goto('/admin/dashboard?tab=system', { waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('networkidle').catch(() => {});

    const bodyText = await page.evaluate(() => document.body.innerText);
    expect(bodyText).toMatch(/السيرفر|Server|المشاكل|Issues|الأمان|Security/i);

    // Click the "المشاكل / Issues" sub-tab in AdminSystemSettings to verify live issue diagnostics render
    const issuesTab = page.locator('main button').filter({ hasText: /المشاكل|Issues/i }).first();
    if (await issuesTab.isVisible().catch(() => false)) {
      await issuesTab.click();
      await page.waitForTimeout(400);
      const issuesText = await page.evaluate(() => document.body.innerText);
      expect(issuesText).toMatch(/حالة خدمات السيرفر|قاعدة البيانات|Database|PHP/i);
    }

    guard.assertClean('Admin System Telemetry');
  });
});
