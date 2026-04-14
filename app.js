// ── Product Data ──
let PRODUCTS = [];

// ── State ──
let cart = [];
let orders = [];
let orderCounter = 1;
let productIdCounter = 13;
let restockTargetId = null;
let editTargetId = null;
let newProductImageData = null;
let editProductImageData = null;

// ── localStorage Keys ──
const LS_PRODUCTS  = 'pos_products';
const LS_ORDERS    = 'pos_orders';
const LS_ORDER_CTR = 'pos_orderCounter';
const LS_PROD_CTR  = 'pos_productIdCounter';

// ── Save to localStorage ──
function saveProducts() {
  localStorage.setItem(LS_PRODUCTS, JSON.stringify(PRODUCTS));
}

function saveOrders() {
  localStorage.setItem(LS_ORDERS, JSON.stringify(orders));
  localStorage.setItem(LS_ORDER_CTR, orderCounter);
}

function saveCounters() {
  localStorage.setItem(LS_PROD_CTR, productIdCounter);
}

// ── Load from localStorage ──
function loadFromStorage() {
  const savedProducts = localStorage.getItem(LS_PRODUCTS);
  const savedOrders   = localStorage.getItem(LS_ORDERS);
  const savedOrderCtr = localStorage.getItem(LS_ORDER_CTR);
  const savedProdCtr  = localStorage.getItem(LS_PROD_CTR);

  if (savedProducts)  PRODUCTS         = JSON.parse(savedProducts);
  if (savedOrders)    orders           = JSON.parse(savedOrders);
  if (savedOrderCtr)  orderCounter     = parseInt(savedOrderCtr);
  if (savedProdCtr)   productIdCounter = parseInt(savedProdCtr);
}

// ── Helpers ──
function fmt(n) {
  return '₱' + n.toFixed(2);
}

function getCartTotal() {
  return cart.reduce((sum, item) => sum + item.qty * item.price, 0);
}

function getCartCount() {
  return cart.reduce((sum, item) => sum + item.qty, 0);
}

function getTimestamp() {
  const d = new Date();
  return d.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' })
    + '  ' + d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
}

function productThumb(p, size = 60) {
  if (p.image) {
    return `<img src="${p.image}" alt="${p.name}"
      style="width:${size}px;height:${size}px;object-fit:cover;border-radius:10px;" />`;
  }
  return `<span style="font-size:${size * 0.45}px">${p.icon || '🛍'}</span>`;
}

// ── Image Preview (Add Form) ──
function previewImage(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (e) {
    newProductImageData = e.target.result;
    const preview = document.getElementById('imagePreview');
    const placeholder = document.getElementById('imagePlaceholder');
    preview.src = newProductImageData;
    preview.style.display = 'block';
    placeholder.style.display = 'none';
  };
  reader.readAsDataURL(file);
}

// ── Image Preview (Edit Form) ──
function previewEditImage(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (e) {
    editProductImageData = e.target.result;
    const preview = document.getElementById('editImagePreview');
    const placeholder = document.getElementById('editImagePlaceholder');
    preview.src = editProductImageData;
    preview.style.display = 'block';
    placeholder.style.display = 'none';
  };
  reader.readAsDataURL(file);
}

