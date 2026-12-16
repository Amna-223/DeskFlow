import { expect, test } from '@playwright/test';
import { createTicket, loginOk } from './helpers';

// Journey: log in -> create a ticket -> see it in the list
test('customer logs in, creates a ticket and sees it in the list', async ({ page }) => {
  const title = `E2E journey ${Date.now()}`;
  await loginOk(page, 'customer1@acme.test');
  await expect(page.getByTestId('user-badge')).toContainText('Customer');

  await createTicket(page, title);

  await expect(page.getByRole('link', { name: title })).toBeVisible();
  await expect(page.getByTestId('ticket-count')).toContainText('ticket');
});
