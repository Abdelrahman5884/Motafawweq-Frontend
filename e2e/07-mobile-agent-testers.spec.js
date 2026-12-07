import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { attachRuntimeGuard, loginViaUi } from './helpers/e2e-utils.js';

/**
 * Motafawweq Mobile-Agent-Testers Suite
 * Inspired by https://github.com/pierridotite/mobile-agent-testers
 *
 * Runs autonomous persona-based mobile QA across every public & role portal:
 *  - Persona A: Egyptian Student on Compact Android (360x800, ar-EG RTL, Light, Touch)
 *  - Persona B: Teacher on iPhone 14/15 (390x844, ar-EG RTL, Dark, Touch)
 *  - Persona C: Center Manager on Compact Android (360x800, ar-EG RTL, Light, Touch)
 *  - Persona D: Parent on iPhone SE + English LTR + Large Text (375x667, en-US LTR)
 *  - Persona E: Super Admin on Android Phone (360x800, ar-EG RTL, Dark)
 *  - Persona F: First-Time Visitor on Public + Auth Pages (360x800 & 390x844, RTL & LTR)
 *
 * Checks every screen for:
 *  1. Horizontal viewport overflow (scrollWidth > innerWidth) & exact offending selectors
 *  2. Clipped elements overflowing past viewport bounds (outside scroll containers)
 *  3. Unwrapped wide <table> elements that break narrow viewports
 *  4. Inputs/selects/textareas with computed font-size < 16px (causes iOS Safari auto-zoom)
 *  5. Undersized primary interactive touch targets (< 36px height on nav/buttons/inputs)
 *  6. Broken local images, ErrorBoundary crashes, blank screens, JS & 5xx errors
 *  7. Mobile navigation (sidebar drawer / bottom nav) usability
 */

const REPORT_ONLY = process.env.MOBILE_AUDIT_REPORT === '1';
const REPORT_DIR = process.env.MOBILE_REPORT_DIR || path.join(process.cwd(), 'e2e', '.mobile-audit-reports');

function writePersonaReport(slug, findings) {
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  const file = path.join(REPORT_DIR, `${slug}.json`);
  fs.writeFileSync(
    file,
    JSON.stringify(
      {
        slug,
        generatedAt: new Date().toISOString(),
        totalIssues: findings.length,
        criticalCount: findings.filter((f) => f.severity === 'critical').length,
        warningCount: findings.filter((f) => f.severity === 'warning').length,
        findings,
      },
      null,
      2
    ),
    'utf8'
  );
}

const PUBLIC_ROUTES = [
  '/',
  '/features',
  '/pricing',
  '/marketplace',
  '/verify',
  '/login',
  '/register',
  '/forgot-password',
  '/non-existent-mobile-404-check',
];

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
  '/teacher/notifications',
  '/teacher/settings',
];

const CENTER_ROUTES = [
  '/center/dashboard',
  '/center/groups',
  '/center/exams',
  '/center/halls',
  '/center/operations',
  '/center/billing',
  '/center/notifications',
  '/center/settings',
];

const PARENT_ROUTES = [
  '/parent/dashboard?tab=overview',
  '/parent/dashboard?tab=courses',
  '/parent/dashboard?tab=attendance',
  '/parent/dashboard?tab=exams',
  '/parent/dashboard?tab=homework',
  '/parent/dashboard?tab=financials',
  '/parent/dashboard?tab=settings',
  '/parent/notifications',
];

const ADMIN_ROUTES = [
  '/admin/dashboard?tab=overview',
  '/admin/dashboard?tab=users',
  '/admin/dashboard?tab=courses',
  '/admin/dashboard?tab=financials',
  '/admin/dashboard?tab=champions',
  '/admin/dashboard?tab=announcements',
  '/admin/dashboard?tab=system',
  '/admin/notifications',
];

const allFindings = [];

