const totalElement = document.getElementById('total-pembayaran');
const qrisArea = document.getElementById('qris-area');
const codArea = document.getElementById('cod-area');
const btnKonfirmasi = document.getElementById('btn-konfirmasi');
const buktiInput = document.getElementById('bukti-pembayaran');
const buktiPreview = document.getElementById('bukti-preview');
const errorEl = document.getElementById('payment-error');

const TIPE_BOLEH = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;

// Tampilan QRIS dijalankan PERTAMA, tidak bergantung pada data pesanan
document.querySelectorAll('input[name="metode"]').forEach(input => {
    input.addEventListener('change', tampilkanArea);
});
tampilkanArea();
buktiInput.addEventListener('change', previewBukti);

let pesanan = null;
try {
    pesanan = JSON.parse(localStorage.getItem('ssmoothies_pesanan'));
} catch (e) {
    pesanan = null;
}

// Gambar QRIS: coba beberapa kemungkinan nama file sampai ada yang ketemu
const QRIS_KANDIDAT = [
    'asset/qris.png', 'asset/QRIS.png', 'asset/Qris.png',
    'asset/qris.jpg', 'asset/qris.jpeg', 'asset/qris.webp'
];
const qrisImg = document.getElementById('qris-img');
const qrisMissing = document.getElementById('qris-missing');
let qrisIdx = 0;

qrisImg.onerror = () => {
    qrisIdx++;
    if (qrisIdx < QRIS_KANDIDAT.length) {
        qrisImg.src = QRIS_KANDIDAT[qrisIdx];
    } else {
        qrisImg.style.display = 'none';
        qrisMissing.style.display = 'block';
    }
};
qrisImg.src = QRIS_KANDIDAT[0];

if (!pesanan) {
    totalElement.textContent = 'Rp0';
    btnKonfirmasi.disabled = true;
    tampilkanError('Data pesanan tidak ditemukan. Buat pesanan dari halaman keranjang dulu, lalu lanjut ke pembayaran.');
} else {
    totalElement.textContent = formatRupiah(pesanan.total);
    btnKonfirmasi.addEventListener('click', konfirmasi);

    // Metode yang dipilih di keranjang ikut terpilih di sini
    const awal = String(pesanan.metode_awal || '').toUpperCase();
    const pilih = awal.includes('QRIS') ? 'QRIS'
        : (awal.includes('COD') || awal.includes('CASH') || awal.includes('TUNAI')) ? 'COD'
        : null;
    if (pilih) {
        const radio = document.querySelector(`input[name="metode"][value="${pilih}"]`);
        if (radio) { radio.checked = true; tampilkanArea(); }
    }
}

function formatRupiah(angka) {
    return 'Rp' + Number(angka).toLocaleString('id-ID');
}

function metodeTerpilih() {
    const el = document.querySelector('input[name="metode"]:checked');
    return el ? el.value : null;
}

function tampilkanArea() {
    const metode = metodeTerpilih();
    qrisArea.style.display = metode === 'QRIS' ? 'block' : 'none';
    codArea.style.display = metode === 'COD' ? 'block' : 'none';
    tampilkanError('');
}

function tampilkanError(pesan) {
    errorEl.textContent = pesan;
    errorEl.style.display = pesan ? 'block' : 'none';
}

function previewBukti() {
    const file = buktiInput.files[0];
    if (!file || !TIPE_BOLEH.includes(file.type)) {
        buktiPreview.style.display = 'none';
        return;
    }
    buktiPreview.src = URL.createObjectURL(file);
    buktiPreview.style.display = 'block';
}

// Perkecil gambar agar muat di localStorage (batas ~5 MB untuk seluruh data)
function kompresGambar(file, maxLebar = 800, kualitas = 0.7) {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            const skala = Math.min(1, maxLebar / img.width);
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(img.width * skala);
            canvas.height = Math.round(img.height * skala);
            canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
            URL.revokeObjectURL(url);
            resolve(canvas.toDataURL('image/jpeg', kualitas));
        };
        img.onerror = () => reject(new Error('Gambar tidak bisa dibaca'));
        img.src = url;
    });
}

async function konfirmasi() {
    const metode = metodeTerpilih();
    if (!metode) return tampilkanError('Pilih metode pembayaran terlebih dahulu.');

    let bukti = null;

    btnKonfirmasi.disabled = true;
    btnKonfirmasi.textContent = 'Memproses...';
    tampilkanError('');

    try {
        if (metode === 'QRIS') {
            const file = buktiInput.files[0];
            if (!file) throw new Error('Bukti pembayaran wajib diupload untuk QRIS.');
            if (!TIPE_BOLEH.includes(file.type)) throw new Error('Bukti harus berupa gambar JPG, PNG, atau WEBP.');
            if (file.size > MAX_BYTES) throw new Error('Ukuran gambar maksimal 5 MB.');
            bukti = await kompresGambar(file);
        }
        simpanPesanan(metode, bukti);
    } catch (err) {
        tampilkanError(err.message || 'Terjadi kesalahan, coba lagi.');
        btnKonfirmasi.disabled = false;
        btnKonfirmasi.textContent = 'Konfirmasi Pesanan';
    }
}

function simpanPesanan(metode, bukti) {
    // QRIS -> admin verifikasi bukti | COD -> admin harus menyetujui
    const data = {
        ...pesanan,
        id: 'SM' + Date.now(),
        metode_pembayaran: metode,
        status: metode === 'QRIS' ? 'Menunggu Verifikasi' : 'Menunggu Persetujuan',
        status_pembayaran: metode === 'QRIS' ? 'Menunggu Verifikasi' : 'Bayar di Tempat (COD)',
        bukti_pembayaran: bukti,
        tanggal: new Date().toLocaleString('id-ID')
    };

    const riwayat = JSON.parse(localStorage.getItem('ssmoothies_riwayat')) || [];
    riwayat.push(data);

    try {
        localStorage.setItem('ssmoothies_riwayat', JSON.stringify(riwayat));
    } catch (e) {
        throw new Error('Penyimpanan browser penuh. Hapus riwayat lama atau pakai gambar yang lebih kecil.');
    }

    localStorage.setItem('ssmoothies_pesanan_terakhir', JSON.stringify(data));
    localStorage.removeItem('ssmoothies_pesanan');
    localStorage.removeItem('ssmoothies_cart');

    window.location.href = 'nota.html';
}
