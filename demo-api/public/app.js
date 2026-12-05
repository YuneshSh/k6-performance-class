// The Grow Shop front end: plain JavaScript that calls the demo API.
// Lesson 13 drives this page with the k6 browser module.
let token = sessionStorage.getItem('token');
const $ = (id) => document.getElementById(id);

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(path, { ...options, headers });
  return { status: res.status, body: await res.json() };
}

async function loadProducts(q = '') {
  $('products').setAttribute('aria-busy', 'true');
  const { body } = await api(q ? `/api/search?q=${encodeURIComponent(q)}` : '/api/products');
  const list = body.products || body.results;
  $('products').innerHTML = list.map((p) => `
    <li data-product-id="${p.id}">
      <strong class="name">${p.name}</strong>
      <span class="price">$${p.price.toFixed(2)}</span>
      <button class="add-to-cart" data-id="${p.id}" ${token ? '' : 'disabled'}>Add to cart</button>
    </li>`).join('');
  $('products').setAttribute('aria-busy', 'false');
}

async function refreshCart() {
  if (!token) return;
  const { status, body } = await api('/api/cart');
  if (status !== 200) return;
  $('cart-count').textContent = body.items.length;
  $('checkout').disabled = body.items.length === 0;
}

function showUser(username) {
  $('who').textContent = `Hi, ${username}`;
  $('login-section').hidden = true;
}

$('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('login-error').textContent = '';
  const { status, body } = await api('/api/login', {
    method: 'POST',
    body: JSON.stringify({ username: $('username').value, password: $('password').value }),
  });
  if (status !== 200) { $('login-error').textContent = body.error; return; }
  token = body.token;
  sessionStorage.setItem('token', token);
  showUser(body.username);
  await loadProducts();
  await refreshCart();
});

$('products').addEventListener('click', async (e) => {
  const button = e.target.closest('.add-to-cart');
  if (!button) return;
  button.disabled = true;
  await api('/api/cart', { method: 'POST', body: JSON.stringify({ productId: Number(button.dataset.id) }) });
  button.disabled = false;
  await refreshCart();
});

$('checkout').addEventListener('click', async () => {
  $('order-status').textContent = 'Placing order...';
  const { status, body } = await api('/api/orders', { method: 'POST' });
  $('order-status').textContent = status === 201 ? `Order ${body.id} confirmed` : `Order failed: ${body.error}`;
  await refreshCart();
});

let searchTimer;
$('search').addEventListener('input', (e) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => loadProducts(e.target.value), 200);
});

(async () => {
  if (token) {
    const { status, body } = await api('/api/me');
    if (status === 200) showUser(body.username);
    else { token = null; sessionStorage.removeItem('token'); }
  }
  await loadProducts();
  await refreshCart();
})();