async function auditMobileRoute(page, persona, routePath, guard, { allow404 = false } = {}) {
  await page.goto(routePath, { waitUntil: 'domcontentloaded' });
  await page.waitForLoadState('networkidle', { timeout: 2500 }).catch(() => {});
  await page.waitForTimeout(450);

  const metrics = await page.evaluate(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const docOverflowPx = Math.max(0, document.documentElement.scrollWidth - vw);
    const bodyOverflowPx = Math.max(0, document.body.scrollWidth - vw);

    const isInsideHorizontalScroller = (el) => {
      let curr = el.parentElement;
      while (curr && curr !== document.body && curr !== document.documentElement) {
        const cs = getComputedStyle(curr);
        if (
          (cs.overflowX === 'auto' || cs.overflowX === 'scroll') &&
          curr.scrollWidth > curr.clientWidth + 2
        ) {
          return true;
        }
        curr = curr.parentElement;
      }
      return false;
    };

    const describeEl = (el) => {
      const tag = el.tagName.toLowerCase();
      const id = el.id ? `#${el.id}` : '';
      const cls =
        typeof el.className === 'string' && el.className.trim()
          ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
          : '';
      const txt = (el.innerText || el.getAttribute('aria-label') || el.getAttribute('placeholder') || '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 36);
      return `${tag}${id}${cls}${txt ? `("${txt}")` : ''}`;
    };

    // 1. Elements protruding beyond viewport horizontally (not inside an overflow-x scroller)
    const clippedElements = [];
    const candidates = document.querySelectorAll('main *, header *, nav *, section *, form *, [role="dialog"] *');
    for (const el of candidates) {
      if (clippedElements.length >= 6) break;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 8 || rect.height < 8) continue;
      if (rect.top > vh * 3) continue; // focus on reachable content
      if ((rect.right > vw + 4 || rect.left < -4) && !isInsideHorizontalScroller(el)) {
        // Skip hidden off-canvas sidebar drawer
        if (el.closest('.app-sidebar:not(.sidebar-mobile-open)')) continue;
        // Skip decorative absolute glows/orbs with pointer-events: none
        if (cs.pointerEvents === 'none' && (cs.position === 'absolute' || cs.position === 'fixed')) continue;
        clippedElements.push({
          el: describeEl(el),
          left: Math.round(rect.left),
          right: Math.round(rect.right),
          width: Math.round(rect.width),
          vw,
        });
      }
    }

    // 2. Unwrapped wide tables
    const unwrappedTables = [];
    for (const tbl of document.querySelectorAll('table')) {
      const rect = tbl.getBoundingClientRect();
      if (rect.width > vw + 2 && !isInsideHorizontalScroller(tbl)) {
        unwrappedTables.push({
          el: describeEl(tbl),
          width: Math.round(rect.width),
          vw,
        });
      }
    }

    // 3. Inputs/selects/textareas with computed font-size < 16px (triggers iOS auto-zoom)
    const zoomRiskInputs = [];
    for (const inp of document.querySelectorAll('input:not([type="checkbox"]):not([type="radio"]):not([type="hidden"]):not([type="range"]):not([type="file"]), select, textarea')) {
      const cs = getComputedStyle(inp);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const rect = inp.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 14) continue;
      const fs = parseFloat(cs.fontSize);
      if (fs > 0 && fs < 15.5) {
        zoomRiskInputs.push({ el: describeEl(inp), fontSize: Number(fs.toFixed(1)) });
      }
    }

    // 4. Critically cramped primary interactive buttons/controls (< 34px height in header/nav/main)
    const crampedControls = [];
    for (const ctrl of document.querySelectorAll('header button, header a, nav button, nav a, main button[type="submit"], [role="tablist"] button')) {
      if (crampedControls.length >= 8) break;
      const cs = getComputedStyle(ctrl);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      if (ctrl.closest('.app-sidebar:not(.sidebar-mobile-open)')) continue;
      const rect = ctrl.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      if (rect.height < 34 || rect.width < 34) {
        crampedControls.push({
          el: describeEl(ctrl),
          w: Math.round(rect.width),
          h: Math.round(rect.height),
        });
      }
    }

    // 5. Horizontal-scroll overflow inside navbar itself
    const header = document.querySelector('header');
    const headerOverflowPx = header ? Math.max(0, header.scrollWidth - vw) : 0;

    // 6. Broken local images
    const brokenImages = Array.from(document.querySelectorAll('img'))
      .filter((img) => img.offsetParent !== null && img.src && img.src.startsWith(window.location.origin))
      .filter((img) => !img.complete || img.naturalWidth === 0)
      .map((img) => img.src);

    // 7. Body text sanity
    const bodyText = (document.body.innerText || '').trim();
    const hasErrorBoundary = /حدث خطأ غير متوقع في هذا القسم|Unexpected error in this module|Something went wrong/i.test(bodyText);

    return {
      vw,
      vh,
      docOverflowPx,
      bodyOverflowPx,
      headerOverflowPx,
      clippedElements,
      unwrappedTables,
      zoomRiskInputs: zoomRiskInputs.slice(0, 5),
      crampedControls,
      brokenImages,
      bodyLen: bodyText.length,
      hasErrorBoundary,
    };
  });

  const finding = {
    persona: persona.name,
    viewport: `${persona.viewport.width}x${persona.viewport.height}`,
    lang: persona.lang,
    theme: persona.theme,
    route: routePath,
    ...metrics,
    pageErrors: [...guard.pageErrors],
    serverErrors: [...guard.serverErrors],
    consoleErrors: [...guard.consoleErrors],
  };

  const hasCritical =
    metrics.docOverflowPx > 2 ||
    metrics.headerOverflowPx > 2 ||
    metrics.unwrappedTables.length > 0 ||
    metrics.brokenImages.length > 0 ||
    metrics.hasErrorBoundary ||
    metrics.bodyLen < 20 ||
    guard.pageErrors.length > 0 ||
    guard.serverErrors.length > 0 ||
    (!allow404 && guard.consoleErrors.length > 0);

  const hasWarning =
    metrics.clippedElements.length > 0 ||
    metrics.zoomRiskInputs.length > 0 ||
    metrics.crampedControls.length > 0;

  if (hasCritical || hasWarning) {
    allFindings.push({ ...finding, severity: hasCritical ? 'critical' : 'warning' });
  }

  guard.reset();

  if (!REPORT_ONLY) {
    expect(metrics.hasErrorBoundary, `[${persona.name} ${routePath}] ErrorBoundary rendered`).toBe(false);
    expect(metrics.bodyLen, `[${persona.name} ${routePath}] Blank screen`).toBeGreaterThan(20);
    expect(metrics.brokenImages, `[${persona.name} ${routePath}] Broken images`).toEqual([]);
    expect(metrics.docOverflowPx, `[${persona.name} ${routePath}] Horizontal viewport overflow`).toBeLessThanOrEqual(2);
    expect(metrics.headerOverflowPx, `[${persona.name} ${routePath}] Header horizontal overflow`).toBeLessThanOrEqual(2);
    expect(metrics.unwrappedTables, `[${persona.name} ${routePath}] Unwrapped wide tables`).toEqual([]);
    expect(metrics.zoomRiskInputs, `[${persona.name} ${routePath}] iOS input auto-zoom risk (<16px)`).toEqual([]);
    expect(metrics.crampedControls, `[${persona.name} ${routePath}] Cramped mobile touch targets (<34px)`).toEqual([]);
    expect(finding.pageErrors, `[${persona.name} ${routePath}] JS page errors`).toEqual([]);
    expect(finding.serverErrors, `[${persona.name} ${routePath}] HTTP 5xx errors`).toEqual([]);
  }
}

