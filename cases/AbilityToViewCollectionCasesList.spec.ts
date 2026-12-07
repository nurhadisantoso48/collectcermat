import { test, expect } from '@playwright/test';

test('FINCC-TC-71 - Ability to view Collection Cases List', async ({ page }) => {

  await test.step('Buka halaman login', async () => {
    await page.goto('https://staging.client.collectcermat.com/login');
  });

  await test.step('Masukkan email valid', async () => {
    await page.getByPlaceholder('Enter your email').fill('test+ops1@gajicermat.com');
  });

  await test.step('Masukkan password valid', async () => {
    await page.getByRole('textbox', { name: 'Enter your password' }).fill('gajicermat');
  });

  await test.step('Klik tombol Login', async () => {
    await page.getByRole('button', { name: 'Login' }).click();
  });

  await test.step('Navigasi dan tunggu halaman Cases dimuat', async () => {
    await page.waitForURL(/cases|activities|dashboard/, { timeout: 30000 });
    await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
  });

  await test.step('Verifikasi daftar Collection Cases berhasil ditampilkan', async () => {
    await expect(page.locator('table, main').first()).toBeVisible();
  });

});
