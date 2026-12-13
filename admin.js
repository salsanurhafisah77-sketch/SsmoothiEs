// ===== Pengaturan login admin (GANTI password ini!) =====
// Catatan: karena hanya localStorage, ini cuma pengaman ringan, bukan keamanan sungguhan.
const ADMIN_USER = 'admin';
const ADMIN_PASS = 'admin123';

const KEY = 'ssmoothies_riwayat';
const KEY_SESI = 'ssmoothies_admin';

const $ = s => document.querySelector(s);

// Semua data dari pelanggan WAJIB di-escape sebelum masuk innerHTML (cegah XSS)
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));
const rp = n => 'Rp' + Number(n || 0).toLocaleString('id-ID');

let semua = [];
let filterAktif = 'pending';
let kataCari = '';

const PENDING = ['Menunggu Verifikasi', 'Menunggu Persetujuan'];

/* ---------- Penyimpanan ---------- */
function baca() {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; }
    catch (e) { return []; }
}

function tulis(arr) {
    localStorage.setItem(KEY, JSON.stringify(arr));
}

/* ---------- Auth ---------- */
function cekSesi() {
    if (sessionStorage.getItem(KEY_SESI) === '1') masukDashboard();
    else tampilLogin();
}

function tampilLogin() {
    $('#login-view').hidden = false;
    $('#app-view').hidden = true;
}

function masukDashboard() {
    $('#login-view').hidden = true;
    $('#app-view').hidden = false;
    $('#admin-email').textContent = ADMIN_USER;
    muat();
}

$('#login-form').addEventListener('submit', e => {
    e.preventDefault();
    const err = $('#login-error');
    const user = $('#login-email').value.trim();
    const pass = $('#login-password').value;

    if (user === ADMIN_USER && pass === ADMIN_PASS) {
        err.hidden = true;
        sessionStorage.setItem(KEY_SESI, '1');
        masukDashboard();
    } else {
        err.textContent = 'Username atau password salah.';
        err.hidden = false;
    }
});

$('#btn-logout').addEventListener('click', () => {
    sessionStorage.removeItem(KEY_SESI);
    $('#login-password').value = '';
    tampilLogin();
});

/* ---------- Data ---------- */
function muat() {
    const arr = baca();

    // pesanan lama yang belum punya id diberi id
    let berubah = false;
    arr.forEach((p, i) => {
        if (!p.id) { p.id = 'SM' + Date.now() + i; berubah = true; }
    });
    if (berubah) tulis(arr);

    semua = [...arr].reverse(); // terbaru di atas
    render();
}

$('#btn-refresh').addEventListener('click', muat);

// Kalau pelanggan membuat pesanan di tab lain, dashboard ikut diperbarui
window.addEventListener('storage', e => {
    if (e.key === KEY && !$('#app-view').hidden) {
        muat();
        toast('Data pesanan diperbarui');
    }
});

/* ---------- Render ---------- */
function kelasStatus(s) {
    if (PENDING.includes(s)) return 'pending';
    if (s === 'Diproses') return 'proses';
    if (s === 'Selesai') return 'ok';
    if (s === 'Ditolak') return 'bad';
    return 'neutral';
}

function cocokFilter(p) {
    if (filterAktif === 'semua') return true;
    if (filterAktif === 'pending') return PENDING.includes(p.status);
    return p.status === filterAktif;
}

function cocokCari(p) {
    if (!kataCari) return true;
    const t = `${p.nama || ''} ${p.telepon || p.nohp || ''} ${p.meja || ''} ${p.id}`.toLowerCase();
    return t.includes(kataCari);
}

function render() {
    $('#stat-total').textContent = semua.length;
    $('#stat-pending').textContent = semua.filter(p => PENDING.includes(p.status)).length;
    $('#stat-proses').textContent = semua.filter(p => p.status === 'Diproses').length;
    $('#stat-income').textContent = rp(
        semua.filter(p => p.status_pembayaran === 'Lunas').reduce((a, p) => a + Number(p.total || 0), 0)
    );

    const daftar = semua.filter(cocokFilter).filter(cocokCari);
    $('#empty').hidden = daftar.length > 0;

    $('#tbody').innerHTML = daftar.map(p => `
        <tr>
            <td>${esc(p.tanggal || '-')}</td>
            <td><strong>${esc(p.nama || '-')}</strong><br><span class="muted">${esc([p.meja ? 'Meja ' + p.meja : '', p.telepon || p.nohp || ''].filter(Boolean).join(' · '))}</span></td>
            <td>${esc(rp(p.total))}</td>
            <td>${esc(p.metode_pembayaran)}</td>
            <td><span class="badge neutral">${esc(p.status_pembayaran)}</span></td>
            <td><span class="badge ${kelasStatus(p.status)}">${esc(p.status)}</span></td>
            <td><button class="btn sm" data-detail="${esc(p.id)}">Detail</button></td>
        </tr>
    `).join('');
}

$('#tabs').addEventListener('click', e => {
    const tab = e.target.closest('.tab');
    if (!tab) return;
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    filterAktif = tab.dataset.filter;
    render();
});

$('#search').addEventListener('input', e => {
    kataCari = e.target.value.trim().toLowerCase();
    render();
});

$('#tbody').addEventListener('click', e => {
    const btn = e.target.closest('[data-detail]');
    if (btn) bukaDetail(btn.dataset.detail);
});

