import './style.css'

const btn = document.getElementById('menu-btn');
const menu = document.getElementById('mobile-menu');
const iconOpen = document.getElementById('icon-open');
const iconClose = document.getElementById('icon-close');

function setMenu(open) {
  menu.classList.toggle('hidden', !open);
  menu.classList.toggle('flex', open);
  iconOpen.classList.toggle('hidden', open);
  iconClose.classList.toggle('hidden', !open);
  btn.setAttribute('aria-expanded', open);
}

btn.addEventListener('click', () => setMenu(menu.classList.contains('hidden')));

// close the menu after tapping a link
menu.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => setMenu(false));
});
// ======= SETTINGS =======
const PAYSTACK_PUBLIC_KEY = 'pk_test_xxxxxxxxxxxxxxxxxxxxxxxx'; // paste your Paystack TEST public key
const NAIRA_RATE = 1500; // menu prices are in $, this converts them to ₦ (change as you like)
// ========================

let cart = [];
try {
  cart = JSON.parse(localStorage.getItem('cart') || '[]');
} catch {
  cart = [];
}

const $ = (id) => document.getElementById(id);
const naira = (n) => '₦' + Math.round(n).toLocaleString();
const totalNaira = () => cart.reduce((s, i) => s + i.price * i.qty, 0) * NAIRA_RATE;

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function render() {
  const count = cart.reduce((s, i) => s + i.qty, 0);
  document.querySelectorAll('.cart-count').forEach((el) => (el.textContent = count));
  $('cart-total').textContent = naira(totalNaira());

  $('cart-items').innerHTML = cart.length
    ? cart
        .map(
          (i, idx) => `
      <div class="flex items-center gap-3">
        <img src="${escapeHtml(i.img)}" alt="" class="h-16 w-16 shrink-0 object-contain">
        <div class="min-w-0 flex-1">
          <p class="truncate font-medium">${escapeHtml(i.name)}</p>
          <p class="text-sm text-neutral-600">${naira(i.price * NAIRA_RATE)}</p>
          <div class="mt-1 flex items-center gap-2">
            <button type="button" data-dec="${idx}" class="h-7 w-7 rounded border border-neutral-400">−</button>
            <span>${i.qty}</span>
            <button type="button" data-inc="${idx}" class="h-7 w-7 rounded border border-neutral-400">+</button>
          </div>
        </div>
        <button type="button" data-del="${idx}" class="text-red-500" aria-label="Remove item">✕</button>
      </div>`
        )
        .join('')
    : '<p class="mt-10 text-center text-neutral-500">Your cart is empty</p>';

  localStorage.setItem('cart', JSON.stringify(cart));
}

function openCart(open) {
  $('cart-drawer').classList.toggle('translate-x-full', !open);
  $('cart-overlay').classList.toggle('hidden', !open);
}

// Clicks: add to cart, +, -, remove
document.addEventListener('click', (e) => {
  const add = e.target.closest('.add-to-cart');
  if (add) {
    const { id, name, price, img } = add.dataset;
    const found = cart.find((i) => i.id === id);
    if (found) found.qty++;
    else cart.push({ id, name, price: Number(price), img, qty: 1 });
    render();
    openCart(true);
    return;
  }

  const btn = e.target.closest('[data-inc],[data-dec],[data-del]');
  if (!btn) return;
  if (btn.dataset.inc !== undefined) cart[btn.dataset.inc].qty++;
  if (btn.dataset.dec !== undefined) cart[btn.dataset.dec].qty = Math.max(1, cart[btn.dataset.dec].qty - 1);
  if (btn.dataset.del !== undefined) cart.splice(btn.dataset.del, 1);
  render();
});

document.querySelectorAll('.cart-btn').forEach((b) => b.addEventListener('click', () => openCart(true)));
$('cart-close').addEventListener('click', () => openCart(false));
$('cart-overlay').addEventListener('click', () => openCart(false));

// Checkout with Paystack
$('checkout-btn').addEventListener('click', () => {
  const name = $('cust-name').value.trim();
  const phone = $('cust-phone').value.trim();
  const email = $('cust-email').value.trim();
  const address = $('cust-address').value.trim();

  if (!cart.length) return alert('Your cart is empty');
  if (!name || !phone || !address) return alert('Please fill in your name, phone and delivery address');
  if (!/^\S+@\S+\.\S+$/.test(email)) return alert('Please enter a valid email');
  if (typeof PaystackPop === 'undefined') return alert('Payment library failed to load. Check your internet and refresh.');

  const handler = PaystackPop.setup({
    key: PAYSTACK_PUBLIC_KEY,
    email,
    amount: Math.round(totalNaira() * 100), // Paystack wants kobo
    currency: 'NGN',
    ref: 'MF-' + Date.now(),
    metadata: {
      custom_fields: [
        { display_name: 'Customer', variable_name: 'customer', value: name },
        { display_name: 'Phone', variable_name: 'phone', value: phone },
        { display_name: 'Address', variable_name: 'address', value: address },
        { display_name: 'Items', variable_name: 'items', value: cart.map((i) => `${i.qty}x ${i.name}`).join(', ') },
      ],
    },
    callback: (res) => {
      alert('Payment successful! Reference: ' + res.reference);
      cart = [];
      render();
      openCart(false);
    },
    onClose: () => {},
  });
  handler.openIframe();
});

render();