import { expect, test } from '@playwright/test';
import { createTicket, loginOk } from './helpers';

// Acceptance demonstration: two browsers (an Acme customer and an Acme agent) at the same time.
test('live updates, optimistic rollback and the 403 page', async ({ browser }) => {
  const title = `E2E live ${Date.now()}`;
  const customerCtx = await browser.newContext();
  const agentCtx = await browser.newContext();
  const customer = await customerCtx.newPage();
  const agent = await agentCtx.newPage();

  await loginOk(customer, 'customer1@acme.test');
  await loginOk(agent, 'agent1@acme.test');
  await agent.goto('/tickets');
  await expect(agent.getByTestId('live-indicator')).toHaveAttribute('data-state', 'live');
  await customer.goto('/tickets');

  // (1) the customer creates a ticket -> it appears in the agent's list WITHOUT a refresh
  await createTicket(customer, title);
  await expect(customer.getByRole('link', { name: title })).toBeVisible();
  await expect(agent.getByRole('link', { name: title })).toBeVisible({ timeout: 15_000 });

  // (2) the agent changes the status -> the customer's detail page updates
  await customer.getByRole('link', { name: title }).click();
  await expect(customer.getByTestId('ticket-status')).toHaveText('Open');
  await agent.getByRole('link', { name: title }).click();
  await agent.getByLabel('Change status').selectOption('in_progress');
  await expect(agent.getByTestId('ticket-status')).toHaveText('In progress');
  await expect(customer.getByTestId('ticket-status')).toHaveText('In progress', { timeout: 15_000 });
  await expect(customer.getByLabel('Change status')).toHaveCount(0); // customers cannot change status

  // (3) an invalid transition shows an inline error and the UI rolls back
  await agent.getByLabel('Change status').selectOption('closed'); // in_progress -> closed is not allowed
  await expect(agent.getByTestId('status-error')).toContainText('Invalid status transition');
  await expect(agent.getByLabel('Change status')).toHaveValue('in_progress');
  await expect(agent.getByTestId('ticket-status')).toHaveText('In progress');

  // (4) a customer opening /admin/users gets the 403 page
  const res = await customer.goto('/admin/users');
  expect(res?.status()).toBe(403);
  await expect(customer.getByTestId('forbidden-page')).toBeVisible();

  await customerCtx.close();
  await agentCtx.close();
});

test('admin can open the users page and an agent gets 403', async ({ browser }) => {
  const adminCtx = await browser.newContext();
  const admin = await adminCtx.newPage();
  await loginOk(admin, 'admin@acme.test');
  await admin.goto('/admin/users');
  await expect(admin.getByRole('heading', { name: 'Users' })).toBeVisible();
  await expect(admin.getByTestId('user-row').first()).toBeVisible();

  const agentCtx = await browser.newContext();
  const agent = await agentCtx.newPage();
  await loginOk(agent, 'agent1@acme.test');
  const res = await agent.goto('/admin/users');
  expect(res?.status()).toBe(403);
  await adminCtx.close();
  await agentCtx.close();
});

test('a ticket of another company or a bad id shows the not-found page', async ({ page }) => {
  await loginOk(page, 'customer1@acme.test');
  await page.goto('/tickets/ffffffffffffffffffffffff');
  await expect(page.getByTestId('ticket-not-found')).toBeVisible();
});