// ── Render Products ──
function renderProducts(filter = '') {
  const container = document.getElementById('productGrid');
  const categories = [...new Set(PRODUCTS.map(p => p.cat))];
  const filtered = PRODUCTS.filter(p =>
    p.name.toLowerCase().includes(filter.toLowerCase())
  );

  if (!filtered.length) {
    container.innerHTML = '<p style="color:#94a3b8;font-size:13px;padding:30px 0;text-align:center">No products found.</p>';
    return;
  }

  container.innerHTML = categories.map(cat => {
    const prods = filtered.filter(p => p.cat === cat);
    if (!prods.length) return '';

    const cards = prods.map(p => {
      const isBeverage = p.stock === null;
      const outOfStock = !isBeverage && p.stock <= 0;
      const lowStock = !isBeverage && p.stock > 0 && p.stock <= 5;
      const stockLabel = isBeverage ? 'Available' : outOfStock ? 'Out of stock' : `Stock: ${p.stock}`;
      const stockClass = outOfStock ? 'out' : lowStock ? 'low' : '';
      const cardClass = outOfStock ? 'product-card out-of-stock' : 'product-card';

      const thumb = p.image
        ? `<img src="${p.image}" alt="${p.name}"
            style="width:56px;height:56px;object-fit:cover;border-radius:10px;margin-bottom:10px;display:block;" />`
        : `<div class="product-icon" style="background:#f1f5f9">${p.icon || '🛍'}</div>`;

      return `
        <div class="${cardClass}" onclick='addToCartById(${p.id})'>
          ${thumb}
          <div class="product-name">${p.name}</div>
          <div class="product-price">${fmt(p.price)}</div>
          <div class="product-stock ${stockClass}">${stockLabel}</div>
        </div>
      `;
    }).join('');

    return `<p class="category-label">${cat}</p><div class="product-grid">${cards}</div>`;
  }).join('');
}

function filterProducts() {
  const q = document.getElementById('searchInput').value;
  renderProducts(q);
}

// ── Add New Product ──
function addNewProduct() {
  const name = document.getElementById('newProductName').value.trim();
  const catSelect = document.getElementById('newProductCat').value;
  const catCustom = document.getElementById('newProductCatCustom').value.trim();
  const cat = catCustom || catSelect;
  const priceVal = parseFloat(document.getElementById('newProductPrice').value);
  const stockVal = parseInt(document.getElementById('newProductStock').value);
  const icon = document.getElementById('newProductIcon').value.trim() || '🛍';
  const errorEl = document.getElementById('formError');
  const isBeverage = cat.toLowerCase() === 'beverages';

  if (!name) return showFormError('Product name is required.');
  if (!cat) return showFormError('Please select or enter a category.');
  if (isNaN(priceVal) || priceVal < 0) return showFormError('Please enter a valid price.');
  if (!isBeverage && (isNaN(stockVal) || stockVal < 0)) return showFormError('Please enter a valid stock quantity.');

  errorEl.style.display = 'none';

  const newProduct = {
    id: productIdCounter++,
    name,
    price: priceVal,
    icon,
    image: newProductImageData || null,
    color: '#f1f5f9',
    cat,
    stock: isBeverage ? null : stockVal
  };

  PRODUCTS.push(newProduct);
  saveProducts();
  saveCounters();

  document.getElementById('newProductName').value = '';
  document.getElementById('newProductCat').value = '';
  document.getElementById('newProductCatCustom').value = '';
  document.getElementById('newProductPrice').value = '';
  document.getElementById('newProductStock').value = '';
  document.getElementById('newProductStock').disabled = false;
  document.getElementById('newProductStock').placeholder = '0';
  document.getElementById('newProductStock').style.background = '';
  document.getElementById('newProductStock').style.color = '';
  document.getElementById('newProductStock').style.cursor = '';
  document.getElementById('newProductIcon').value = '';
  document.getElementById('imagePreview').style.display = 'none';
  document.getElementById('imagePlaceholder').style.display = 'flex';
  document.getElementById('imageInput').value = '';
  newProductImageData = null;

  renderProducts();
  renderInventory();

  alert(`✅ "${name}" has been added successfully!`);
  switchTab('catalog', document.querySelectorAll('.tab')[0]);
}

function showFormError(msg) {
  const el = document.getElementById('formError');
  el.textContent = msg;
  el.style.display = 'block';
}

