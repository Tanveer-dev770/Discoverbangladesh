# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: site.spec.js >> Browse pages >> districts index shows all 64 districts
- Location: e2e\site.spec.js:86:3

# Error details

```
Error: expect(locator).toHaveCount(expected) failed

Locator:  locator('.district-card')
Expected: 64
Received: 0
Timeout:  10000ms

Call log:
  - Expect "toHaveCount" with timeout 10000ms
  - waiting for locator('.district-card')
    23 × locator resolved to 0 elements
       - unexpected value "0"

```

# Page snapshot

```yaml
- link "Skip to main content" [ref=e1] [cursor=pointer]:
  - /url: "#main"
```

# Test source

```ts
  1   | import { test, expect } from '@playwright/test';
  2   | import { watchErrors, demoIdentity } from './helpers.js';
  3   | 
  4   | test.describe('Home page', () => {
  5   |   test('renders all sections with no app errors', async ({ page }) => {
  6   |     const checkErrors = watchErrors(page, 'home');
  7   |     await page.goto('/');
  8   |     await expect(page.locator('h1')).toContainText('Discover Bangladesh');
  9   |     await expect(page.locator('.demo-banner')).toBeVisible();
  10  |     await expect(page.locator('.hero__stats')).toBeVisible();
  11  |     await expect(page.locator('.place-card').first()).toBeVisible();
  12  |     await expect(page.locator('.division-card')).toHaveCount(8);
  13  |     await expect(page.locator('.district-card')).not.toHaveCount(0);
  14  |     await expect(page.locator('.category-card').first()).toBeVisible();
  15  |     await expect(page.locator('.experience-tile').first()).toBeVisible();
  16  |     await expect(page.locator('.guide-card').first()).toBeVisible();
  17  |     checkErrors();
  18  |   });
  19  | 
  20  |   test('header search shows live suggestions and navigates to a place', async ({ page }) => {
  21  |     await page.goto('/');
  22  |     await page.fill('#header-search-input', 'cox');
  23  |     const suggestion = page.locator('#header-search-dropdown a', { hasText: 'Cox' }).first();
  24  |     await expect(suggestion).toBeVisible({ timeout: 6000 });
  25  |     await suggestion.click();
  26  |     await expect(page).toHaveURL(/\/places\/cox-s-bazar-beach$/);
  27  |     await expect(page.locator('h1')).toContainText('Cox');
  28  |   });
  29  | });
  30  | 
  31  | test.describe('Place pages', () => {
  32  |   test('renders hero, facts, gallery, map, reviews and nearby places', async ({ page }) => {
  33  |     const checkErrors = watchErrors(page, 'place page');
  34  |     await page.goto('/places/cox-s-bazar-beach');
  35  |     await expect(page.locator('h1')).toContainText('Cox');
  36  |     await expect(page.locator('.place-hero__lead')).toBeVisible();
  37  |     await expect(page.locator('.place-facts .place-fact').first()).toBeVisible();
  38  |     await expect(page.locator('.prose p').first()).toBeVisible();
  39  |     await expect(page.locator('.todo-list li').first()).toBeVisible();
  40  |     await expect(page.locator('#reviews')).toBeVisible();
  41  |     await expect(page.locator('.reviews__list')).toBeVisible();
  42  |     await expect(page.locator('.place-card').first()).toBeVisible();
  43  |     checkErrors();
  44  |   });
  45  | 
  46  |   test('gallery grid opens a lightbox', async ({ page }) => {
  47  |     await page.goto('/places/sundarbans');
  48  |     const first = page.locator('[data-gallery] .gallery__item').first();
  49  |     await expect(first).toBeVisible();
  50  |     await first.click();
  51  |     const lightbox = page.locator('.lightbox');
  52  |     await expect(lightbox).toBeVisible();
  53  |     await expect(lightbox.locator('.lightbox__img-wrap img')).toBeVisible();
  54  |     await page.keyboard.press('Escape');
  55  |     await expect(lightbox).toHaveCount(0);
  56  |   });
  57  | 
  58  |   test('leaflet map initializes', async ({ page }) => {
  59  |     await page.goto('/places/sajek-valley');
  60  |     const map = page.locator('#place-map');
  61  |     await expect(map).toBeVisible();
  62  |     await expect(map).toHaveClass(/leaflet-container/, { timeout: 20_000 });
  63  |     await expect(map.locator('.leaflet-control-zoom')).toBeVisible();
  64  |     await expect(map.locator('.leaflet-tile-pane')).toHaveCount(1);
  65  |   });
  66  | });
  67  | 
  68  | test.describe('Browse pages', () => {
  69  |   test('destinations listing shows cards and pagination', async ({ page }) => {
  70  |     await page.goto('/destinations');
  71  |     await expect(page.locator('.place-card').first()).toBeVisible();
  72  |     await expect(page.locator('.pagination')).toBeVisible();
  73  |     const firstUrl = page.url();
  74  |     await page.locator('.pagination a', { hasText: '2' }).first().click();
  75  |     await expect(page).not.toHaveURL(firstUrl);
  76  |     await expect(page.locator('.place-card').first()).toBeVisible();
  77  |   });
  78  | 
  79  |   test('division page renders districts and places', async ({ page }) => {
  80  |     await page.goto('/destinations/chattogram');
  81  |     await expect(page.locator('h1')).toContainText('Chattogram');
  82  |     await expect(page.locator('.place-card').first()).toBeVisible();
  83  |     await expect(page.locator('.district-card').first()).toBeVisible();
  84  |   });
  85  | 
  86  |   test('districts index shows all 64 districts', async ({ page }) => {
  87  |     await page.goto('/districts');
> 88  |     await expect(page.locator('.district-card')).toHaveCount(64);
      |                                                  ^ Error: expect(locator).toHaveCount(expected) failed
  89  |   });
  90  | 
  91  |   test('district page renders its places', async ({ page }) => {
  92  |     await page.goto('/districts/coxs-bazar');
  93  |     await expect(page.locator('h1')).toContainText('Cox');
  94  |     await expect(page.locator('.place-card').first()).toBeVisible();
  95  |   });
  96  | 
  97  |   test('experiences index and category page', async ({ page }) => {
  98  |     await page.goto('/categories');
  99  |     await expect(page.locator('.category-card')).toHaveCount(19);
  100 |     await page.goto('/categories/beaches');
  101 |     await expect(page.locator('h1')).toContainText('Beaches');
  102 |     await expect(page.locator('.place-card').first()).toBeVisible();
  103 |   });
  104 | 
  105 |   test('search results page', async ({ page }) => {
  106 |     await page.goto('/search?q=beach');
  107 |     await expect(page.locator('.place-card').first()).toBeVisible();
  108 |     await expect(page.locator('.place-card').first()).toContainText(/Cox|Beach|beach/i);
  109 |   });
  110 | });
  111 | 
  112 | test.describe('Auth, favorites and account', () => {
  113 |   test('favorites requires sign-in when logged out', async ({ page }) => {
  114 |     await page.goto('/favorites');
  115 |     await expect(page.locator('.state h3')).toContainText('Sign in to see your favorites');
  116 |   });
  117 | 
  118 |   test('demo sign-in works and redirects to profile', async ({ page }) => {
  119 |     await page.goto('/login');
  120 |     await page.locator('[data-demo-login]').click();
  121 |     await expect(page).toHaveURL(/\/profile$/);
  122 |     await expect(page.locator('h1')).toContainText('My Profile');
  123 |     await expect(page.locator('.header-account')).toBeVisible();
  124 |   });
  125 | 
  126 |   test('saving a favorite persists to the favorites page', async ({ page }) => {
  127 |     demoIdentity(page, { email: 'fav@demo.dev', name: 'Fav Tester' });
  128 |     await page.goto('/places/cox-s-bazar-beach');
  129 |     await expect(page.locator('.place-card-side [data-favorite]')).toBeVisible();
  130 |     await page.locator('.place-card-side [data-favorite]').click();
  131 |     await expect(page.locator('.place-card-side [data-favorite]')).toContainText(/Saved/i);
  132 |     await page.goto('/favorites');
  133 |     await expect(page.locator('.place-card').first()).toBeVisible();
  134 |     await expect(page.locator('.place-card').first()).toContainText(/Cox/i);
  135 |   });
  136 | 
  137 |   test('profile shows the signed-in user and sign out works', async ({ page }) => {
  138 |     demoIdentity(page, { email: 'p@demo.dev', name: 'Profile Test' });
  139 |     await page.goto('/profile');
  140 |     await expect(page.locator('input[name="full_name"]')).toHaveValue('Profile Test');
  141 |     await page.locator('[data-signout]').click();
  142 |     await expect(page).toHaveURL(/\/$/);
  143 |     await expect(page.locator('.header-account')).toHaveCount(0);
  144 |   });
  145 | });
  146 | 
  147 | test.describe('Misc', () => {
  148 |   test('unknown route shows the 404 state', async ({ page }) => {
  149 |     await page.goto('/does-not-exist');
  150 |     await expect(page.locator('#app')).toContainText('Page not found');
  151 |   });
  152 | 
  153 |   test('footer links render and nav to destinations', async ({ page }) => {
  154 |     await page.goto('/');
  155 |     await expect(page.locator('.site-footer')).toBeVisible();
  156 |     await page.locator('.main-nav a', { hasText: 'Districts' }).first().click();
  157 |     await expect(page).toHaveURL(/\/districts$/);
  158 |   });
  159 | });
```