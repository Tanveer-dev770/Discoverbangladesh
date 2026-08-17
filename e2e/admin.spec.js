import { test, expect } from '@playwright/test';
import { watchErrors, demoIdentity, demoAdmin } from './helpers.js';

test.describe('Admin access control', () => {
  test('blocks anonymous visitors', async ({ page }) => {
    await page.goto('/admin');
    await expect(page.locator('.admin-login-screen')).toBeVisible();
    await expect(page.locator('.admin-login-screen')).toContainText('Sign in required');
  });

  test('blocks regular users', async ({ page }) => {
    demoIdentity(page);
    await page.goto('/admin');
    await expect(page.locator('.admin-login-screen')).toBeVisible();
    await expect(page.locator('.admin-login-screen')).toContainText('Admin access');
  });
});

test.describe('Admin dashboard', () => {
  test('renders stats, recent places and charts without errors', async ({ page }) => {
    demoAdmin(page);
    const checkErrors = watchErrors(page, 'admin dashboard');
    await page.goto('/admin');
    await expect(page.locator('.admin-shell')).toBeVisible();
    await expect(page.locator('.admin-stat').first()).toBeVisible();
    await expect(page.locator('.admin-stat')).toHaveCount(8);
    await expect(page.locator('table.admin-table')).toBeVisible();
    await expect(page.locator('#chart-division')).toHaveCount(1);
    await expect(page.locator('#chart-category')).toHaveCount(1);
    await expect(page.locator('.admin-nav__item')).toHaveCount(10);
    checkErrors();
  });
});

test.describe('Admin sections', () => {
  test('all management sections render', async ({ page }) => {
    demoAdmin(page);
    const cases = [
      ['/admin/places', 'Destinations'],
      ['/admin/places/new', 'Add new destination'],
      ['/admin/divisions', 'Divisions'],
      ['/admin/districts', 'Districts'],
      ['/admin/categories', 'Experiences'],
      ['/admin/users', 'Users'],
      ['/admin/reviews', 'Reviews'],
      ['/admin/media', 'Media'],
      ['/admin/settings', 'Settings'],
    ];
    for (const [path, heading] of cases) {
      await page.goto(path);
      const selector = heading === 'Settings'
        ? '.admin-topbar h1'
        : '.admin-panel h2, .admin-panel__head h2, .admin-form h3';
      await expect(page.locator(selector, { hasText: heading }).first(), heading).toBeVisible({ timeout: 15_000 });
    }
  });
});

test.describe('Admin CRUD', () => {
  test('creates a division that persists across reload', async ({ page }) => {
    demoAdmin(page);
    const name = `QA Division ${Date.now()}`;
    await page.goto('/admin/divisions');
    await page.locator('[data-new-division]').click();
    const form = page.locator('#division-form');
    await expect(form).toBeVisible();
    await form.locator('input[name="name"]').fill(name);
    await form.locator('input[name="slug"]').fill(`qa-division-${Date.now()}`);
    const navPromise = page.waitForNavigation({ waitUntil: 'load', timeout: 15_000 });
    await page.locator('.modal [data-save]').click();
    await navPromise;
    await expect(page.locator('table tbody tr', { hasText: name }).first()).toBeVisible({ timeout: 10_000 });
  });

  test('creates a new place via the form and lists it', async ({ page }) => {
    demoAdmin(page);
    const name = `QA Place ${Date.now()}`;
    await page.goto('/admin/places/new');
    await expect(page.locator('#place-form')).toBeVisible();
    await page.locator('#f-name').fill(name);
    await page.locator('#f-short_description').fill('A place created by automated QA.');
    await page.locator('#f-description').fill('A place created by automated QA.\n\nIt should appear in the admin list after saving.');
    await page.locator('#f-division_id').selectOption({ label: 'Dhaka' });
    await page.locator('#f-district_id').selectOption({ label: 'Dhaka' });
    await page.locator('#f-category_id').selectOption({ label: 'Historical' });
    await page.locator('#f-latitude').fill('23.71');
    await page.locator('#f-longitude').fill('90.41');
    await page.locator('#place-form button[type="submit"]').click();
    await page.waitForURL(/\/admin\/places/, { timeout: 15_000 });
    await expect(page.locator('table tbody tr', { hasText: name }).first()).toBeVisible({ timeout: 10_000 });
  });

  test('edits settings and shows a success toast', async ({ page }) => {
    demoAdmin(page);
    await page.goto('/admin/settings');
    const input = page.locator('#settings-form input[name="site_name"]');
    await expect(input).toBeVisible();
    await input.fill('Discover Bangladesh QA');
    await page.locator('#settings-form button[type="submit"]').click();
    await expect(page.locator('.toast')).toContainText('Settings saved');
  });
});