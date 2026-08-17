import { expect } from '@playwright/test';

/**
 * Attaches listeners that capture uncaught page exceptions and console.error
 * calls. Returns a function that asserts none were recorded. Skips benign
 * network resource failures (fonts, CDN tiles, image 404s) so the check only
 * flags genuine application errors.
 */
export function watchErrors(page, label) {
  const errors = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const text = msg.text();
    if (/Failed to load resource|net::ERR|favicon/i.test(text)) return;
    errors.push(`console.error: ${text}`);
  });
  return () => {
    expect(errors, `Unhandled errors on ${label}`).toEqual([]);
  };
}

/** Seed the demo-mode auth identity for a page (before app boot). */
export function demoIdentity(page, { email = 'traveller@demo.dev', name = 'QA Tester', role = 'user' } = {}) {
  page.addInitScript(
    ({ email, name, role }) => {
      localStorage.setItem('bdw:demo-email', email);
      localStorage.setItem('bdw:demo-name', name);
      localStorage.setItem('bdw:demo-role', role);
    },
    { email, name, role }
  );
}

/** Fully signed-in demo admin identity. */
export function demoAdmin(page, email = 'admin@demo.dev') {
  demoIdentity(page, { email, name: 'Admin QA', role: 'admin' });
}