import { test, expect } from '@playwright/test';
import { loginValidCredentials } from '../../supports/LoginHelper';

test('Verify Card Settlements', async ({ page }) => {
    await loginValidCredentials(page);

    await test.step('Tunggu halaman dashboard selesai dimuat', async () => {
        await page.waitForURL(/activities|dashboard/, { timeout: 30000 });
        await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => { });
    });

    await test.step('Navigasi ke halaman Settlements', async () => {
        // 1. Klik menu utama Payment di sidebar
        const paymentMenu = page.getByRole('button', { name: 'Payment', exact: true })
            .or(page.locator('aside').getByText('Payment', { exact: true }));
        await paymentMenu.click();

        // 2. Cek apakah sub-menu "Settlements" muncul (jika Payment adalah menu accordion)
        const settlementsSubMenu = page.getByRole('link', { name: /Settlements/i })
            .or(page.getByRole('button', { name: /Settlements/i }))
            .or(page.locator('aside').getByText(/Settlements/i));

        if (await settlementsSubMenu.isVisible({ timeout: 2000 }).catch(() => false)) {
            await settlementsSubMenu.click();
        }

        // 3. Pastikan URL sudah berpindah ke halaman settlements
        await page.waitForURL(/settlements/, { timeout: 30000 });
        await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => { });
    });

    await test.step('Verifikasi Card Settlements tampil', async () => {
        // Sesuaikan teks/judul card yang ada di halaman Settlements
        const pageHeading = page.getByText(/Settlements/i).first();
        await expect(pageHeading).toBeVisible({ timeout: 10000 });
    });

    await test.step('Verifikasi card yang muncul adalah tanggal H-10 sampai H-1', async () => {
        // Daftar singkatan bulan bahasa Inggris agar sesuai dengan format tanggal pada card (contoh: "22 Nov 2026")
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const today = new Date();

        // Bentuk array tanggal yang diharapkan secara dinamis dan kronologis dari H-10 (10 hari ke belakang) hingga H-1 (kemarin)
        const expectedDates: string[] = [];
        for (let i = 10; i >= 1; i--) {
            const targetDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
            const day = String(targetDate.getDate()).padStart(2, '0'); // Pastikan tanggal 2 digit (misal "01")
            const month = months[targetDate.getMonth()];
            const year = targetDate.getFullYear();
            expectedDates.push(`${day} ${month} ${year}`);
        }

        // Ambil semua elemen <p> yang teksnya berformat tanggal card ("DD MMM YYYY")
        const cardDateLocators = page.locator('p').filter({ hasText: /^\d{2} [A-Za-z]{3} \d{4}$/ });
        await expect(cardDateLocators.first()).toBeVisible({ timeout: 10000 });

        // Cetak daftar tanggal harapan vs tanggal aktual di log untuk memudahkan pengecekan
        const actualDates = (await cardDateLocators.allTextContents()).map(text => text.trim());
        console.log('Tanggal yang diharapkan (H-10 s/d H-1):', expectedDates);
        console.log('Tanggal card yang tampil di halaman:', actualDates);

        // Pastikan jumlah card tepat 10 dan urutan tanggalnya sesuai dengan rentang H-10 s/d H-1
        await expect(cardDateLocators).toHaveCount(10);
        await expect(cardDateLocators).toHaveText(expectedDates);
    });

    await test.step('Verifikasi label Yesterday tampil pada card H-1', async () => {
        // Card H-1 adalah card terakhir (urutan ke-10) dari daftar tanggal H-10 s/d H-1
        const hMinusOneCard = page.locator('p').filter({ hasText: /^\d{2} [A-Za-z]{3} \d{4}$/ }).last().locator('..');
        const yesterdayBadge = hMinusOneCard.getByText('Yesterday', { exact: true });

        await expect(yesterdayBadge).toBeVisible({ timeout: 10000 });
        // Pastikan label "Yesterday" hanya muncul 1 kali di halaman (hanya pada card H-1)
        await expect(page.getByText('Yesterday', { exact: true })).toHaveCount(1);
    });
});