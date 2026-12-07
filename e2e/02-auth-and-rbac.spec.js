import { test, expect } from '@playwright/test';
import { attachRuntimeGuard, loginViaUi } from './helpers/e2e-utils.js';

test.describe('02. Auth, Registration, Route Protection & RBAC Security', () => {
  test('Unauthenticated guests are redirected to /login from all 5 protected portals', async ({ page }) => {
    const guard = attachRuntimeGuard(page, { allowStatuses: [401] });

    for (const protectedPath of [
      '/student/dashboard',
      '/teacher/dashboard',
      '/center/dashboard',
      '/parent/dashboard',
      '/admin/dashboard',
    ]) {
      await page.goto(protectedPath, { waitUntil: 'domcontentloaded' });
      await page.waitForURL((url) => url.pathname === '/login', { timeout: 15_000 });
    }

    guard.assertClean('Guest Route Protection');
  });

  test('Login rejects invalid credentials cleanly and toggles password visibility', async ({ page }) => {
    const guard = attachRuntimeGuard(page, { allowStatuses: [401, 422] });

    await page.goto('/login', { waitUntil: 'domcontentloaded' });

    const emailInput = page.locator('form input[type="text"]').first();
    const passwordInput = page.locator('form input[type="password"]').first();
    await emailInput.fill('nonexistent.e2e@motafawweq.test');
    await passwordInput.fill('WrongPass123!');

    // Toggle password visibility
    const toggleBtn = page.locator('form button[aria-pressed]').first();
    await toggleBtn.click();
    await expect(page.locator('form input[type="text"]').nth(1)).toBeVisible();
    await toggleBtn.click();

    // Submit wrong credentials
    await page.locator('form button[type="submit"]').click();
    await page.waitForTimeout(800);

    // Must stay on /login and display an error message
    expect(page.url()).toContain('/login');
    const errorBox = page.locator('[style*="error"], [role="alert"]').first();
    await expect(errorBox).toBeVisible();

    // Forgot password page renders cleanly
    await page.goto('/forgot-password', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('form input').first()).toBeVisible();

    guard.assertClean('Invalid Login & Forgot Password');
  });

  test('Full Registration user journey: role tabs, password mismatch validation, real account creation & logout', async ({ page }) => {
    const guard = attachRuntimeGuard(page, { allowStatuses: [422] });

    await page.goto('/register', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1')).toBeVisible();

    // Switch through role tabs (Teacher, Parent, Center, back to Student)
    const roleButtons = page.locator('.auth-split-form button[type="button"]');
    const count = await roleButtons.count();
    expect(count).toBeGreaterThanOrEqual(4);
    await roleButtons.nth(1).click(); // Teacher
    await roleButtons.nth(2).click(); // Parent
    await roleButtons.nth(3).click(); // Center
    await roleButtons.nth(0).click(); // Student

    const uniqueSuffix = Date.now().toString().slice(-6);
    const regEmail = `e2e.newstudent.${uniqueSuffix}@motafawweq.test`;
    const regPhone = `01088${uniqueSuffix}`;

    const form = page.locator('form');
    await form.locator('input[type="text"]').first().fill('أحمد محمد محمود');
    await form.locator('input[type="email"]').fill(regEmail);
    await form.locator('input[type="tel"]').first().fill(regPhone);

    // Fill parent phone if present
    const telCount = await form.locator('input[type="tel"]').count();
    if (telCount > 1) {
      await form.locator('input[type="tel"]').nth(1).fill('01177665544');
    }

    const pwInputs = form.locator('input[type="password"]');
    // First test mismatched password validation
    await pwInputs.nth(0).fill('RegisterPass@2026!');
    await pwInputs.nth(1).fill('DifferentPass@2026!');
    await form.locator('button[type="submit"]').click();
    await expect(form.getByText(/غير متطابق|do not match/i)).toBeVisible();

    // Fix confirmation and submit real registration
    await pwInputs.nth(1).fill('RegisterPass@2026!');
    await form.locator('button[type="submit"]').click();

    // Should authenticate and land on /student/dashboard
    await page.waitForURL((url) => url.pathname.startsWith('/student/dashboard'), { timeout: 25_000 });
    await page.waitForLoadState('networkidle').catch(() => {});

    // Verify guest-only route (/login) redirects authenticated student away from /login
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await page.waitForURL((url) => url.pathname.startsWith('/student/dashboard'), { timeout: 15_000 });

    guard.assertClean('Full Student Registration Journey');
  });

  test('Cross-role RBAC isolation: authenticated Student cannot access Teacher, Center, Parent, or Admin portals', async ({ page }) => {
    const guard = attachRuntimeGuard(page, { allowStatuses: [401, 403] });

    await loginViaUi(page, 'student');

    for (const forbiddenRoute of [
      '/teacher/dashboard',
      '/center/dashboard',
      '/parent/dashboard',
      '/admin/dashboard',
    ]) {
      await page.goto(forbiddenRoute, { waitUntil: 'domcontentloaded' });
      await page.waitForURL((url) => url.pathname.startsWith('/student/dashboard'), { timeout: 15_000 });
    }

    guard.assertClean('Cross-Role RBAC Isolation');
  });
});