// ── Cart Functions ──
function addToCartById(id) {
  const product = PRODUCTS.find(p => p.id === id);
  if (!product) return;

  const existing = cart.find(i => i.id === id);
  const inCart = existing ? existing.qty : 0;

  if (product.stock !== null && inCart >= product.stock) {
    alert(`Only ${product.stock} unit(s) of "${product.name}" available.`);
    return;
  }

  if (existing) {
    existing.qty++;
  } else {
    cart.push({ ...product, qty: 1 });
  }

  renderCart();
  renderProducts(document.getElementById('searchInput').value);
}

function changeQty(id, delta) {
  const index = cart.findIndex(i => i.id === id);
  if (index < 0) return;

  if (delta > 0) {
    const prod = PRODUCTS.find(p => p.id === cart[index].id);
    if (prod.stock !== null && cart[index].qty >= prod.stock) {
      alert(`Max stock reached for "${prod.name}".`);
      return;
    }
  }

  cart[index].qty += delta;
  if (cart[index].qty <= 0) cart.splice(index, 1);

  renderCart();
  renderProducts(document.getElementById('searchInput').value);
}

function removeItem(id) {
  cart = cart.filter(i => i.id !== id);
  renderCart();
  renderProducts(document.getElementById('searchInput').value);
}

function clearCart() {
  cart = [];
  renderCart();
  renderProducts(document.getElementById('searchInput').value);
}

function renderCart() {
  const container = document.getElementById('cartItems');
  const count = getCartCount();
  const total = getCartTotal();

  document.getElementById('cartCount').textContent =
    count > 0 ? `${count} item${count > 1 ? 's' : ''}` : '0 items';
  document.getElementById('subtotal').textContent = fmt(total);
  document.getElementById('grandTotal').textContent = fmt(total);

  const btn = document.getElementById('checkoutBtn');
  btn.disabled = cart.length === 0;
  btn.textContent = cart.length > 0 ? `Checkout — ${fmt(total)}` : 'Checkout';

  if (!cart.length) {
    container.innerHTML = `
      <div class="empty-cart">
        <p style="font-size:28px">🛒</p>
        <p>Your cart is empty</p>
      </div>`;
    return;
  }

  container.innerHTML = cart.map(item => {
    const thumb = item.image
      ? `<div class="cart-item-icon"><img src="${item.image}" alt="${item.name}" /></div>`
      : `<div class="cart-item-icon">${item.icon || '🛍'}</div>`;

    return `
      <div class="cart-item">
        ${thumb}
        <div class="cart-item-info">
          <div class="cart-item-name">${item.name}</div>
          <div class="cart-item-sub">${fmt(item.price)} each</div>
        </div>
        <div class="qty-ctrl">
          <button class="qty-btn" onclick="changeQty(${item.id}, -1)">−</button>
          <span class="qty-num">${item.qty}</span>
          <button class="qty-btn" onclick="changeQty(${item.id}, 1)">+</button>
        </div>
        <div class="item-total">${fmt(item.qty * item.price)}</div>
        <span class="del-btn" onclick="removeItem(${item.id})">×</span>
      </div>
    `;
  }).join('');
}

// ── Checkout Modal ──
function openCheckout() {
  if (!cart.length) return;

  document.getElementById('modalItems').innerHTML = cart.map(i => {
    const thumb = i.image
      ? `<img src="${i.image}" style="width:20px;height:20px;border-radius:4px;object-fit:cover;vertical-align:middle;margin-right:4px;" />`
      : i.icon;
    return `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span>${thumb} ${i.name} ×${i.qty}</span>
        <span>${fmt(i.qty * i.price)}</span>
      </div>`;
  }).join('');

  document.getElementById('modalTotal').textContent = fmt(getCartTotal());
  document.getElementById('checkoutModal').style.display = 'flex';
}

function closeModal() {
  document.getElementById('checkoutModal').style.display = 'none';
}

