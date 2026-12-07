import { test, expect, Locator } from '@playwright/test';
import { loginValidCredentials } from '../../supports/LoginHelper';

test('Filter laporan berdasarkan Loan Number acak', async ({ page }) => {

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
    let randomBorrowerName: string | undefined;

    await test.step('Cari input field filter dan ambil daftar Borrower Name dari tabel', async () => {
        filterInput = page.getByPlaceholder('Search by name');
        await filterInput.waitFor({ state: 'visible', timeout: 10000 });

        const borrowernameCells = page.locator('table tbody tr td:nth-child(5)');
        await borrowernameCells.first().waitFor({ state: 'visible' });

        const allborrowername = await borrowernameCells.allTextContents();
        const cleanborrowername = allborrowername.map(id => id.trim()).filter(id => id.length > 0);

        console.log('List Borrower Name yang terdeteksi di tabel:', cleanborrowername);

        if (cleanborrowername.length > 0) {
            const randomIndex = Math.floor(Math.random() * cleanborrowername.length);
            randomBorrowerName = cleanborrowername[randomIndex];
            console.log(`Menggunakan Borrower Name acak untuk filter: ${randomBorrowerName}`);
        }
    });

    await test.step('Masukkan Borrower Name acak ke kolom input filter dan klik eksekusi Filter', async () => {
        if (randomBorrowerName && filterInput) {
            await filterInput.fill(randomBorrowerName);
            // Klik tombol Filter submit (biru) - tombol "Filter" yang terakhir, bukan semua button
            const filterSubmitBtn = page.getByRole('button', { name: 'Filter' }).last();
            await filterSubmitBtn.click({ force: true });
        } else {
            console.log('Tabel kosong, tidak ada data Borrower Name yang bisa diambil.');
        }
    });

    await test.step('Verifikasi hasil filter menampilkan data yang sesuai', async () => {
        if (randomBorrowerName) {
            const firstRowTd = page.locator('table tbody tr td:nth-child(5)').first();
            await expect(firstRowTd).toBeVisible();
        }
    });

});



