import { test, expect, Locator } from '@playwright/test';
import { loginValidCredentials } from '../../supports/LoginHelper';

test('Filter laporan berdasarkan Agent acak', async ({ page }) => {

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

    let selectedAgent: string | undefined;

    await test.step('Ambil Agent dari tabel secara acak', async () => {
        // Kolom ke-6 adalah Agent (No -> Activity ID -> Loan Number -> Employer Name -> Borrower Name -> Agent)
        const agentCells = page.locator('table tbody tr td:nth-child(7)');
        await agentCells.first().waitFor({ state: 'visible', timeout: 15000 });

        // Ambil semua teks baris (menggunakan allTextContents agar mendapatkan teks asli DOM tanpa styling CSS uppercase)
        const allNames = await agentCells.allTextContents();
        const uniqueAgents = Array.from(
            new Set(allNames.map(name => name.trim()).filter(name => name.length > 0))
        );

        console.log('Daftar Agent unik di tabel:', uniqueAgents);

        if (uniqueAgents.length === 0) {
            throw new Error('Tidak ada data Agent yang ditemukan di tabel.');
        }

        // Ambil 1 nama secara acak
        const randomIndex = Math.floor(Math.random() * uniqueAgents.length);
        selectedAgent = uniqueAgents[randomIndex];

        console.log(`Agent yang akan dipilih: ${selectedAgent}`);
    });

    await test.step('Buka baris filter dan buka dropdown Agent', async () => {
        // Klik tombol Filter utama untuk memunculkan baris filter
        await page.getByRole('button', { name: 'Filter' }).first().click();

        // Buka dropdown "Select agent"
        const agentDropdownBtn = page.getByRole('button', { name: /Select agent/i }).first();
        await agentDropdownBtn.waitFor({ state: 'visible', timeout: 5000 });
        await agentDropdownBtn.click();
    });

    await test.step('Cari dan centang Agent sesuai data yang dipilih', async () => {
        if (!selectedAgent) return;

        // Cari input Search di dalam dropdown popover
        const searchInput = page.locator('input[placeholder="Search"]');
        await searchInput.waitFor({ state: 'visible', timeout: 5000 });
        await searchInput.fill(selectedAgent);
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
            await page.getByText('Agent', { exact: true }).first().click();
        }

        // Tunggu dropdown listbox tertutup sempurna
        await page.locator('[role="listbox"]').waitFor({ state: 'hidden', timeout: 5000 }).catch(() => { });
        await page.waitForTimeout(500);
    });

    await test.step('Terapkan filter dan verifikasi hasil tabel sesuai Agent yang dipilih', async () => {
        // Pastikan popover/listbox benar-benar tertutup sebelum menekan tombol filter
        const listbox = page.locator('[role="listbox"]');
        if (await listbox.isVisible()) {
            await page.getByText('Agent', { exact: true }).first().click();
            await page.waitForTimeout(500);
        }

        // Klik tombol Filter submit (biru) - tombol "Filter" yang terakhir, bukan semua button
        const filterSubmitBtn = page.getByRole('button', { name: 'Filter' }).last();
        await filterSubmitBtn.click({ force: true });

        // Verifikasi hasil tabel pada kolom ke-6 memuat nama Agent yang dipilih (case-insensitive)
        const firstRowAgent = page.locator('table tbody tr td:nth-child(7)').first();
        await expect(firstRowAgent).toBeVisible({ timeout: 15000 });
        await expect(firstRowAgent).toContainText(selectedAgent!, { ignoreCase: true });

        console.log(`Verifikasi berhasil: Tabel menampilkan data untuk Agent "${selectedAgent}"`);
    });

});
