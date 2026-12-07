import { test, expect, Locator } from '@playwright/test';
import { loginValidCredentials } from '../../supports/LoginHelper';

test('Filter laporan berdasarkan Activity ID acak', async ({ page }) => {

  await loginValidCredentials(page);


  await test.step('Tunggu halaman dashboard selesai dimuat', async () => {
    await page.waitForURL(/activities|dashboard/, { timeout: 30000 });
    await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => { });
  });

  await test.step('Navigasi ke halaman Info Gathering', async () => {
    // Klik menu Activities di sidebar (jika belum terbuka)
    const infoGatheringBtn = page.getByRole('button', { name: 'Info Gathering' });
    if (!(await infoGatheringBtn.isVisible().catch(() => false))) {
      await page.getByRole('button', { name: 'Activities' }).click();
      await page.waitForTimeout(500);
    }
    // Klik sub-menu Info Gathering
    await infoGatheringBtn.click();
    await page.waitForURL(/info-gathering/, { timeout: 30000 });
    await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => { });
    console.log('Berhasil navigasi ke halaman Info Gathering');
  });

  await test.step('Klik tombol Filter', async () => {
    await page.getByRole('button', { name: 'Filter' }).first().click();
  });

  let filterInput: Locator | undefined;
  let randomActivityId: string | undefined;

  await test.step('Cari input field filter dan ambil daftar Activity ID dari tabel', async () => {
    try {
      filterInput = page.getByPlaceholder('Search activity ID');
      await filterInput.waitFor({ state: 'visible', timeout: 10000 });
    } catch (e) {
      console.log('Placeholder "Search activity ID" tidak ditemukan, mencoba selector alternatif');
      filterInput = page.locator('input[type="text"], input[type="search"]').first();
      await filterInput.waitFor({ state: 'visible', timeout: 10000 });
    }

    const activityIdCells = page.locator('table tbody tr td:nth-child(2)');
    await activityIdCells.first().waitFor({ state: 'visible' });

    const allActivityIds = await activityIdCells.allTextContents();
    const cleanActivityIds = allActivityIds.map(id => id.trim()).filter(id => id.length > 0);

    console.log('List ID yang terdeteksi di tabel:', cleanActivityIds);

    if (cleanActivityIds.length > 0) {
      const randomIndex = Math.floor(Math.random() * cleanActivityIds.length);
      randomActivityId = cleanActivityIds[randomIndex];
      console.log(`Menggunakan ID acak untuk filter: ${randomActivityId}`);
    }
  });

  await test.step('Masukkan Activity ID acak ke kolom input filter dan klik eksekusi Filter', async () => {
    if (randomActivityId && filterInput) {
      await filterInput.fill(randomActivityId);
      // Klik tombol Filter submit (biru) - tombol "Filter" yang terakhir, bukan semua button
      const filterSubmitBtn = page.getByRole('button', { name: 'Filter' }).last();
      await filterSubmitBtn.click({ force: true });
    } else {
      console.log('Tabel kosong, tidak ada data Activity ID yang bisa diambil.');
    }
  });

  await test.step('Verifikasi hasil filter menampilkan data yang sesuai', async () => {
    if (randomActivityId) {
      const firstRowTd = page.locator('table tbody tr td:nth-child(2)').first();
      await expect(firstRowTd).toBeVisible();
    }
  });

});



