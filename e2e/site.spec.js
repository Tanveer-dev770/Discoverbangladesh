import { test, expect } from '@playwright/test';
import { watchErrors, demoIdentity } from './helpers.js';

test.describe('Home page', () => {
  test('renders all sections with no app errors', async ({ page }) => {
    const checkErrors = watchErrors(page, 'home');
    await page.goto('/');
    await expect(page.locator('h1')).toContainText('Discover Bangladesh');
    await expect(page.locator('.demo-banner')).toBeVisible();
    await expect(page.locator('.hero__stats')).toBeVisible();
    await expect(page.locator('.place-card').first()).toBeVisible();
    await expect(page.locator('.division-card')).toHaveCount(8);
    await expect(page.locator('.district-card')).not.toHaveCount(0);
    await expect(page.locator('.category-card').first()).toBeVisible();
    await expect(page.locator('.experience-tile').first()).toBeVisible();
    await expect(page.locator('.guide-card').first()).toBeVisible();
    checkErrors();
  });

  test('header search shows live suggestions and navigates to a place', async ({ page }) => {
    await page.goto('/');
    await page.fill('#header-search-input', 'cox');
    const suggestion = page.locator('#header-search-dropdown a', { hasText: 'Cox' }).first();
    await expect(suggestion).toBeVisible({ timeout: 6000 });
    await suggestion.click();
    await expect(page).toHaveURL(/\/places\/cox-s-bazar-beach$/);
    await expect(page.locator('h1')).toContainText('Cox');
  });
});

test.describe('Place pages', () => {
  test('renders hero, facts, gallery, map, reviews and nearby places', async ({ page }) => {
    const checkErrors = watchErrors(page, 'place page');
    await page.goto('/places/cox-s-bazar-beach');
    await expect(page.locator('h1')).toContainText('Cox');
    await expect(page.locator('.place-hero__lead')).toBeVisible();
    await expect(page.locator('.place-facts .place-fact').first()).toBeVisible();
    await expect(page.locator('.prose p').first()).toBeVisible();
    await expect(page.locator('.todo-list li').first()).toBeVisible();
    await expect(page.locator('#reviews')).toBeVisible();
    await expect(page.locator('.reviews__list')).toBeVisible();
    await expect(page.locator('.place-card').first()).toBeVisible();
    checkErrors();
  });

  test('gallery grid opens a lightbox', async ({ page }) => {
    await page.goto('/places/sundarbans');
    const first = page.locator('[data-gallery] .gallery__item').first();
    await expect(first).toBeVisible();
    await first.click();
    const lightbox = page.locator('.lightbox');
    await expect(lightbox).toBeVisible();
    await expect(lightbox.locator('.lightbox__img-wrap img')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(lightbox).toHaveCount(0);
  });

  test('leaflet map initializes', async ({ page }) => {
    await page.goto('/places/sajek-valley');
    const map = page.locator('#place-map');
    await expect(map).toBeVisible();
    await expect(map).toHaveClass(/leaflet-container/, { timeout: 20_000 });
    await expect(map.locator('.leaflet-control-zoom')).toBeVisible();
    await expect(map.locator('.leaflet-tile-pane')).toHaveCount(1);
  });
});

test.describe('Browse pages', () => {
  test('destinations listing shows cards and pagination', async ({ page }) => {
    await page.goto('/destinations');
    await expect(page.locator('.place-card').first()).toBeVisible();
    await expect(page.locator('.pagination')).toBeVisible();
    const firstUrl = page.url();
    await page.locator('.pagination a', { hasText: '2' }).first().click();
    await expect(page).not.toHaveURL(firstUrl);
    await expect(page.locator('.place-card').first()).toBeVisible();
  });

  test('division page renders districts and places', async ({ page }) => {
    await page.goto('/destinations/chattogram');
    await expect(page.locator('h1')).toContainText('Chattogram');
    await expect(page.locator('.place-card').first()).toBeVisible();
    await expect(page.locator('.district-card').first()).toBeVisible();
  });

  test('districts index shows all 64 districts', async ({ page }) => {
    await page.goto('/districts');
    await expect(page.locator('.district-card')).toHaveCount(64);
  });

  test('district page renders its places', async ({ page }) => {
    await page.goto('/districts/coxs-bazar');
    await expect(page.locator('h1')).toContainText('Cox');
    await expect(page.locator('.place-card').first()).toBeVisible();
  });

  test('experiences index and category page', async ({ page }) => {
    await page.goto('/categories');
    await expect(page.locator('.category-card')).toHaveCount(19);
    await page.goto('/categories/beaches');
    await expect(page.locator('h1')).toContainText('Beaches');
    await expect(page.locator('.place-card').first()).toBeVisible();
  });

  test('search results page', async ({ page }) => {
    await page.goto('/search?q=beach');
    await expect(page.locator('.place-card').first()).toBeVisible();
    await expect(page.locator('.place-card').first()).toContainText(/Cox|Beach|beach/i);
  });
});

test.describe('Auth, favorites and account', () => {
  test('favorites requires sign-in when logged out', async ({ page }) => {
    await page.goto('/favorites');
    await expect(page.locator('.state h3')).toContainText('Sign in to see your favorites');
  });

  test('demo sign-in works and redirects to profile', async ({ page }) => {
    await page.goto('/login');
    await page.locator('[data-demo-login]').click();
    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.locator('h1')).toContainText('My Profile');
    await expect(page.locator('.header-account')).toBeVisible();
  });

  test('saving a favorite persists to the favorites page', async ({ page }) => {
    demoIdentity(page, { email: 'fav@demo.dev', name: 'Fav Tester' });
    await page.goto('/places/cox-s-bazar-beach');
    await expect(page.locator('.place-card-side [data-favorite]')).toBeVisible();
    await page.locator('.place-card-side [data-favorite]').click();
    await expect(page.locator('.place-card-side [data-favorite]')).toContainText(/Saved/i);
    await page.goto('/favorites');
    await expect(page.locator('.place-card').first()).toBeVisible();
    await expect(page.locator('.place-card').first()).toContainText(/Cox/i);
  });

  test('profile shows the signed-in user and sign out works', async ({ page }) => {
    demoIdentity(page, { email: 'p@demo.dev', name: 'Profile Test' });
    await page.goto('/profile');
    await expect(page.locator('input[name="full_name"]')).toHaveValue('Profile Test');
    await page.locator('[data-signout]').click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('.header-account')).toHaveCount(0);
  });
});

test.describe('Misc', () => {
  test('unknown route shows the 404 state', async ({ page }) => {
    await page.goto('/does-not-exist');
    await expect(page.locator('#app')).toContainText('Page not found');
  });

  test('footer links render and nav to destinations', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.site-footer')).toBeVisible();
    await page.locator('.main-nav a', { hasText: 'Districts' }).first().click();
    await expect(page).toHaveURL(/\/districts$/);
  });
});