async function applyPersonaPreferences(page, persona) {
  await page.addInitScript(({ lang, theme, fontScale }) => {
    localStorage.setItem('motafawweq_lang', lang);
    localStorage.setItem('motafawweq_theme', theme);
    if (fontScale && fontScale !== 1) {
      const applyScale = () => {
        if (document.documentElement) {
          document.documentElement.style.fontSize = `${Math.round(16 * fontScale)}px`;
        }
      };
      if (document.documentElement) {
        applyScale();
      } else {
        document.addEventListener('DOMContentLoaded', applyScale, { once: true });
      }
    }
  }, { lang: persona.lang, theme: persona.theme, fontScale: persona.fontScale || 1 });
}

test.describe('07. Mobile-Agent-Testers — Multi-Persona Full Platform Mobile Audit', () => {
  test.describe.configure({ mode: 'parallel' });

  test('Persona F: Public & Auth pages on Compact Android (360x800 RTL Light) & iPhone Dark (390x844)', async ({ browser }) => {
    test.setTimeout(120_000);
    const startIdx = allFindings.length;
    const personas = [
      { name: 'Public-Android-360-RTL-Light', viewport: { width: 360, height: 800 }, lang: 'ar', theme: 'light', hasTouch: true, isMobile: true },
      { name: 'Public-iPhone-390-LTR-Dark', viewport: { width: 390, height: 844 }, lang: 'en', theme: 'dark', hasTouch: true, isMobile: true },
    ];

    for (const persona of personas) {
      const ctx = await browser.newContext({
        viewport: persona.viewport,
        hasTouch: true,
        isMobile: true,
        locale: persona.lang === 'ar' ? 'ar-EG' : 'en-US',
      });
      const page = await ctx.newPage();
      await applyPersonaPreferences(page, persona);
      const guard = attachRuntimeGuard(page, { allowStatuses: [404] });

      for (const route of PUBLIC_ROUTES) {
        await auditMobileRoute(page, persona, route, guard, { allow404: route.includes('404') });
      }
      await ctx.close();
    }
    writePersonaReport('persona-public', allFindings.slice(startIdx));
  });

  test('Persona A: Student Portal (18 views) on Compact Android 360x800 RTL Light + Drawer & Bottom Nav', async ({ browser }) => {
    test.setTimeout(120_000);
    const startIdx = allFindings.length;
    const persona = { name: 'Student-Android-360-RTL-Light', viewport: { width: 360, height: 800 }, lang: 'ar', theme: 'light' };
    const ctx = await browser.newContext({ viewport: persona.viewport, hasTouch: true, isMobile: true, locale: 'ar-EG' });
    const page = await ctx.newPage();
    await applyPersonaPreferences(page, persona);
    const guard = attachRuntimeGuard(page);

    await loginViaUi(page, 'student');
    guard.reset();

    for (const route of STUDENT_ROUTES) {
      await auditMobileRoute(page, persona, route, guard);
    }

    // Mobile interactive check: verify Thumb-Zone Bottom Nav & Sidebar Drawer work seamlessly on 360px phone
    await page.goto('/student/dashboard', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(300);
    const bottomNav = page.locator('nav.mobile-bottom-nav');
    await expect(bottomNav).toBeVisible();
    // 1-thumb tap from Bottom Nav to Exams
    await bottomNav.locator('a[href="/student/exam"]').click({ timeout: 5000 });
    await page.waitForURL((url) => url.pathname === '/student/exam', { timeout: 10_000 });
    // Open Sidebar Drawer from Bottom Nav Menu button & close via 40x40px close button
    await bottomNav.locator('button').click({ timeout: 5000 });
    await page.waitForTimeout(250);
    await expect(page.locator('.app-sidebar.sidebar-mobile-open')).toBeVisible();
    await page.locator('.app-sidebar button[aria-label="إغلاق القائمة"]').click({ timeout: 5000 });
    await page.waitForTimeout(250);
    await expect(page.locator('.app-sidebar.sidebar-mobile-open')).toHaveCount(0);

    await ctx.close();
    writePersonaReport('persona-student', allFindings.slice(startIdx));
  });

  test('Persona B: Teacher Portal (15 views) on iPhone 390x844 RTL Dark', async ({ browser }) => {
    test.setTimeout(120_000);
    const startIdx = allFindings.length;
    const persona = { name: 'Teacher-iPhone-390-RTL-Dark', viewport: { width: 390, height: 844 }, lang: 'ar', theme: 'dark' };
    const ctx = await browser.newContext({ viewport: persona.viewport, hasTouch: true, isMobile: true, locale: 'ar-EG' });
    const page = await ctx.newPage();
    await applyPersonaPreferences(page, persona);
    const guard = attachRuntimeGuard(page);

    await loginViaUi(page, 'teacher');
    guard.reset();

    for (const route of TEACHER_ROUTES) {
      await auditMobileRoute(page, persona, route, guard);
    }
    await ctx.close();
    writePersonaReport('persona-teacher', allFindings.slice(startIdx));
  });

  test('Persona C: Center Portal (8 views incl. Center Exams) on Compact Android 360x800 RTL Light', async ({ browser }) => {
    test.setTimeout(120_000);
    const startIdx = allFindings.length;
    const persona = { name: 'Center-Android-360-RTL-Light', viewport: { width: 360, height: 800 }, lang: 'ar', theme: 'light' };
    const ctx = await browser.newContext({ viewport: persona.viewport, hasTouch: true, isMobile: true, locale: 'ar-EG' });
    const page = await ctx.newPage();
    await applyPersonaPreferences(page, persona);
    const guard = attachRuntimeGuard(page);

    await loginViaUi(page, 'center');
    guard.reset();

    for (const route of CENTER_ROUTES) {
      await auditMobileRoute(page, persona, route, guard);
    }
    await ctx.close();
    writePersonaReport('persona-center', allFindings.slice(startIdx));
  });

  test('Persona D: Parent Portal (8 tabs) on iPhone SE 375x667 English LTR + Large Text (1.15x)', async ({ browser }) => {
    test.setTimeout(120_000);
    const startIdx = allFindings.length;
    const persona = { name: 'Parent-iPhoneSE-375-LTR-LargeText', viewport: { width: 375, height: 667 }, lang: 'en', theme: 'light', fontScale: 1.15 };
    const ctx = await browser.newContext({ viewport: persona.viewport, hasTouch: true, isMobile: true, locale: 'en-US' });
    const page = await ctx.newPage();
    await applyPersonaPreferences(page, persona);
    const guard = attachRuntimeGuard(page);

    await loginViaUi(page, 'parent');
    guard.reset();

    for (const route of PARENT_ROUTES) {
      await auditMobileRoute(page, persona, route, guard);
    }
    await ctx.close();
    writePersonaReport('persona-parent', allFindings.slice(startIdx));
  });

  test('Persona E: Super Admin Portal (8 tabs) on Compact Android 360x800 RTL Dark', async ({ browser }) => {
    test.setTimeout(120_000);
    const startIdx = allFindings.length;
    const persona = { name: 'Admin-Android-360-RTL-Dark', viewport: { width: 360, height: 800 }, lang: 'ar', theme: 'dark' };
    const ctx = await browser.newContext({ viewport: persona.viewport, hasTouch: true, isMobile: true, locale: 'ar-EG' });
    const page = await ctx.newPage();
    await applyPersonaPreferences(page, persona);
    const guard = attachRuntimeGuard(page);

    await loginViaUi(page, 'admin');
    guard.reset();

    for (const route of ADMIN_ROUTES) {
      await auditMobileRoute(page, persona, route, guard);
    }
    await ctx.close();
    writePersonaReport('persona-admin', allFindings.slice(startIdx));
  });
});
