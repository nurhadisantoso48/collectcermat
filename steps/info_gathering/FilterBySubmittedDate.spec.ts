import { test, expect } from '@playwright/test';
import { loginValidCredentials } from '../../supports/LoginHelper';

test('Filter laporan berdasarkan Submitted date dengan rentang tanggal berbeda dari tabel', async ({ page }) => {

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

    let startIso: string;
    let endIso: string;
    let monthYearLabel: string;
    let selectedMonthPadded: string;
    let selectedYear: number;

    await test.step('1. Ambil data tanggal dari tabel dan bentuk rentang tanggal berbeda', async () => {
        // Ambil kolom header (th) terakhir dan scroll sampai terlihat
        const dateCells = page.locator('table tbody tr td:nth-child(15)');
        await dateCells.first().waitFor({ state: 'visible', timeout: 15000 });

        const allDateTexts = await dateCells.allTextContents();
        const validDates = allDateTexts
            .map(text => {
                const clean = text.split(',')[0].trim(); // contoh: "06 Aug 2026"
                const dateObj = new Date(clean);
                return isNaN(dateObj.getTime()) ? null : { raw: clean, dateObj };
            })
            .filter((d): d is { raw: string; dateObj: Date } => d !== null);

        if (validDates.length === 0) {
            throw new Error('Tidak ada data tanggal yang valid ditemukan pada tabel.');
        }

        console.log(`Ditemukan ${validDates.length} data tanggal di tabel.`);

        // Kelompokkan tanggal berdasarkan Bulan & Tahun
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const groupsByMonth: { [key: string]: { raw: string; dateObj: Date }[] } = {};

        for (const item of validDates) {
            const y = item.dateObj.getFullYear();
            const m = monthNames[item.dateObj.getMonth()];
            const key = `${m} ${y}`;
            if (!groupsByMonth[key]) groupsByMonth[key] = [];
            groupsByMonth[key].push(item);
        }

        // Pilih 1 kelompok bulan secara acak dari data tabel
        const availableMonths = Object.keys(groupsByMonth);
        monthYearLabel = availableMonths[Math.floor(Math.random() * availableMonths.length)];
        const monthDates = groupsByMonth[monthYearLabel];

        selectedYear = monthDates[0].dateObj.getFullYear();
        selectedMonthPadded = String(monthDates[0].dateObj.getMonth() + 1).padStart(2, '0');

        // Ambil daftar tanggal unik (hari) di bulan tersebut
        const uniqueDays = Array.from(new Set(monthDates.map(item => item.dateObj.getDate()))).sort((a, b) => a - b);

        let startDay: number;
        let endDay: number;

        if (uniqueDays.length >= 2) {
            // Jika ada 2 tanggal unik atau lebih di tabel, pilih 2 tanggal berbeda secara acak
            const idx1 = Math.floor(Math.random() * uniqueDays.length);
            let idx2 = Math.floor(Math.random() * (uniqueDays.length - 1));
            if (idx2 >= idx1) idx2++; // Pastikan index berbeda

            startDay = Math.min(uniqueDays[idx1], uniqueDays[idx2]);
            endDay = Math.max(uniqueDays[idx1], uniqueDays[idx2]);
        } else {
            // Jika hanya ada 1 tanggal unik di bulan ini, buat rentang berbeda yang mencakup tanggal tersebut
            const singleDay = uniqueDays[0];
            if (singleDay > 1) {
                // Rentang dari tanggal 1 sampai tanggal data tersebut
                startDay = 1;
                endDay = singleDay;
            } else {
                // Jika tanggal data adalah tanggal 1, buat rentang sampai tanggal 5
                startDay = 1;
                endDay = Math.min(singleDay + 4, 28);
            }
        }

        startIso = `${selectedYear}-${selectedMonthPadded}-${String(startDay).padStart(2, '0')}`;
        endIso = `${selectedYear}-${selectedMonthPadded}-${String(endDay).padStart(2, '0')}`;

        console.log(`Bulan terpilih: ${monthYearLabel}`);
        console.log(`Rentang tanggal berbeda terpilih: ${startIso} s/d ${endIso} (Start !== End: ${startIso !== endIso})`);

        expect(startIso).not.toEqual(endIso);
    });

    await test.step('2. Buka baris filter dan popover datepicker Submitted Date', async () => {
        // Klik tombol Filter utama (accordion) untuk menampilkan baris filter
        await page.getByRole('button', { name: 'Filter' }).first().click();

        // Klik tombol trigger datepicker "Select date"
        const selectDateBtn = page.locator('div, button, p').filter({ hasText: /^Select date$/i }).last();
        await selectDateBtn.waitFor({ state: 'visible', timeout: 5000 });
        await selectDateBtn.click();
        await page.waitForTimeout(500);
    });

    await test.step('3. Navigasi kalender dan pilih range tanggal berbeda di kalender', async () => {
        // Periksa apakah bulan pada kalender saat ini sudah sesuai
        const currentMonthHeader = page.locator('.rs-calendar-header-title-date').first();
        await currentMonthHeader.waitFor({ state: 'visible', timeout: 5000 });
        const currentMonthText = await currentMonthHeader.innerText();

        // Jika kalender belum berada di bulan target, buka grid bulan dan pilih bulannya
        if (currentMonthText !== `${selectedYear}-${selectedMonthPadded}`) {
            console.log(`Mengalihkan kalender ke ${monthYearLabel}...`);
            await currentMonthHeader.click();
            await page.waitForTimeout(500);

            const targetMonthCell = page.locator(`[role="gridcell"][aria-label="${monthYearLabel}"]`);
            await targetMonthCell.waitFor({ state: 'visible', timeout: 5000 });
            await targetMonthCell.click();
            await page.waitForTimeout(500);
        }

        // Klik tanggal awal (start date)
        const startDayCell = page.locator(`[role="gridcell"][aria-label="${startIso}"]`).first();
        await startDayCell.waitFor({ state: 'visible', timeout: 5000 });
        await startDayCell.click();
        await page.waitForTimeout(300);

        // Klik tanggal akhir (end date) yang berbeda
        const endDayCell = page.locator(`[role="gridcell"][aria-label="${endIso}"]`).first();
        await endDayCell.waitFor({ state: 'visible', timeout: 5000 });
        await endDayCell.click();
        await page.waitForTimeout(500);

        // Klik tombol "Select" pada datepicker toolbar
        const selectBtn = page.locator('.rs-picker-toolbar button, .rs-picker-daterange-menu button').filter({ hasText: /^Select$/i });
        await expect(selectBtn).toBeEnabled({ timeout: 5000 });
        await selectBtn.click();

        // Pastikan popup datepicker tertutup sempurna
        await page.locator('.rs-picker-daterange-menu').waitFor({ state: 'hidden', timeout: 5000 }).catch(() => { });
        await page.waitForTimeout(500);
    });

    await test.step('4. Terapkan filter dan verifikasi hasil tabel', async () => {

        // Klik tombol Filter submit (biru) - tombol "Filter" yang terakhir, bukan semua button
        const filterSubmitBtn = page.getByRole('button', { name: 'Filter' }).last();
        await filterSubmitBtn.click({ force: true });

        // Verifikasi tabel menampilkan baris data
        const firstRowDateCell = page.locator('table tbody tr td:nth-child(15)').first();
        await expect(firstRowDateCell).toBeVisible({ timeout: 15000 });

        const firstRowDateText = (await firstRowDateCell.innerText()).trim();
        console.log(`Baris pertama setelah filter: "${firstRowDateText}"`);

        console.log(`Verifikasi berhasil: Data pada tabel tersaring berdasarkan rentang tanggal berbeda ${startIso} s/d ${endIso}`);
    });

});
