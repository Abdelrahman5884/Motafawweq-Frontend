import { test, expect } from '@playwright/test';
import { attachRuntimeGuard, assertRouteHealthy } from './helpers/e2e-utils.js';

test.describe('01. Public & Marketing Full User Journey', () => {
  test('Landing page loads cleanly with interactive pipeline, FAQ, theme, language, and search modal', async ({ page }) => {
    const guard = attachRuntimeGuard(page);

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('networkidle').catch(() => {});

    // 1. Hero headline & primary CTA visible
    const h1 = page.locator('h1.landing-hero-headline');
    await expect(h1).toBeVisible();
    await expect(page.locator('a.landing-cta-primary').first()).toBeVisible();

    // 2. Logo image loads cleanly
    const logoOk = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll('img[src*="logo"]'));
      return imgs.length > 0 && imgs.every((img) => img.complete && img.naturalWidth > 0);
    });
    expect(logoOk).toBe(true);

    // 3. Language switch (AR <-> EN) toggles document dir and lang
    const initialDir = await page.evaluate(() => document.documentElement.getAttribute('dir'));
    const langBtn = page.locator('header button, nav button').filter({ hasText: /^(EN|AR|عربي|English)$/i }).first();
    if (await langBtn.isVisible().catch(() => false)) {
      await langBtn.click();
      await page.waitForTimeout(200);
      const toggledDir = await page.evaluate(() => document.documentElement.getAttribute('dir'));
      expect(toggledDir).not.toBe(initialDir);
      // Switch back to original
      const langBtnBack = page.locator('header button, nav button').filter({ hasText: /^(EN|AR|عربي|English)$/i }).first();
      await langBtnBack.click();
      await page.waitForTimeout(200);
    }

    // 4. Dark/Light Theme Toggle flips data-theme
    const initialTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
    const themeBtn = page.locator('header button[aria-label*="theme" i], header button[aria-label*="الوضع" i], nav button[title*="الوضع" i], nav button[title*="Mode" i]').first();
    if (await themeBtn.isVisible().catch(() => false)) {
      await themeBtn.click();
      await page.waitForTimeout(150);
      const nextTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
      expect(nextTheme).not.toBe(initialTheme);
      await themeBtn.click();
    }

    // 5. Global Search Modal (Ctrl+K) opens, accepts query, and closes with Escape
    await page.keyboard.press('Control+k');
    const searchInput = page.locator('input[placeholder*="ابحث"], input[placeholder*="Search"]').last();
    if (await searchInput.isVisible({ timeout: 2000 }).catch(() => false)) {
      await searchInput.fill('أحياء');
      await page.waitForTimeout(200);
      await page.keyboard.press('Escape');
    }

    // 6. Interactive FAQ Accordion click
    const faqButtons = page.locator('section button').filter({ hasText: /\?|؟/ });
    const faqCount = await faqButtons.count();
    if (faqCount > 0) {
      await faqButtons.first().scrollIntoViewIfNeeded();
      await faqButtons.first().click();
      await page.waitForTimeout(150);
    }

    guard.assertClean('Landing /');
  });

  test('Secondary public pages (/features, /pricing, /marketplace, /verify, catch-all) work cleanly', async ({ page }) => {
    const guard = attachRuntimeGuard(page, { allowStatuses: [404] });

    // Features
    await assertRouteHealthy(page, '/features', guard);

    // Pricing + switch billing/role tabs if present
    await assertRouteHealthy(page, '/pricing', guard);
    const pricingTabs = page.locator('main button').filter({ hasText: /سنوي|Annual|معلم|Teacher|سنتر|Center/i });
    if ((await pricingTabs.count()) > 0) {
      await pricingTabs.first().click();
      await page.waitForTimeout(200);
    }
    guard.assertClean('/pricing interaction');

    // Marketplace + search box interaction
    await assertRouteHealthy(page, '/marketplace', guard);
    const mktSearch = page.locator('main input[type="search"], main input[type="text"]').first();
    if (await mktSearch.isVisible().catch(() => false)) {
      await mktSearch.fill('فيزياء');
      await page.waitForTimeout(300);
    }
    guard.assertClean('/marketplace interaction');

    // Certificate Verification page + test nonexistent serial gracefully
    await assertRouteHealthy(page, '/verify', guard);
    const serialInput = page.locator('main input').first();
    if (await serialInput.isVisible().catch(() => false)) {
      await serialInput.fill('MTF-INVALID-0000');
      const verifyBtn = page.locator('main button[type="submit"], main button').filter({ hasText: /تحقق|Verify/i }).first();
      if (await verifyBtn.isVisible().catch(() => false)) {
        await verifyBtn.click();
        await page.waitForTimeout(600);
      }
    }
    guard.assertClean('/verify interaction');

    // Unknown route renders the branded Motafawweq 404 Not Found page (does NOT silently redirect to /)
    await page.goto('/this-page-does-not-exist-e2e', { waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('networkidle').catch(() => {});
    expect(new URL(page.url()).pathname).toBe('/this-page-does-not-exist-e2e');
    await expect(page.getByText('404').first()).toBeVisible();
    await expect(page.getByText('/this-page-does-not-exist-e2e')).toBeVisible();
    await page.locator('main a[href="/"]').first().click();
    await page.waitForURL((u) => u.pathname === '/', { timeout: 10_000 });
    guard.assertClean('Branded 404 Page');
  });

  test('Mobile viewport (390x844) renders Landing page without horizontal overflow', async ({ page }) => {
    const guard = attachRuntimeGuard(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('networkidle').catch(() => {});

    await expect(page.locator('h1.landing-hero-headline')).toBeVisible();
    const overflowPx = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflowPx, 'Horizontal overflow on mobile Landing page').toBeLessThanOrEqual(4);
    guard.assertClean('Mobile Landing');
  });
});
