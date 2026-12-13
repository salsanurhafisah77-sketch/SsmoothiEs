// Key untuk menyimpan keranjang
const CART_KEY = 'ssmoothies_cart';

// Mengambil data keranjang
function getCart() {
    try {
        return JSON.parse(localStorage.getItem(CART_KEY)) || [];
    } catch {
        return [];
    }
}

// Menyimpan data keranjang
function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

// Menghitung jumlah produk di keranjang
function updateCartCount() {
    const cart = getCart();
    const total = cart.reduce((sum, item) => sum + Number(item.quantity), 0);
    const count = document.getElementById('cart-count');

    if (count) {
        count.textContent = total;
    }
}

// Menambahkan produk ke keranjang
function addToCart(product) {
    const cart = getCart();

    const existingProduct = cart.find(item =>
        String(item.id_produk) === String(product.id_produk)
    );

    if (existingProduct) {
        existingProduct.quantity++;
    } else {
        cart.push({
            id_produk: product.id_produk,
            nama_produk: product.nama_produk,
            harga: product.harga,
            gambar: product.gambar,
            quantity: 1
        });
    }

    saveCart(cart);
    updateCartCount();
    Swal.fire({
    toast: true,
    position: 'top-end',
    icon: 'success',
    title: product.nama_produk + ' berhasil ditambahkan!',
    showConfirmButton: false,
    timer: 500,
    timerProgressBar: true
});
}

// Event klik tombol Tambah (Otomatis jalan untuk Best Seller & Katalog)
document.addEventListener('click', function(event) {
    // Cek apakah yang diklik adalah tombol Best Seller (.add-cart) atau Katalog (.btn-tambah)
    const button = event.target.closest('.add-cart, .btn-tambah');
    if (!button) return;

    // Ambil kotak card pembungkusnya
    const card = button.closest('.card, .mk-card');

    // Ambil data dari atribut data-* jika ada, atau baca langsung dari teks di dalam card
    const nama = button.dataset.nama || card?.querySelector('h3')?.textContent.trim();
    const hargaTeks = button.dataset.harga || card?.querySelector('h5')?.textContent.replace(/[^0-9]/g, '');
    const harga = Number(hargaTeks);
    const gambar = button.dataset.gambar || card?.querySelector('img')?.getAttribute('src') || 'asset/smoothiescard.png';
    
    // Gunakan data-id jika ada, kalau tidak ada pakai nama produk sebagai ID unik
    const id_produk = button.dataset.id || nama?.toLowerCase().replace(/\s+/g, '-');

    if (!id_produk || !nama || !Number.isFinite(harga) || harga <= 0) {
        alert('Data produk tidak valid!');
        return;
    }

    addToCart({
        id_produk: id_produk,
        nama_produk: nama,
        harga: harga,
        gambar: gambar
    });
});

// Menampilkan jumlah produk saat halaman dibuka
updateCartCount();

document.addEventListener('DOMContentLoaded', () => {
    const menu = document.getElementById('nav-menu');
    const burger = document.getElementById('burger');
    if (!menu || !burger) return;

    /* burger buka/tutup */
    const setOpen = open => {
        menu.classList.toggle('active', open);
        burger.textContent = open ? '✕' : '☰';
        burger.setAttribute('aria-expanded', open);
    };
    document.addEventListener('click', e => {
        if (e.target.closest('#burger')) {
            e.stopPropagation();
            setOpen(!menu.classList.contains('active'));
        } else if (e.target.closest('#nav-menu a') || !e.target.closest('.navbar')) {
            setOpen(false);
        }
    }, true);

    /* penanda menu aktif */
    const links = [...menu.querySelectorAll('a')];
    const page = location.pathname.split('/').pop().replace('.html', '') || 'index';
    const same = a => a.getAttribute('href').replace('.html', '') === page;

    if (page !== 'index') {
        // link #anchor di halaman lain -> arahkan ke index.html
        document.querySelectorAll('.navbar a[href^="#"], .footer a[href^="#"]')
            .forEach(a => a.setAttribute('href', 'index.html' + a.getAttribute('href')));
        links.forEach(a => a.classList.toggle('active', same(a)));
        const cart = document.querySelector('.cart-icon');
        if (cart) cart.classList.toggle('active', same(cart));
    } else {
        // di index.html penanda ikut berpindah saat scroll
        const spy = () => {
            let now = null;
            links.forEach(a => {
                const el = document.getElementById(a.hash.slice(1));
                if (el && el.getBoundingClientRect().top <= 120) now = a;
            });
            links.forEach(a => a.classList.toggle('active', a === now));
        };
        addEventListener('scroll', spy, { passive: true });
        spy();
    }
});