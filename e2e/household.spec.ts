import { expect, test, type Page } from '@playwright/test';

const stamp = Date.now();

async function signIn(page: Page, email: string) {
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByRole('button', { name: 'Test sign-in (emulator)' }).click();
}

async function tab(page: Page, name: string) {
  await page.getByRole('navigation').getByRole('button', { name }).click();
}

test('Phase 1: two people share one list and budget, shop, scan and log a receipt', async ({ browser }) => {
  const gabeCtx = await browser.newContext();
  const wifeCtx = await browser.newContext();
  const gabe = await gabeCtx.newPage();
  const wife = await wifeCtx.newPage();

  // R30: Gabe signs in and creates the household.
  await gabe.goto('/');
  await signIn(gabe, `gabe${stamp}@test.dev`);
  await gabe.getByLabel('Household name', { exact: true }).fill('Sigman household');
  await gabe.getByRole('button', { name: 'Create household' }).click();
  await expect(gabe.getByTestId('budget-bar')).toContainText('Set your weekly budget');

  // R1: set the weekly budget.
  await tab(gabe, 'Settings');
  await gabe.getByLabel('Weekly budget', { exact: true }).fill('100');
  await gabe.getByRole('button', { name: 'Save' }).click();

  // R30: invite link.
  await gabe.getByRole('button', { name: 'Invite someone' }).click();
  const invite = await gabe.getByLabel('Invite link', { exact: true }).inputValue();
  expect(invite).toMatch(/\?join=[A-Z2-9]{10}$/);

  await wife.goto(new URL(invite).pathname + new URL(invite).search);
  await signIn(wife, `wife${stamp}@test.dev`);
  await wife.getByRole('button', { name: 'Join household' }).click();
  await expect(wife.getByText('$100.00', { exact: false }).first()).toBeVisible();

  // R4/R5: Gabe adds an item with a price; it shows up on the wife's phone.
  await tab(gabe, 'List');
  await gabe.getByRole('button', { name: '+ Add item' }).click();
  await gabe.getByLabel('Item', { exact: true }).fill('Whole milk');
  await gabe.getByLabel('Quantity', { exact: true }).fill('2');
  await gabe.getByLabel('Unit', { exact: true }).fill('gal');
  await gabe.getByLabel('Price', { exact: true }).fill('3.50');
  await gabe.getByRole('button', { name: 'Add to list' }).click();
  await expect(gabe.getByTestId('list-total')).toHaveText('$7.00');
  await expect(wife.getByText('Whole milk')).toBeVisible({ timeout: 5000 });
  await expect(wife.getByTestId('over-under')).toHaveText('$93.00 under budget');

  // R3: the wife adds an optional item that pushes the list over budget; Gabe sees the flag.
  await wife.getByRole('button', { name: '+ Add item' }).click();
  await wife.getByLabel('Item', { exact: true }).fill('Ribeye steak');
  await wife.getByLabel('Price', { exact: true }).fill('95');
  await wife.getByRole('button', { name: 'Optional' }).click();
  await wife.getByRole('button', { name: 'Add to list' }).click();
  await expect(gabe.getByTestId('over-under')).toHaveText('$2.00 over budget');
  await expect(gabe.getByRole('heading', { name: 'Optional' })).toBeVisible();

  // R22: drop the optional item.
  await gabe.getByText('Ribeye steak').click();
  await gabe.getByRole('button', { name: 'Remove' }).click();
  await expect(wife.getByText('Ribeye steak')).toHaveCount(0);

  // R19/R20: in the store, the shelf price differs from the plan.
  await tab(gabe, 'Shop');
  await gabe.getByLabel('Store', { exact: true }).selectOption("Sam's Club");
  await gabe.getByText('Whole milk').click();
  await gabe.getByLabel('Shelf price', { exact: true }).fill('3.75');
  await gabe.getByRole('button', { name: 'Add to cart' }).click();
  await expect(gabe.getByTestId('cart-total')).toHaveText('$7.50');
  await expect(gabe.getByTestId('left-after-cart')).toHaveText('$92.50');

  // R15/R16: scan a new barcode (typed, as the test browser has no camera), name it once, type the price.
  await gabe.getByRole('button', { name: 'Scan barcode' }).click();
  await gabe.getByLabel('Barcode number', { exact: true }).fill('012345678905');
  await gabe.getByRole('button', { name: 'Go' }).click();
  await gabe.getByLabel('Name', { exact: true }).fill('Eggs 18 ct');
  await gabe.getByLabel('Size', { exact: true }).fill('carton');
  await gabe.getByRole('button', { name: 'Next: price' }).click();
  await gabe.getByLabel('Shelf price', { exact: true }).fill('4.25');
  await gabe.keyboard.press('Enter');
  await expect(gabe.getByTestId('cart-total')).toHaveText('$11.75');

  // R16: the next scan of the same product needs only the price. Time it (target: under 10 s).
  const started = Date.now();
  await gabe.getByRole('button', { name: 'Scan barcode' }).click();
  await gabe.getByLabel('Barcode number', { exact: true }).fill('0012345678905');
  await gabe.getByRole('button', { name: 'Go' }).click();
  await expect(gabe.getByRole('dialog', { name: 'Eggs 18 ct' })).toBeVisible();
  await gabe.getByLabel('Shelf price', { exact: true }).fill('4.00');
  await gabe.keyboard.press('Enter');
  await expect(gabe.getByTestId('cart-total')).toHaveText('$11.50');
  expect(Date.now() - started).toBeLessThan(10_000);

  // The wife sees the running trip live.
  await tab(wife, 'Shop');
  await expect(wife.getByTestId('cart-total')).toHaveText('$11.50');

  // R32: the wife goes offline, adds an item, reconnects; it syncs.
  await wifeCtx.setOffline(true);
  await tab(wife, 'List');
  await expect(wife.getByText('Offline.')).toBeVisible();
  await wife.getByRole('button', { name: '+ Add item' }).click();
  await wife.getByLabel('Item', { exact: true }).fill('Bananas');
  await wife.getByRole('button', { name: 'Add to list' }).click();
  await expect(wife.getByText('Bananas')).toBeVisible();
  await wifeCtx.setOffline(false);
  await expect(gabe.getByText('Bananas')).toBeVisible({ timeout: 15000 });

  // R13: finish the trip and log the receipt.
  await gabe.getByRole('button', { name: 'Finish trip and log receipt' }).click();
  await expect(gabe.getByLabel('Receipt total', { exact: true })).toHaveValue('11.50');
  await gabe.getByLabel('Receipt total', { exact: true }).fill('11.62');
  await gabe.getByRole('button', { name: 'Log receipt', exact: true }).click();
  
  await expect(gabe.getByText('Whole milk')).toHaveCount(0);

  // R2: spent this week counts toward the budget.
  await tab(gabe, 'List');
  await expect(gabe.getByText('Spent $11.62')).toBeVisible();

  // R6: one-tap re-add from history, with the last price paid as an estimate.
  await gabe.getByRole('button', { name: '+ Whole milk' }).click();
  await expect(gabe.getByTestId('item-row').filter({ hasText: 'Whole milk' })).toContainText('estimate');
  await expect(gabe.getByTestId('item-row').filter({ hasText: 'Whole milk' })).toContainText('$7.50');

  // R14: weekly budget vs actual.
  await tab(wife, 'Receipts');
  await expect(wife.getByTestId('weekly-history')).toContainText('$11.62');
  await expect(wife.getByTestId('weekly-history')).toContainText('$88.38 under');
  await expect(wife.getByText(/Sam's Club/)).toBeVisible();

  await gabe.screenshot({ path: 'e2e/screenshots/list.png' });
  await tab(gabe, 'Shop');
  await gabe.screenshot({ path: 'e2e/screenshots/shop.png' });
  await wife.screenshot({ path: 'e2e/screenshots/receipts.png' });
});