function confirmOrder() {
  cart.forEach(cartItem => {
    const prod = PRODUCTS.find(p => p.id === cartItem.id);
    if (prod && prod.stock !== null) prod.stock -= cartItem.qty;
  });

  const order = {
    id: 'ORD-' + String(orderCounter++).padStart(3, '0'),
    time: getTimestamp(),
    items: cart.map(i => ({ ...i })),
    total: getCartTotal()
  };

  orders.unshift(order);
  saveOrders();
  saveProducts();

  closeModal();
  showReceipt(order);

  cart = [];
  renderCart();
  renderProducts(document.getElementById('searchInput').value);
  renderOrderHistory();
  renderInventory();
}

// ── Receipt Modal ──
function showReceipt(order) {
  const receiptEl = document.getElementById('receiptContent');

  receiptEl.innerHTML = `
    <p style="text-align:center;font-size:11px;color:#94a3b8;margin-bottom:8px;font-family:'DM Mono',monospace">Order ID: ${order.id}</p>
    ${order.items.map(i => `
      <div class="receipt-row">
        <span>${i.icon || ''} ${i.name} ×${i.qty}</span>
        <span>${fmt(i.qty * i.price)}</span>
      </div>
    `).join('')}
    <hr class="receipt-divider">
    <div class="receipt-total-row">
      <span>Total</span>
      <span>${fmt(order.total)}</span>
    </div>
    <p class="receipt-time">${order.time}</p>
  `;

  document.getElementById('receiptModal').style.display = 'flex';
}

function closeReceipt() {
  document.getElementById('receiptModal').style.display = 'none';
}

// ── Order History ──
function renderOrderHistory() {
  const container = document.getElementById('orderHistory');

  if (!orders.length) {
    container.innerHTML = '<p class="no-orders">No orders yet.</p>';
    return;
  }

  container.innerHTML =
    `<div style="display:flex;justify-content:flex-end;margin-bottom:14px;">
      <button class="delete-all-btn" onclick="deleteAllOrders()">
        🗑 Delete All Orders
      </button>
    </div>`
    + orders.map(o =>
      `<div class="order-card">
        <div class="order-head">
          <span class="order-id">${o.id}</span>
          <span class="badge">Paid</span>
        </div>
        <div class="order-time">${o.time}</div>
        <div class="order-summary">${o.items.map(i => `${i.name} ×${i.qty}`).join(', ')}</div>
        <div class="order-total-text">${fmt(o.total)}</div>
        <div class="order-actions">
          <button class="btn-view-order" onclick='viewOrder(${JSON.stringify(o).replace(/'/g, "&#39;")})'>
            👁 View Receipt
          </button>
          <button class="btn-delete-order" onclick="deleteOrder('${o.id}')">
            🗑 Delete
          </button>
        </div>
      </div>`
    ).join('');
}

// ── Delete Single Order ──
function deleteOrder(id) {
  if (!confirm(`Delete order ${id}? This cannot be undone.`)) return;
  orders = orders.filter(o => o.id !== id);
  saveOrders();
  renderOrderHistory();
}

// ── Delete All Orders ──
function deleteAllOrders() {
  if (!orders.length) return;
  if (!confirm('Delete ALL orders? This cannot be undone.')) return;
  orders = [];
  orderCounter = 1;
  saveOrders();
  renderOrderHistory();
}

function viewOrder(order) {
  showReceipt(order);
}

