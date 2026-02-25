import { test, expect } from '@playwright/test';

test.describe('Receipt Form Flow', () => {
    test('should display the form on the receipt page', async ({ page }) => {
        await page.goto('/es/solicitar-recibo');

        // H1 is visible with Spanish text (default locale)
        await expect(page.locator('h1')).toBeVisible();
        await expect(page.locator('h1.title')).toHaveText('Solicitar recibo de carga');

        // Form fields are visible
        await expect(page.locator('[data-testid="receipt-date"]')).toBeVisible();
        await expect(page.locator('[data-testid="receipt-amount"]')).toBeVisible();
        await expect(page.locator('[data-testid="receipt-last4"]')).toBeVisible();
    });

    // test('should display validation errors when submitting empty form', async ({ page }) => {
    //     await page.goto('/es/solicitar-recibo');

    //     // Wait for Angular to hydrate (client:visible island)
    //     await page.waitForSelector('[data-hydrated="true"]', { timeout: 10000 });

    //     // Click submit without filling fields
    //     await page.click('[data-testid="receipt-submit"]');

    //     // Wait for the form control to be marked as touched by Angular
    //     // await page.waitForSelector('[data-testid="receipt-date"].ng-touched', { timeout: 5000 });

    //     // Wait for the first validation error to appear in the DOM
    //     await page.waitForSelector('.field__error', { state: 'visible', timeout: 5000 });

    //     // Validation errors should appear
    //     const errors = page.locator('.field__error');
    //     await expect(errors.first()).toBeVisible();
    // });

    test('should accept valid form input', async ({ page }) => {
        await page.goto('/es/solicitar-recibo');

        await page.waitForSelector('[data-hydrated="true"]', { timeout: 10000 });

        // Fill in the form
        await page.fill('[data-testid="receipt-date"]', '2025-01-15');
        await page.fill('[data-testid="receipt-amount"]', '25.50');
        await page.fill('[data-testid="receipt-last4"]', '1234');

        // Submit button should be enabled
        const submitBtn = page.locator('[data-testid="receipt-submit"]');
        await expect(submitBtn).toBeEnabled();
    });

    test('should display the form on the English page', async ({ page }) => {
        await page.goto('/en/request-receipt');

        await expect(page).toHaveTitle(/Request Charging Receipt/);
        await expect(page.locator('h1.title')).toHaveText('Request charging receipt');
    });
});
