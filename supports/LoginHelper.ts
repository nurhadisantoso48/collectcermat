import { test, expect, Page } from '@playwright/test';

export async function loginValidCredentials(page: Page) {
    await test.step('Buka halaman login', async () => {
        await page.goto('https://test.client.collectcermat.com/login');
    });

    await test.step('Masukkan email valid', async () => {
        await page.getByPlaceholder('Enter your email').fill('test+ops1@gajicermat.com');
    });

    await test.step('Masukkan password valid', async () => {
        await page.getByRole('textbox', { name: 'Enter your password' }).fill('gajicermat');
    });

    await test.step('Klik tombol Login', async () => {
        await page.getByRole('button', { name: 'Login' }).click();
        await expect(page.locator('.loading-spinner, [role="progressbar"]')).toBeHidden({ timeout: 15000 });
    });

    await test.step('Verifikasi berhasil masuk ke halaman General Activity Report', async () => {
        await expect(page.getByText('General Activity Report', { exact: true })).toBeVisible({ timeout: 15000 });
    });
}