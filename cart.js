

function escapeHTML(text) {
    return String(text ?? '').replace(/[&<>"']/g, function(char) {
        const entities = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };

        return entities[char];
    });
}

// ==========================================
// 1. LOCAL STORAGE
// ==========================================

const CART_KEY = 'ssmoothies_cart';

// Mengambil data keranjang
function getCart() {
    try {
        const cart = JSON.parse(localStorage.getItem(CART_KEY));
        return Array.isArray(cart) ? cart : [];
    } catch {
        return [];
    }
}

// Menyimpan data keranjang
function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
}


// ==========================================
// 2. FORMAT RUPIAH
// ==========================================

function formatRupiah(angka) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
    }).format(angka);
}


// ==========================================
// 3. UPDATE JUMLAH KERANJANG
// ==========================================

function updateCartCount() {
    const cart = getCart();

    const totalItem = cart.reduce((total, item) => {
        return total + Number(item.quantity);
    }, 0);

    const cartCount = document.getElementById('cart-count');

    if (cartCount) {
        cartCount.textContent = totalItem;
    }
}


// ==========================================
// 4. TAMPILKAN PRODUK DI KERANJANG
// ==========================================

function displayCart() {
    const cart = getCart();

    const cartItems = document.getElementById('cart-items');
    const emptyCart = document.getElementById('empty-cart');
    const orderButton = document.getElementById('order-button');

    if (!cartItems) return;

    cartItems.innerHTML = '';

    if (cart.length === 0) {
        emptyCart.hidden = false;
        orderButton.disabled = true;

        document.getElementById('subtotal').textContent =
            formatRupiah(0);

        document.getElementById('total').textContent =
            formatRupiah(0);

        updateCartCount();
        return;
    }

    emptyCart.hidden = true;
    orderButton.disabled = false;

    cart.forEach((item, index) => {
        const harga = Number(item.harga);
        const quantity = Number(item.quantity);
        const subtotal = harga * quantity;

        const gambar = item.gambar || 'asset/smoothiescard.png';

        const cartItem = document.createElement('div');

        cartItem.className = 'cart-item';

        cartItem.innerHTML = `
            <img src="${gambar}"
                 alt="${item.nama_produk}"
                 onerror="this.src='asset/smoothiescard.png'">

            <div class="item-info">

                <h3>${item.nama_produk}</h3>

                <p>${formatRupiah(harga)}</p>

                <div class="quantity">

                    <button type="button"
                        data-action="minus"
                        data-index="${index}">
                        -
                    </button>

                    <span>${quantity}</span>

                    <button type="button"
                        data-action="plus"
                        data-index="${index}">
                        +
                    </button>

                </div>

                <button type="button"
                    class="remove-btn"
                    data-action="remove"
                    data-index="${index}">
                    <i class="fa-solid fa-trash"></i>
                    Remove
                </button>

            </div>

            <strong>${formatRupiah(subtotal)}</strong>
        `;

        cartItems.appendChild(cartItem);
    });

    // Menghitung total pembayaran
    const total = cart.reduce((sum, item) => {
        return sum + (Number(item.harga) * Number(item.quantity));
    }, 0);

    document.getElementById('subtotal').textContent =
        formatRupiah(total);

    document.getElementById('total').textContent =
        formatRupiah(total);

    updateCartCount();
}


// ==========================================
// 5. TOMBOL TAMBAH, KURANG, DAN HAPUS
// ==========================================

const cartItemsElement = document.getElementById('cart-items');

if (cartItemsElement) {
    cartItemsElement.addEventListener('click', function(event) {

        const button = event.target.closest('button');

        if (!button) return;

        const action = button.dataset.action;
        const index = Number(button.dataset.index);

        const cart = getCart();

        if (!cart[index]) return;

        if (action === 'plus') {
            cart[index].quantity =
                Number(cart[index].quantity) + 1;
        }

        else if (action === 'minus') {
            cart[index].quantity =
                Number(cart[index].quantity) - 1;

            if (cart[index].quantity <= 0) {
                cart.splice(index, 1);
            }
        }

        else if (action === 'remove') {
            cart.splice(index, 1);
        }

        saveCart(cart);
        displayCart();

    });
}


// ==========================================
// 6. PILIHAN PEMBAYARAN
// ==========================================

const paymentOptions = document.querySelectorAll(
    'input[name="payment"]'
);

// Pembayaran (QRIS + upload bukti / COD) dilakukan di halaman pembayaran.html.
// Blok QRIS lama di halaman keranjang disembunyikan supaya tidak muncul tanpa upload bukti.
['qris-container', 'qris-area'].forEach(function (id) {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
});


// ==========================================
// 7. CHECKOUT SEMENTARA
// ==========================================
const checkoutForm = document.getElementById('checkout-form');

if (checkoutForm) {
    checkoutForm.addEventListener('submit', function(e) {
        e.preventDefault();

        const cart = getCart();

        if (cart.length === 0) {
            Swal.fire({
                icon: 'warning',
                title: 'Keranjang Kosong',
                text: 'Tambahkan produk terlebih dahulu!'
            });
            return;
        }

        const nama = document.getElementById('nama').value;
        const meja = document.getElementById('meja').value;
        const nohp = document.getElementById('nohp').value;
        const catatan = document.getElementById('catatan').value;
        const payment = document.querySelector('input[name="payment"]:checked');

        const total = cart.reduce((jumlah, item) => {
            return jumlah + (Number(item.harga) * Number(item.quantity));
        }, 0);

        // Simpan data pesanan, lalu lanjut ke halaman pembayaran.
        // (Sebelumnya bagian ini hanya menampilkan Swal "Nota" dan mengosongkan keranjang,
        //  sehingga pembayaran.html tidak pernah menerima data pesanan.)
        const pesanan = {
            nama: nama,
            meja: meja,
            nohp: nohp,
            catatan: catatan,
            items: cart,
            total: total,
            metode_awal: payment ? payment.value : null
        };

        localStorage.setItem('ssmoothies_pesanan', JSON.stringify(pesanan));
        window.location.href = 'pembayaran.html';
    });
}



// ==========================================
// 8. BURGER MENU
// ==========================================

const burger = document.getElementById('burger');
const navMenu = document.getElementById('nav-menu');

if (burger && navMenu) {
    burger.addEventListener('click', function() {

        const isActive = navMenu.classList.toggle('active');

        burger.setAttribute('aria-expanded', isActive);

    });
}


// ==========================================
// 9. JALANKAN SAAT HALAMAN DIBUKA
// ==========================================

displayCart();
updateCartCount();
