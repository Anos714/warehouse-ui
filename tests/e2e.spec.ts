import { expect, test, type Page } from '@playwright/test';

const ADMIN_USER = process.env.EVAL_ADMIN_USERNAME || 'demo_admin';
const ADMIN_PASS = process.env.EVAL_ADMIN_PASSWORD || '';
const AUDITOR_USER = process.env.EVAL_AUDITOR_USERNAME || 'demo_auditor';
const AUDITOR_PASS = process.env.EVAL_AUDITOR_PASSWORD || '';
const TECH_USER = process.env.EVAL_TECHNICIAN_USERNAME || 'demo_technician';
const TECH_PASS = process.env.EVAL_TECHNICIAN_PASSWORD || '';

async function loginAs(page: Page, username: string, password: string) {
  expect(password, `Missing password env var for ${username}`).toBeTruthy();
  await page.goto('/login');
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Warehouse Floor Map' })).toBeVisible();
}

test.describe('Warehouse Management System E2E', () => {
  test('Technician can load, inspect, and unload a pallet and A1 is transfer point', async ({ page }) => {
    await loginAs(page, TECH_USER, TECH_PASS);

    // A1 is clearly marked as transfer point
    const a1Cell = page.getByTestId('location-cell-A1');
    await expect(a1Cell).toHaveAttribute('data-status', 'TRANSFER_POINT');
    await expect(a1Cell).toContainText('Transfer');

    // Find a free storage slot (e.g. C3)
    const freeCell = page.locator('[data-status="FREE"]').first();
    const cellTestId = await freeCell.getAttribute('data-testid');
    expect(cellTestId).toBeTruthy();
    const targetCode = cellTestId!.replace('location-cell-', '');

    // Open Load modal via clicking the free cell -> Load button
    await freeCell.click();
    await page.getByRole('button', { name: `Load Pallet to ${targetCode}` }).click();

    const uniquePallet = `PLT-E2E-${Date.now()}`;
    await page.getByLabel('Pallet Number').fill(uniquePallet);
    await page.getByLabel('Barcode').fill('BC-E2E-101');
    await page.getByLabel('Item / Product Name').fill('E2E Test Motors');
    await page.getByLabel('Quantity').fill('15');
    await page.getByRole('button', { name: 'Confirm Load' }).click();

    // Verify cell is now OCCUPIED and inspector shows details
    const updatedCell = page.getByTestId(`location-cell-${targetCode}`);
    await expect(updatedCell).toHaveAttribute('data-status', 'OCCUPIED');
    await expect(updatedCell).toContainText(uniquePallet);
    await expect(page.getByLabel('Location details')).toContainText('E2E Test Motors');

    // Unload the pallet
    await page.getByRole('button', { name: `Unload ${targetCode}` }).click();
    await expect(updatedCell).toHaveAttribute('data-status', 'FREE');
    await expect(updatedCell).toContainText('Free');
  });

  test('Technician sees validation error on duplicate pallet number', async ({ page }) => {
    await loginAs(page, TECH_USER, TECH_PASS);

    // Use an already-occupied pallet number from the grid
    const occupiedCell = page.locator('[data-status="OCCUPIED"]').first();
    await occupiedCell.click();
    const existingPalletText = await occupiedCell.locator('.truncate').textContent();
    const existingPallet = existingPalletText?.trim() || 'PLT-1001';

    await page.getByRole('button', { name: 'Load Pallet' }).click();
    await page.getByLabel('Pallet Number').fill(existingPallet);
    await page.getByLabel('Barcode').fill('BC-DUP');
    await page.getByLabel('Item / Product Name').fill('Duplicate Test');
    await page.getByLabel('Quantity').fill('5');
    await page.getByRole('button', { name: 'Confirm Load' }).click();

    await expect(page.getByRole('alert')).toContainText('already in warehouse stock');
    await page.getByRole('button', { name: 'Cancel' }).click();
  });

  test('Auditor has read-only access and can view 7-day dashboard', async ({ page }) => {
    await loginAs(page, AUDITOR_USER, AUDITOR_PASS);

    // Stock operation controls must not be shown
    await expect(page.getByRole('button', { name: 'Load Pallet' })).toHaveCount(0);

    // Navigate to Auditor Dashboard
    await page.getByRole('link', { name: 'Auditor Dashboard' }).click();
    await expect(page.getByRole('heading', { name: 'Auditor Dashboard' })).toBeVisible();
    await expect(page.getByTestId('auditor-occupied-count')).toBeVisible();
    await expect(page.getByTestId('auditor-free-count')).toBeVisible();
    await expect(page.getByTestId('auditor-history-chart')).toBeVisible();

    // Direct navigation to /admin/users redirects back to /
    await page.goto('/admin/users');
    await expect(page.getByRole('heading', { name: 'Warehouse Floor Map' })).toBeVisible();
  });

  test('Admin can view shuttle status and manage users', async ({ page }) => {
    await loginAs(page, ADMIN_USER, ADMIN_PASS);

    // Shuttle status
    await page.getByRole('link', { name: 'Shuttle Status' }).click();
    await expect(page.getByTestId('shuttle-identifier')).toContainText('SHUTTLE-01');
    await expect(page.getByTestId('shuttle-status')).toBeVisible();
    await expect(page.getByTestId('shuttle-battery')).toContainText('%');

    // User Admin: create and remove a temporary user
    await page.getByRole('link', { name: 'User Admin' }).click();
    await expect(page.getByRole('heading', { name: 'User Administration' })).toBeVisible();

    const tempUser = `e2e_user_${Date.now()}`;
    await page.getByRole('button', { name: 'Create User' }).click();
    await page.getByLabel('Username').fill(tempUser);
    await page.getByLabel('Password (min 6 chars)').fill('TempPass123!');
    await page.getByRole('button', { name: 'Create User', exact: true }).last().click();

    await expect(page.getByRole('rowheader', { name: tempUser })).toBeVisible();

    const row = page.locator('tr', { hasText: tempUser });
    await row.getByRole('button', { name: 'Remove' }).click();
    await expect(page.getByRole('rowheader', { name: tempUser })).toHaveCount(0);
  });

  test('Changes in one session appear in another session within 5 seconds', async ({ browser }) => {
    const techContext = await browser.newContext();
    const auditorContext = await browser.newContext();
    const techPage = await techContext.newPage();
    const auditorPage = await auditorContext.newPage();

    try {
      await loginAs(techPage, TECH_USER, TECH_PASS);
      await loginAs(auditorPage, AUDITOR_USER, AUDITOR_PASS);

      const freeCell = techPage.locator('[data-status="FREE"]').first();
      const cellTestId = await freeCell.getAttribute('data-testid');
      const targetCode = cellTestId!.replace('location-cell-', '');

      await freeCell.click();
      await techPage.getByRole('button', { name: `Load Pallet to ${targetCode}` }).click();
      const syncPallet = `PLT-SYNC-${Date.now()}`;
      await techPage.getByLabel('Pallet Number').fill(syncPallet);
      await techPage.getByLabel('Barcode').fill('BC-SYNC');
      await techPage.getByLabel('Item / Product Name').fill('Sync Item');
      await techPage.getByLabel('Quantity').fill('10');
      await techPage.getByRole('button', { name: 'Confirm Load' }).click();

      // Auditor session should reflect the change within 5 seconds via polling
      const auditorCell = auditorPage.getByTestId(`location-cell-${targetCode}`);
      await expect(auditorCell).toHaveAttribute('data-status', 'OCCUPIED', { timeout: 5000 });
      await expect(auditorCell).toContainText(syncPallet);

      // Clean up
      await techPage.getByRole('button', { name: `Unload ${targetCode}` }).click();
      await expect(auditorCell).toHaveAttribute('data-status', 'FREE', { timeout: 5000 });
    } finally {
      await techContext.close();
      await auditorContext.close();
    }
  });
});
