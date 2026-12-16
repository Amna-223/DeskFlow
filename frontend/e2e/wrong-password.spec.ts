import { expect, test } from '@playwright/test';
import { login } from './helpers';

test('a wrong password shows an inline error and stays on the login page', async ({ page }) => {
  await login(page, 'customer1@acme.test', 'this-is-not-the-password');
  await expect(page.getByTestId('form-error')).toContainText('Invalid email or password');
  await expect(page).toHaveURL(/\/login/);
});

test('protected pages redirect to the login page when there is no session', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login\?from=%2Fdashboard/);
});
