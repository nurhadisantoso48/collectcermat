import { test, expect } from '@playwright/test';

test('Kirim laporan Email Report', async ({ page }) => {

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

  await test.step('Klik tombol Email Report', async () => {
    await page.getByRole('button', { name: 'Email Report' }).click();
  });

  await test.step('Verifikasi notifikasi berhasil kirim Email Report', async () => {
    const toastMessage = page.getByText('General activity report has been successfully exported.');
    await expect(toastMessage).toBeVisible({ timeout: 15000 });
  });

});

