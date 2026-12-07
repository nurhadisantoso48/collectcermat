import { test, expect, Locator } from '@playwright/test';
import { loginValidCredentials } from '../../supports/LoginHelper';

test('Filter laporan berdasarkan Employer acak', async ({ page }) => {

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

    let selectedEmployer: string | undefined;

    await test.step('Ambil Employer Name dari tabel secara acak', async () => {
        // Kolom ke-4 adalah Employer Name (No -> Activity ID -> Loan Number -> Employer Name)
        const employerCells = page.locator('table tbody tr td:nth-child(4)');
        await employerCells.first().waitFor({ state: 'visible', timeout: 15000 });

        // Ambil semua teks baris dan filter nama unik
        const allNames = await employerCells.allInnerTexts();
        const uniqueEmployers = Array.from(
            new Set(allNames.map(name => name.trim()).filter(name => name.length > 0))
        );

        console.log('Daftar Employer unik di tabel:', uniqueEmployers);

        if (uniqueEmployers.length === 0) {
            throw new Error('Tidak ada data Employer yang ditemukan di tabel.');
        }

        // Ambil 1 nama secara acak
        const randomIndex = Math.floor(Math.random() * uniqueEmployers.length);
        selectedEmployer = uniqueEmployers[randomIndex];

        console.log(`Employer yang akan dipilih: ${selectedEmployer}`);
    });

    await test.step('Buka baris filter dan buka dropdown Employer', async () => {
        // Klik tombol Filter utama untuk memunculkan baris filter
        await page.getByRole('button', { name: 'Filter' }).first().click();

        // Buka dropdown "Select employer name"
        const employerDropdownBtn = page.getByRole('button', { name: /Select employer name/i }).first();
        await employerDropdownBtn.waitFor({ state: 'visible', timeout: 5000 });
        await employerDropdownBtn.click();
    });

    await test.step('Cari dan centang Employer sesuai data yang dipilih', async () => {
        if (!selectedEmployer) return;

        // Cari input Search di dalam dropdown popover
        const searchInput = page.locator('input[placeholder="Search"]');
        await searchInput.waitFor({ state: 'visible', timeout: 5000 });
        await searchInput.fill(selectedEmployer);
        await page.waitForTimeout(500); // Beri jeda debounce hasil pencarian

        // Centang checkbox hasil pencarian
        const targetCheckbox = page.locator('input[type="checkbox"]').first();
        await targetCheckbox.waitFor({ state: 'visible', timeout: 5000 });
        await targetCheckbox.check();
        await page.waitForTimeout(500);

        // Tutup dropdown: klik kembali tombol dropdown yang sedang terbuka (aria-expanded="true")
        const expandedBtn = page.locator('button[aria-expanded="true"]').first();
        if (await expandedBtn.isVisible()) {
            await expandedBtn.click();
        } else {
            // Klik area luar dropdown jika tombol expanded tidak ditemukan
            await page.getByText('Employer Name', { exact: true }).first().click();
        }

        // Tunggu dropdown listbox tertutup sempurna
        await page.locator('[role="listbox"]').waitFor({ state: 'hidden', timeout: 5000 }).catch(() => { });
        await page.waitForTimeout(500);
    });

    await test.step('Terapkan filter dan verifikasi hasil tabel sesuai Employer yang dipilih', async () => {
        // Pastikan popover/listbox benar-benar tertutup sebelum menekan tombol filter
        const listbox = page.locator('[role="listbox"]');
        if (await listbox.isVisible()) {
            await page.getByText('Employer Name', { exact: true }).first().click();
            await page.waitForTimeout(500);
        }

        // Klik tombol Filter submit (biru) - tombol "Filter" yang terakhir, bukan semua button
        const filterSubmitBtn = page.getByRole('button', { name: 'Filter' }).last();
        await filterSubmitBtn.click({ force: true });

        // Verifikasi hasil tabel pada kolom ke-4 memuat nama Employer yang dipilih
        const firstRowEmployer = page.locator('table tbody tr td:nth-child(4)').first();
        await expect(firstRowEmployer).toBeVisible({ timeout: 15000 });
        await expect(firstRowEmployer).toContainText(selectedEmployer!);

        console.log(`Verifikasi berhasil: Tabel menampilkan data untuk Employer "${selectedEmployer}"`);
    });

});
