import { test, expect } from '@playwright/test';

test('Login gagal dengan akun tidak terdaftar', async ({ page }) => {

  await test.step('Buka halaman login', async () => {
    await page.goto('https://staging.client.collectcermat.com/login');
  });

  await test.step('Masukkan email tidak terdaftar', async () => {
    await page.getByPlaceholder('Enter your email').fill('salah@email.com');
  });

  await test.step('Masukkan password', async () => {
    await page.getByRole('textbox', { name: 'Enter your password' }).fill('salah');
  });

  await test.step('Klik tombol Login', async () => {
    await page.getByRole('button', { name: 'Login' }).click();
  });

  await test.step('Verifikasi pesan error "Account is not registered."', async () => {
    await expect(page.getByText('Account is not registered.')).toBeVisible();
  });

});
