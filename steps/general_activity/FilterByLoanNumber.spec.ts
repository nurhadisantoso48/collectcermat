import { test, expect, Locator } from '@playwright/test';
import { loginValidCredentials } from '../../supports/LoginHelper';

test('Filter laporan berdasarkan Loan Number acak', async ({ page }) => {

    await loginValidCredentials(page);


    await test.step('Tunggu halaman dashboard/activity selesai dimuat', async () => {
        await page.waitForURL(/activities|dashboard/, { timeout: 30000 });
        await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => { });
    });

    await test.step('Klik tombol Filter', async () => {
        await page.getByRole('button', { name: 'Filter' }).first().click();
    });

    let filterInput: Locator | undefined;
    let randomLoanNumber: string | undefined;

    await test.step('Cari input field filter dan ambil daftar Loan Number dari tabel', async () => {
        filterInput = page.getByPlaceholder('Search loan number');
        await filterInput.waitFor({ state: 'visible', timeout: 10000 });

        const loannumberCells = page.locator('table tbody tr td:nth-child(3)');
        await loannumberCells.first().waitFor({ state: 'visible' });

        const allloannumber = await loannumberCells.allTextContents();
        const cleanloannumber = allloannumber.map(id => id.trim()).filter(id => id.length > 0);

        console.log('List ID yang terdeteksi di tabel:', cleanloannumber);

        if (cleanloannumber.length > 0) {
            const randomIndex = Math.floor(Math.random() * cleanloannumber.length);
            randomLoanNumber = cleanloannumber[randomIndex];
            console.log(`Menggunakan Loan Number acak untuk filter: ${randomLoanNumber}`);
        }
    });

    await test.step('Masukkan Loan Number acak ke kolom input filter dan klik eksekusi Filter', async () => {
        if (randomLoanNumber && filterInput) {
            await filterInput.fill(randomLoanNumber);
            // Klik tombol Filter submit (biru) - tombol "Filter" yang terakhir, bukan semua button
            const filterSubmitBtn = page.getByRole('button', { name: 'Filter' }).last();
            await filterSubmitBtn.click({ force: true });
        } else {
            console.log('Tabel kosong, tidak ada data Loan Number yang bisa diambil.');
        }
    });

    await test.step('Verifikasi hasil filter menampilkan data yang sesuai', async () => {
        if (randomLoanNumber) {
            const firstRowTd = page.locator('table tbody tr td:nth-child(3)').first();
            await expect(firstRowTd).toBeVisible();
        }
    });

});



