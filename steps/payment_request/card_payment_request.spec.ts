import { test, expect } from '@playwright/test';
import { loginValidCredentials } from '../../supports/LoginHelper';

test('Verify Card Payment Request', async ({ page }) => {
    await loginValidCredentials(page);

    await test.step('Tunggu halaman dashboard selesai dimuat', async () => {
        await page.waitForURL(/activities|dashboard/, { timeout: 30000 });
        await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => { });
    });

    await test.step('Navigasi ke halaman Payment Request', async () => {
        // 1. Klik menu utama Payment di sidebar
        const paymentMenu = page.getByRole('button', { name: 'Payment', exact: true })
            .or(page.locator('aside').getByText('Payment', { exact: true }));
        await paymentMenu.click();

        // 2. Cek apakah sub-menu "Payment Request" muncul (jika Payment adalah menu accordion)
        const paymentRequestSubMenu = page.getByRole('link', { name: /Payment Request/i })
            .or(page.getByRole('button', { name: /Payment Request/i }))
            .or(page.locator('aside').getByText(/Payment Request/i));

        if (await paymentRequestSubMenu.isVisible({ timeout: 2000 }).catch(() => false)) {
            await paymentRequestSubMenu.click();
        }

        // 3. Pastikan URL sudah berpindah ke halaman payment-request
        await page.waitForURL(/request/, { timeout: 30000 });
        await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => { });
    });

    await test.step('Verifikasi Card Payment Request tampil', async () => {
        // Sesuaikan teks/judul card yang ada di halaman Payment Request
        const pageHeading = page.getByText(/Payment Request/i).first();
        await expect(pageHeading).toBeVisible({ timeout: 10000 });
    });

    await test.step('Verifikasi card yang muncul adalah tanggal H+1 sampai H+10', async () => {
        // Daftar singkatan bulan bahasa Inggris agar sesuai dengan format tanggal pada card (contoh: "03 Dec 2026")
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const today = new Date();

        // Bentuk array tanggal yang diharapkan secara dinamis dari H+1 (besok) hingga H+10 (10 hari ke depan)
        const expectedDates: string[] = [];
        for (let i = 1; i <= 10; i++) {
            const targetDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
            const day = String(targetDate.getDate()).padStart(2, '0'); // Pastikan tanggal 2 digit (misal "03")
            const month = months[targetDate.getMonth()];
            const year = targetDate.getFullYear();
            expectedDates.push(`${day} ${month} ${year}`);
        }

        // Ambil semua elemen <p> yang teksnya berformat tanggal card ("DD MMM YYYY")
        const cardDateLocators = page.locator('p').filter({ hasText: /^\d{2} [A-Za-z]{3} \d{4}$/ });
        await expect(cardDateLocators.first()).toBeVisible({ timeout: 10000 });

        // Cetak daftar tanggal harapan vs tanggal aktual di log untuk memudahkan pengecekan
        const actualDates = (await cardDateLocators.allTextContents()).map(text => text.trim());
        console.log('Tanggal yang diharapkan (H+1 s/d H+10):', expectedDates);
        console.log('Tanggal card yang tampil di halaman:', actualDates);

        // Pastikan jumlah card tepat 10 dan urutan tanggalnya sesuai dengan rentang H+1 s/d H+10
        await expect(cardDateLocators).toHaveCount(10);
        await expect(cardDateLocators).toHaveText(expectedDates);

    });

    await test.step('Verifikasi label Tomorrow tampil pada card H+1', async () => {
        // Card H+1 adalah card pertama (urutan ke-1) dari daftar tanggal H+1 s/d H+10
        const hPlusOneCard = page.locator('p').filter({ hasText: /^\d{2} [A-Za-z]{3} \d{4}$/ }).first().locator('..');
        const tomorrowBadge = hPlusOneCard.getByText('Tomorrow', { exact: true });

        await expect(tomorrowBadge).toBeVisible({ timeout: 10000 });
        // Pastikan label "Tomorrow" hanya muncul 1 kali di halaman (hanya pada card H+1)
        await expect(page.getByText('Tomorrow', { exact: true })).toHaveCount(1);
    });
});