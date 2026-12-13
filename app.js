"use strict";

/* ---------- Data (prices are numbers in INR; formatted only on display) ---------- */
const products = [
  { id: 1,  name: "Ruled Notebook",     price: 120,  category: "Paper",       icon: "📓", color: "#fde68a" },
  { id: 2,  name: "Gel Pen Pack (10)",  price: 80,   category: "Writing",     icon: "🖊️", color: "#bfdbfe" },
  { id: 3,  name: "LED Desk Lamp",      price: 650,  category: "Desk",        icon: "💡", color: "#fed7aa" },
  { id: 4,  name: "Sticky Notes Set",   price: 60,   category: "Paper",       icon: "🗒️", color: "#fbcfe8" },
  { id: 5,  name: "Pencil Case",        price: 150,  category: "Writing",     icon: "✏️", color: "#c7d2fe" },
  { id: 6,  name: "Wooden Desk Tray",   price: 420,  category: "Desk",        icon: "🗂️", color: "#d9f99d" },
  { id: 7,  name: "Mini Stapler",       price: 95,   category: "Desk",        icon: "📎", color: "#a5f3fc" },
  { id: 8,  name: "Sketchbook A4",      price: 275,  category: "Paper",       icon: "🎨", color: "#ddd6fe" },
  { id: 9,  name: "Fountain Pen",       price: 520,  category: "Writing",     icon: "🖋️", color: "#fecaca" },
  { id: 10, name: "Desk Organiser",     price: 340,  category: "Desk",        icon: "🧰", color: "#bbf7d0" }
];

const FREE_DELIVERY_AT = 500;
const DELIVERY_FEE = 40;
const COUPONS = { SAVE10: 0.10 };
const STORAGE_KEY = "deskco-state-v1";

/* ---------- State ---------- */
let cart = {};          // { productId: quantity }
let coupon = "";        // applied coupon code or ""
let activeCategory = "All";
let searchText = "";

try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  // keep only valid ids and positive integer quantities
  Object.keys(saved.cart || {}).forEach(id => {
    const q = Number(saved.cart[id]);
    if (findProduct(id) && Number.isInteger(q) && q > 0) cart[id] = q;
  });
  if (COUPONS[saved.coupon]) coupon = saved.coupon;
} catch (e) { cart = {}; coupon = ""; }

/* ---------- Helpers ---------- */
const $ = id => document.getElementById(id);
const money = n => n.toLocaleString("en-IN", { style: "currency", currency: "INR" });
function findProduct(id) { return products.find(p => p.id === Number(id)); }
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

let toastTimer;
function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 1800);
}

/* ---------- Cart logic ---------- */
function addToCart(id) {
  cart[id] = (cart[id] || 0) + 1;
  toast(findProduct(id).name + " added to cart");
  save();
}
function changeQuantity(id, delta) {
  cart[id] = (cart[id] || 0) + delta;
  if (cart[id] <= 0) delete cart[id];
  save();
}
function removeItem(id) {
  delete cart[id];
  save();
}
function applyCoupon(code) {
  code = code.trim().toUpperCase();
  if (!code) return "Enter a coupon code.";
  if (!COUPONS[code]) return "Invalid coupon code.";
  coupon = code;
  save();
  return "";
}
function removeCoupon() { coupon = ""; save(); }

function cartItems() {
  return Object.keys(cart).map(id => {
    const p = findProduct(id);
    return { product: p, qty: cart[id], line: p.price * cart[id] };
  });
}
function itemCount() {
  return Object.values(cart).reduce((s, q) => s + q, 0);
}
function totals() {
  const subtotal = cartItems().reduce((sum, i) => sum + i.line, 0);
  const discount = coupon ? Math.round(subtotal * COUPONS[coupon]) : 0;
  const afterDiscount = subtotal - discount;
  // delivery is free on the discounted amount >= 500, and not charged for an empty cart
  const delivery = afterDiscount > 0 && afterDiscount < FREE_DELIVERY_AT ? DELIVERY_FEE : 0;
  return { subtotal, discount, delivery, total: afterDiscount + delivery };
}
function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ cart, coupon }));
  render();
}

/* ---------- Rendering ---------- */
function renderCategories() {
  const cats = ["All", ...new Set(products.map(p => p.category))];
  $("categories").innerHTML = cats.map(c =>
    `<button class="chip${c === activeCategory ? " active" : ""}" data-category="${c}" aria-pressed="${c === activeCategory}">${c}</button>`
  ).join("");
}

function renderProducts() {
  const q = searchText.trim().toLowerCase();
  const list = products.filter(p =>
    (activeCategory === "All" || p.category === activeCategory) &&
    p.name.toLowerCase().includes(q));
  $("product-grid").innerHTML = list.length ? list.map(p => `
    <article class="card">
      <div class="thumb" style="background:${p.color}" aria-hidden="true">${p.icon}</div>
      <p class="cat">${p.category}</p>
      <h3>${escapeHtml(p.name)}</h3>
      <div class="card-foot">
        <span class="price">${money(p.price)}</span>
        <button class="btn" data-add="${p.id}">Add to cart${cart[p.id] ? " (" + cart[p.id] + ")" : ""}</button>
      </div>
    </article>`).join("")
    : `<p class="empty">No products match your search.</p>`;
}

