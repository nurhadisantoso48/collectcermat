import { test, expect } from '@playwright/test';

test('Login gagal dengan password salah', async ({ page }) => {

  await test.step('Buka halaman login', async () => {
    await page.goto('https://staging.client.collectcermat.com/login');
  });

  await test.step('Masukkan email', async () => {
    await page
      .getByPlaceholder('Enter your email')
      .fill('test+ops1@gajicermat.com');
  });

  await test.step('Masukkan password yang salah', async () => {
    await page
      .getByRole('textbox', { name: 'Enter your password' })
      .fill('salah');
  });

  await test.step('Klik tombol Login', async () => {
    await page
      .getByRole('button', { name: 'Login' })
      .click();
  });

  await test.step('Verifikasi pesan error login "Email or password is incorrect."', async () => {
    await expect(
      page.getByText('Email or password is incorrect.')
    ).toBeVisible();
  });

});
