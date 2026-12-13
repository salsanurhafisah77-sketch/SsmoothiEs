const KEY_TERAKHIR = 'ssmoothies_pesanan_terakhir';
const KEY_RIWAYAT = 'ssmoothies_riwayat';

const elKosong = document.getElementById('nota-kosong');
const elIsi = document.getElementById('nota-isi');

// Data dari pelanggan WAJIB di-escape sebelum masuk innerHTML
function esc(v) {
    return String(v ?? '').replace(/[&<>"']/g, c => (
        { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
}

function rp(n) {
    return 'Rp' + Number(n || 0).toLocaleString('id-ID');
}

function baca(key, bawaan) {
    try {
        const v = JSON.parse(localStorage.getItem(key));
        return v === null || v === undefined ? bawaan : v;
    } catch (e) {
        return bawaan;
    }
}

// Ambil pesanan terakhir; status terbaru diambil dari riwayat
// (admin mengubah status di riwayat)
function ambilPesanan() {
    const terakhir = baca(KEY_TERAKHIR, null);
    if (!terakhir) return null;

    const riwayat = baca(KEY_RIWAYAT, []);
    const terkini = Array.isArray(riwayat)
        ? riwayat.find(p => p.id === terakhir.id)
        : null;

    return terkini || terakhir;
}

// teks & warna per status
function infoStatus(status) {
    switch (status) {
        case 'Menunggu Verifikasi':
            return { kelas: 'menunggu', langkah: 1, teks: 'Bukti pembayaran sedang diperiksa admin.' };
        case 'Menunggu Persetujuan':
            return { kelas: 'menunggu', langkah: 1, teks: 'Pesanan COD menunggu persetujuan admin.' };
        case 'Diproses':
            return { kelas: 'proses', langkah: 2, teks: 'Pesananmu sedang disiapkan.' };
        case 'Selesai':
            return { kelas: 'selesai', langkah: 3, teks: 'Pesanan selesai. Terima kasih!' };
        case 'Ditolak':
            return { kelas: 'ditolak', langkah: 0, teks: 'Pesanan ditolak atau dibatalkan. Silakan hubungi kasir.' };
        default:
            return { kelas: 'menunggu', langkah: 1, teks: 'Menunggu konfirmasi.' };
    }
}

function render(p) {
    const st = infoStatus(p.status);

    const daftar = p.items || p.produk || p.cart || [];
    const items = Array.isArray(daftar) ? daftar : [];

    const baris = items.map(i => {
        const qty = Number(i.quantity || i.qty || i.jumlah || 1);
        const harga = Number(i.harga || i.price || 0);
        return `
            <tr>
                <td>${esc(i.nama_produk || i.nama || i.name || '-')} &times; ${esc(qty)}</td>
                <td class="r">${esc(rp(harga * qty))}</td>
            </tr>`;
    }).join('');

    const langkah = ['Dipesan', 'Verifikasi', 'Diproses', 'Selesai']
        .map((nama, idx) => {
            // "Dipesan" selalu selesai; pesanan ditolak tidak menandai langkah lain
            const selesai = idx === 0 || (st.langkah > 0 && idx <= st.langkah);
            return `<li class="${selesai ? 'done' : ''}">${nama}</li>`;
        }).join('');

    const nomor = String(p.id || '').toUpperCase();

    elIsi.innerHTML = `
        <div class="nota-head">
            <h1>Nota Pesanan</h1>
            <p>SsmoothiEs &middot; #${esc(nomor)}</p>
            <p>${esc(p.tanggal || '')}</p>
        </div>

        <div class="nota-status ${st.kelas}">
            <strong>${esc(p.status || 'Menunggu')}</strong>
            <span>${esc(st.teks)}</span>
        </div>

        ${st.kelas === 'ditolak' ? '' : `<ol class="nota-steps">${langkah}</ol>`}

        <dl class="nota-info">
            <dt>Nama</dt><dd>${esc(p.nama || '-')}</dd>
            <dt>Nomor Meja</dt><dd>${esc(p.meja || '-')}</dd>
            <dt>No. HP</dt><dd>${esc(p.nohp || p.telepon || '-')}</dd>
            <dt>Pembayaran</dt><dd>${esc(p.metode_pembayaran || '-')} &middot; ${esc(p.status_pembayaran || '-')}</dd>
            <dt>Catatan</dt><dd>${esc(p.catatan || '-')}</dd>
        </dl>

        <table class="nota-items">
            <thead><tr><th>Produk</th><th class="r">Subtotal</th></tr></thead>
            <tbody>${baris}</tbody>
        </table>

        <div class="nota-total">
            <span>Total</span>
            <span>${esc(rp(p.total))}</span>
        </div>

        <div class="nota-aksi">
            <button type="button" class="nota-btn" data-aksi="cetak">Cetak</button>
            <a class="nota-btn primary" href="index.html">Kembali ke Beranda</a>
        </div>
    `;
}

let tandaTerakhir = '';

function perbarui() {
    const p = ambilPesanan();

    if (!p) {
        elKosong.hidden = false;
        elIsi.hidden = true;
        return;
    }

    // render ulang hanya kalau datanya berubah
    const tanda = JSON.stringify([p.id, p.status, p.status_pembayaran]);
    elKosong.hidden = true;
    elIsi.hidden = false;
    if (tanda === tandaTerakhir) return;
    tandaTerakhir = tanda;

    render(p);
}

elIsi.addEventListener('click', e => {
    if (e.target.closest('[data-aksi="cetak"]')) window.print();
});

// Status ikut berubah saat admin memproses (tab lain) dan dicek berkala
window.addEventListener('storage', perbarui);
setInterval(perbarui, 3000);
perbarui();