function renderCart() {
  const items = cartItems();
  $("cart-count").textContent = itemCount();
  if (!items.length) {
    $("cart-body").innerHTML = `
      <div class="empty-cart">
        <div class="big">🛒</div>
        <p>Your cart is empty. Add something from the catalogue above!</p>
      </div>`;
    return;
  }
  const t = totals();
  const missing = FREE_DELIVERY_AT - (t.subtotal - t.discount);
  $("cart-body").innerHTML = `
    <div class="table-wrap">
      <table>
        <thead><tr><th>Item</th><th>Price</th><th>Quantity</th><th>Total</th><th><span class="sr">Remove</span></th></tr></thead>
        <tbody>
          ${items.map(i => `
            <tr>
              <td data-label="Item"><span class="mini" style="background:${i.product.color}">${i.product.icon}</span> ${escapeHtml(i.product.name)}</td>
              <td data-label="Price">${money(i.product.price)}</td>
              <td data-label="Quantity">
                <div class="qty">
                  <button data-dec="${i.product.id}" aria-label="Decrease quantity of ${escapeHtml(i.product.name)}">&minus;</button>
                  <span>${i.qty}</span>
                  <button data-inc="${i.product.id}" aria-label="Increase quantity of ${escapeHtml(i.product.name)}">+</button>
                </div>
              </td>
              <td data-label="Total">${money(i.line)}</td>
              <td><button class="link-danger" data-remove="${i.product.id}">Remove</button></td>
            </tr>`).join("")}
        </tbody>
      </table>
    </div>

    <div class="summary-row">
      <form id="coupon-form" class="coupon" novalidate>
        <label for="coupon-input">Coupon</label>
        <div>
          <input id="coupon-input" placeholder="Try SAVE10" autocomplete="off" ${coupon ? "disabled value='" + coupon + "'" : ""}>
          ${coupon
            ? `<button type="button" class="btn btn-ghost" id="coupon-remove">Remove</button>`
            : `<button class="btn btn-ghost">Apply</button>`}
        </div>
        <p id="coupon-msg" class="coupon-msg ${coupon ? "ok" : ""}">${coupon ? coupon + " applied (10% off)" : ""}</p>
      </form>

      <dl class="totals">
        <div><dt>Items</dt><dd>${itemCount()}</dd></div>
        <div><dt>Subtotal</dt><dd>${money(t.subtotal)}</dd></div>
        ${t.discount ? `<div class="green"><dt>Discount (${coupon})</dt><dd>&minus;${money(t.discount)}</dd></div>` : ""}
        <div><dt>Delivery</dt><dd>${t.delivery ? money(t.delivery) : "Free"}</dd></div>
        <div class="grand"><dt>Grand total</dt><dd id="total">${money(t.total)}</dd></div>
        ${missing > 0 ? `<p class="hint">Add ${money(missing)} more for free delivery.</p>` : ""}
        <button class="btn btn-primary" id="checkout-btn">Checkout preview</button>
      </dl>
    </div>`;
}

function render() {
  renderProducts();
  renderCart();
}

/* ---------- Checkout modal (demo only) ---------- */
function openCheckout() {
  const t = totals();
  $("dialog-body").innerHTML = `
    <ul class="order-list">
      ${cartItems().map(i => `<li><span>${escapeHtml(i.product.name)} &times; ${i.qty}</span><span>${money(i.line)}</span></li>`).join("")}
    </ul>
    <dl class="totals plain">
      <div><dt>Subtotal</dt><dd>${money(t.subtotal)}</dd></div>
      ${t.discount ? `<div class="green"><dt>Discount (${coupon})</dt><dd>&minus;${money(t.discount)}</dd></div>` : ""}
      <div><dt>Delivery</dt><dd>${t.delivery ? money(t.delivery) : "Free"}</dd></div>
      <div class="grand"><dt>Total</dt><dd>${money(t.total)}</dd></div>
    </dl>`;
  $("checkout-dialog").showModal();
}

/* ---------- Events (delegation) ---------- */
document.addEventListener("click", e => {
  const el = e.target.closest("button");
  if (!el) return;
  const d = el.dataset;
  if (d.add) addToCart(d.add);
  else if (d.inc) changeQuantity(d.inc, 1);
  else if (d.dec) changeQuantity(d.dec, -1);
  else if (d.remove) removeItem(d.remove);
  else if (d.category) { activeCategory = d.category; renderCategories(); renderProducts(); }
  else if (el.id === "checkout-btn") openCheckout();
  else if (el.id === "coupon-remove") removeCoupon();
  else if (el.id === "clear-after") {
    cart = {}; coupon = "";
    $("checkout-dialog").close();
    save();
    toast("Demo finished. Cart cleared.");
  }
});

document.addEventListener("submit", e => {
  if (e.target.id !== "coupon-form") return;
  e.preventDefault();
  const err = applyCoupon($("coupon-input").value);
  if (err) {
    const m = $("coupon-msg");
    m.textContent = err;
    m.className = "coupon-msg err";
  }
});

$("search").addEventListener("input", e => { searchText = e.target.value; renderProducts(); });

// close the dialog when clicking on the backdrop
$("checkout-dialog").addEventListener("click", e => {
  if (e.target === e.currentTarget) e.currentTarget.close();
});

// keep multiple tabs in sync
window.addEventListener("storage", e => {
  if (e.key !== STORAGE_KEY) return;
  const s = JSON.parse(e.newValue || "{}");
  cart = s.cart || {}; coupon = s.coupon || "";
  render();
});

renderCategories();
render();