// ── Inventory ──
function renderInventory() {
  const container = document.getElementById('inventoryTable');
  if (!container) return;

  const totalItems = PRODUCTS.length;
  const lowItems = PRODUCTS.filter(p => p.stock !== null && p.stock > 0 && p.stock <= 5).length;
  const outItems = PRODUCTS.filter(p => p.stock !== null && p.stock <= 0).length;

  const rows = PRODUCTS.map(p => {
    const isBeverage = p.stock === null;
    const outOfStock = !isBeverage && p.stock <= 0;
    const lowStock = !isBeverage && p.stock > 0 && p.stock <= 5;
    const badgeClass = isBeverage ? 'ok' : outOfStock ? 'out' : lowStock ? 'low' : 'ok';
    const badgeLabel = isBeverage ? 'No stock tracked' : outOfStock ? 'Out of stock' : lowStock ? 'Low stock' : 'In stock';

    const thumb = p.image
      ? `<div class="inv-thumb"><img src="${p.image}" alt="${p.name}" /></div>`
      : `<div class="inv-thumb" style="background:#f1f5f9">${p.icon || '🛍'}</div>`;

    return `
      <tr>
        <td style="display:flex;align-items:center;gap:10px;">${thumb} <span>${p.name}</span></td>
        <td>${p.cat}</td>
        <td style="font-family:'DM Mono',monospace;font-weight:600">${fmt(p.price)}</td>
        <td style="font-family:'DM Mono',monospace"><strong>${p.stock === null ? '—' : p.stock}</strong></td>
        <td><span class="stock-badge ${badgeClass}">${badgeLabel}</span></td>
        <td>
          ${isBeverage ? '' : `<button class="restock-btn" onclick="openRestockModal(${p.id})">+ Stock</button>`}
          <button class="edit-btn" onclick="openEditModal(${p.id})">Edit</button>
          <button class="delete-btn" onclick="deleteProduct(${p.id})">Delete</button>
        </td>
      </tr>
    `;
  }).join('');

  container.innerHTML = `
    <div class="inventory-summary">
      <div class="inv-stat">
        <div class="inv-stat-num">${totalItems}</div>
        <div class="inv-stat-label">Total Products</div>
      </div>
      <div class="inv-stat">
        <div class="inv-stat-num" style="color:#d97706">${lowItems}</div>
        <div class="inv-stat-label">Low Stock</div>
      </div>
      <div class="inv-stat">
        <div class="inv-stat-num" style="color:#dc2626">${outItems}</div>
        <div class="inv-stat-label">Out of Stock</div>
      </div>
    </div>
    <table class="inventory-table">
      <thead>
        <tr>
          <th>Product</th>
          <th>Category</th>
          <th>Price</th>
          <th>Stock</th>
          <th>Status</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

// ── Restock Modal ──
function openRestockModal(id) {
  const prod = PRODUCTS.find(p => p.id === id);
  if (!prod) return;
  restockTargetId = id;
  document.getElementById('restockName').textContent = `${prod.icon || ''} ${prod.name}`;
  document.getElementById('restockCurrent').textContent = prod.stock;
  document.getElementById('restockQty').value = 10;
  document.getElementById('restockModal').style.display = 'flex';
}

function closeRestockModal() {
  document.getElementById('restockModal').style.display = 'none';
  restockTargetId = null;
}

function confirmRestock() {
  const qty = parseInt(document.getElementById('restockQty').value);
  if (isNaN(qty) || qty <= 0) {
    alert('Please enter a valid quantity.');
    return;
  }
  const prod = PRODUCTS.find(p => p.id === restockTargetId);
  if (prod) {
    prod.stock += qty;
    saveProducts();
    closeRestockModal();
    renderInventory();
    renderProducts(document.getElementById('searchInput').value);
  }
}

// ── Edit Product Modal ──
function openEditModal(id) {
  const prod = PRODUCTS.find(p => p.id === id);
  if (!prod) return;

  editTargetId = id;
  editProductImageData = prod.image || null;

  const isBeverage = prod.stock === null;
  const editStockInput = document.getElementById('editStock');

  document.getElementById('editName').value = prod.name;
  document.getElementById('editCat').value = prod.cat;
  document.getElementById('editPrice').value = prod.price;
  editStockInput.value = isBeverage ? '' : prod.stock;
  editStockInput.disabled = isBeverage;
  editStockInput.placeholder = isBeverage ? 'Not applicable for beverages' : '0';
  editStockInput.style.background = isBeverage ? '#f1f3f5' : '';
  editStockInput.style.color = isBeverage ? '#94a3b8' : '';
  editStockInput.style.cursor = isBeverage ? 'not-allowed' : '';

  const preview = document.getElementById('editImagePreview');
  const placeholder = document.getElementById('editImagePlaceholder');

  if (prod.image) {
    preview.src = prod.image;
    preview.style.display = 'block';
    placeholder.style.display = 'none';
  } else {
    preview.style.display = 'none';
    placeholder.style.display = 'flex';
  }

  document.getElementById('editImageInput').value = '';
  document.getElementById('editModal').style.display = 'flex';
}

function closeEditModal() {
  document.getElementById('editModal').style.display = 'none';
  editTargetId = null;
  editProductImageData = null;
}

function confirmEdit() {
  const prod = PRODUCTS.find(p => p.id === editTargetId);
  if (!prod) return;

  const name = document.getElementById('editName').value.trim();
  const cat = document.getElementById('editCat').value.trim();
  const price = parseFloat(document.getElementById('editPrice').value);
  const isBeverage = prod.stock === null;
  const stockRaw = document.getElementById('editStock').value;
  const stock = isBeverage ? null : parseInt(stockRaw);

  if (!name || !cat || isNaN(price)) {
    alert('Please fill in all fields correctly.');
    return;
  }
  if (!isBeverage && (stockRaw === '' || isNaN(stock) || stock < 0)) {
    alert('Please enter a valid stock quantity.');
    return;
  }

  prod.name = name;
  prod.cat = cat;
  prod.price = price;
  prod.stock = stock;
  if (editProductImageData) prod.image = editProductImageData;

  const cartItem = cart.find(i => i.id === editTargetId);
  if (cartItem) {
    cartItem.name = name;
    cartItem.price = price;
    cartItem.image = prod.image;
  }

  saveProducts();
  closeEditModal();
  renderProducts(document.getElementById('searchInput').value);
  renderInventory();
  renderCart();
}

// ── Delete Product ──
function deleteProduct(id) {
  const prod = PRODUCTS.find(p => p.id === id);
  if (!prod) return;
  if (!confirm(`Delete "${prod.name}"? This cannot be undone.`)) return;

  PRODUCTS = PRODUCTS.filter(p => p.id !== id);
  cart = cart.filter(i => i.id !== id);

  saveProducts();
  renderProducts(document.getElementById('searchInput').value);
  renderInventory();
  renderCart();
}

// ── Tab Switching ──
function switchTab(tab, el) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  el.classList.add('active');

  document.getElementById('catalogView').style.display    = tab === 'catalog'    ? 'block' : 'none';
  document.getElementById('historyView').style.display    = tab === 'history'    ? 'block' : 'none';
  document.getElementById('inventoryView').style.display  = tab === 'inventory'  ? 'block' : 'none';
  document.getElementById('addproductView').style.display = tab === 'addproduct' ? 'block' : 'none';

  if (tab === 'inventory') renderInventory();
}

// ── Init ──
loadFromStorage();
renderProducts();
renderCart();
renderOrderHistory();

// ── Beverage: Disable stock field ──
(function setupBeverageStockToggle() {
  const catSelect = document.getElementById('newProductCat');
  const catCustom = document.getElementById('newProductCatCustom');
  const stockInput = document.getElementById('newProductStock');

  function toggle() {
    const val = (catCustom.value.trim() || catSelect.value).toLowerCase();
    const isBeverage = val === 'beverages';
    stockInput.disabled = isBeverage;
    stockInput.value = isBeverage ? '' : stockInput.value;
    stockInput.placeholder = isBeverage ? 'Not applicable for beverages' : '0';
    stockInput.style.background = isBeverage ? '#f1f3f5' : '';
    stockInput.style.color = isBeverage ? '#94a3b8' : '';
    stockInput.style.cursor = isBeverage ? 'not-allowed' : '';
  }

  catSelect.addEventListener('change', toggle);
  catCustom.addEventListener('input', toggle);
})();