/* ---------- Detail & aksi ---------- */
function namaItem(i) { return i.nama_produk || i.nama || i.name || i.produk || i.title || '-'; }
function qtyItem(i) { return i.qty || i.jumlah || i.quantity || 1; }
function hargaItem(i) { return i.harga || i.price || 0; }

function bukaDetail(id) {
    const p = semua.find(x => x.id === id);
    if (!p) return;

    const daftarItem = p.items || p.produk || p.cart || [];
    const items = Array.isArray(daftarItem) ? daftarItem : [];
    const itemRows = items.map(i => `
        <tr><td>${esc(namaItem(i))}</td><td>${esc(qtyItem(i))}x</td><td>${esc(rp(hargaItem(i)))}</td></tr>
    `).join('');

    const adaBukti = typeof p.bukti_pembayaran === 'string' && p.bukti_pembayaran.startsWith('data:image/');

    $('#modal-content').innerHTML = `
        <h2 style="margin:0 0 4px">Pesanan #${esc(String(p.id).slice(-6))}</h2>
        <span class="badge ${kelasStatus(p.status)}">${esc(p.status)}</span>

        <dl class="detail-grid">
            <dt>Waktu</dt><dd>${esc(p.tanggal || '-')}</dd>
            <dt>Nama</dt><dd>${esc(p.nama || '-')}</dd>
            <dt>No. HP</dt><dd>${esc(p.telepon || p.nohp || '-')}</dd>
            <dt>Meja</dt><dd>${esc(p.meja || p.alamat || '-')}</dd>
            <dt>Catatan</dt><dd>${esc(p.catatan || '-')}</dd>
            <dt>Metode</dt><dd>${esc(p.metode_pembayaran)}</dd>
            <dt>Pembayaran</dt><dd>${esc(p.status_pembayaran)}</dd>
            <dt>Total</dt><dd><strong>${esc(rp(p.total))}</strong></dd>
        </dl>

        ${items.length ? `<table class="items"><thead><tr><th>Produk</th><th>Qty</th><th>Harga</th></tr></thead><tbody>${itemRows}</tbody></table>` : ''}

        ${p.metode_pembayaran === 'QRIS' ? `
            <div class="bukti">
                <p class="muted">Bukti pembayaran:</p>
                ${adaBukti
                    ? `<img src="${esc(p.bukti_pembayaran)}" alt="Bukti pembayaran">`
                    : '<p class="error">Bukti tidak ada.</p>'}
            </div>` : ''}

        <div class="actions" id="aksi">${tombolAksi(p)}</div>
    `;
    $('#modal').hidden = false;
}

function tombolAksi(p) {
    const id = esc(p.id);
    if (p.status === 'Menunggu Verifikasi') {
        return `
            <button class="btn ok" data-aksi="verifikasi" data-id="${id}">Verifikasi &amp; Proses</button>
            <button class="btn bad" data-aksi="tolak" data-id="${id}">Tolak bukti</button>`;
    }
    if (p.status === 'Menunggu Persetujuan') {
        return `
            <button class="btn ok" data-aksi="setujui" data-id="${id}">Setujui COD</button>
            <button class="btn bad" data-aksi="tolak" data-id="${id}">Tolak</button>`;
    }
    if (p.status === 'Diproses') {
        return `<button class="btn ok" data-aksi="selesai" data-id="${id}">Tandai selesai</button>
                <button class="btn bad" data-aksi="tolak" data-id="${id}">Batalkan</button>`;
    }
    return '<span class="muted">Tidak ada aksi tersedia.</span>';
}

const AKSI = {
    verifikasi: { status: 'Diproses', bayar: 'Lunas', tanya: 'Bukti pembayaran valid? Pesanan akan diproses.' },
    setujui:    { status: 'Diproses', bayar: null,    tanya: 'Setujui pesanan COD ini?' },
    selesai:    { status: 'Selesai',  bayar: 'Lunas', tanya: 'Tandai pesanan selesai?' },
    tolak:      { status: 'Ditolak',  bayar: 'Dibatalkan', tanya: 'Tolak / batalkan pesanan ini?' }
};

$('#modal-content').addEventListener('click', e => {
    const btn = e.target.closest('[data-aksi]');
    if (!btn) return;

    const a = AKSI[btn.dataset.aksi];
    if (!a || !confirm(a.tanya)) return;

    const arr = baca();
    const idx = arr.findIndex(x => x.id === btn.dataset.id);
    if (idx === -1) return toast('Pesanan tidak ditemukan');

    arr[idx].status = a.status;
    if (a.bayar) arr[idx].status_pembayaran = a.bayar;
    tulis(arr);

    // sinkronkan nota terakhir kalau itu pesanan yang sama
    try {
        const terakhir = JSON.parse(localStorage.getItem('ssmoothies_pesanan_terakhir'));
        if (terakhir && terakhir.id === arr[idx].id) {
            localStorage.setItem('ssmoothies_pesanan_terakhir', JSON.stringify(arr[idx]));
        }
    } catch (err) { /* abaikan */ }

    toast('Pesanan diperbarui');
    tutupModal();
    muat();
});

function tutupModal() { $('#modal').hidden = true; }
$('#modal-close').addEventListener('click', tutupModal);
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') tutupModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') tutupModal(); });

/* ---------- Toast ---------- */
let toastTimer;
function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.hidden = true), 2800);
}

cekSesi();
