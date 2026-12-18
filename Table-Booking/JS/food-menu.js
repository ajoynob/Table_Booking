// food-menu.js — logic for pages/food-menu.html
// Optional side-step reached from booking-summary.html's "Pre-order Food" button.

function getRestaurantIdFromURL() {
  const params = new URLSearchParams(window.location.search);
  return params.get("restaurant") || null;
}

function loadBooking() {
  const saved = localStorage.getItem("tb_pending_booking");
  if (!saved) return {};
  try {
    return JSON.parse(saved);
  } catch (e) {
    return {};
  }
}

const booking = loadBooking();
const resId = getRestaurantIdFromURL() || booking.restaurantId;

const MAX_QTY = 20;

let menuItems = [];
let categories = [];
let activeCategory = "";
const quantities = {};

const els = {
  tabs: document.getElementById("category-tabs"),
  list: document.getElementById("food-list"),
  orderItems: document.getElementById("order-items"),
  orderTotal: document.getElementById("order-total"),
  skipBtn: document.getElementById("skip-btn"),
  confirmBtn: document.getElementById("confirm-btn"),
  backSummaryBtn: document.getElementById("back-summary-btn"),
};

async function loadMenuFromAPI() {
  if (!resId) {
    els.list.innerHTML = `<p class="text-sm text-gray-400">No restaurant selected — please start booking again.</p>`;
    return;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/restaurants/${resId}/`);
    if (!res.ok) throw new Error("Restaurant not found");
    const restaurant = await res.json();

    menuItems = (restaurant.menu_items || []).filter((item) => item.is_available);
    menuItems.forEach((item) => (quantities[item.id] = 0));

    categories = [...new Set(menuItems.map((item) => item.category))];
    activeCategory = categories[0] || "";

    if (menuItems.length === 0) {
      els.tabs.innerHTML = "";
      els.list.innerHTML = `<p class="text-sm text-gray-400">This restaurant hasn't added any menu items yet.</p>`;
      return;
    }

    renderTabs();
    renderList();
    renderOrderSummary();
  } catch (err) {
    console.error("Error loading menu:", err);
    els.list.innerHTML = `<p class="text-sm text-red-400">Could not load menu. Please try again.</p>`;
  }
}

function renderTabs() {
  els.tabs.innerHTML = "";
  categories.forEach((cat) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = cat;
    btn.className = tabClasses(cat === activeCategory);
    btn.addEventListener("click", () => {
      activeCategory = cat;
      renderTabs();
      renderList();
    });
    els.tabs.appendChild(btn);
  });
}

function tabClasses(active) {
  const base = "px-5 py-2.5 rounded-xl text-sm font-medium border transition";
  return active
    ? `${base} bg-brand text-white border-brand`
    : `${base} bg-white text-gray-700 border-gray-300 hover:border-brand hover:text-brand`;
}

function renderList() {
  const items = menuItems.filter((i) => i.category === activeCategory);
  els.list.innerHTML = "";
  if (items.length === 0) {
    els.list.innerHTML = `<p class="text-sm text-gray-400">No items in this category.</p>`;
    return;
  }
  items.forEach((item) => els.list.appendChild(buildFoodCard(item)));
}

function buildFoodCard(item) {
  const card = document.createElement("div");
  card.className =
    "bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-4";

  const img = document.createElement("img");
  img.src = item.image || "https://via.placeholder.com/80";
  img.alt = item.name;
  img.className = "w-20 h-20 rounded-xl object-cover bg-gray-100 shrink-0";
  card.appendChild(img);

  const info = document.createElement("div");
  info.className = "flex-1 min-w-0";
  const name = document.createElement("p");
  name.className = "font-semibold text-gray-900 truncate";
  name.textContent = item.name;
  const price = document.createElement("p");
  price.className = "text-brand font-medium mt-0.5";
  price.textContent = `\u09F3${item.price}`;
  info.appendChild(name);
  info.appendChild(price);
  card.appendChild(info);

  const stepper = document.createElement("div");
  stepper.className = "flex items-center gap-3 shrink-0";

  const minusBtn = document.createElement("button");
  minusBtn.type = "button";
  minusBtn.textContent = "−";
  minusBtn.setAttribute("aria-label", `Decrease ${item.name} quantity`);
  minusBtn.className =
    "w-9 h-9 rounded-lg border border-gray-300 text-gray-600 font-medium hover:bg-gray-50 active:scale-95 transition flex items-center justify-center";

  const qtyEl = document.createElement("span");
  qtyEl.className = "w-6 text-center font-semibold text-gray-900";
  qtyEl.textContent = quantities[item.id];

  const plusBtn = document.createElement("button");
  plusBtn.type = "button";
  plusBtn.textContent = "+";
  plusBtn.setAttribute("aria-label", `Increase ${item.name} quantity`);
  plusBtn.className =
    "w-9 h-9 rounded-lg border border-brand/20 bg-brand-faint text-gray-700 font-medium hover:bg-brand/10 active:scale-95 transition flex items-center justify-center";

  minusBtn.addEventListener("click", () => changeQty(item.id, -1, qtyEl));
  plusBtn.addEventListener("click", () => changeQty(item.id, 1, qtyEl));

  stepper.appendChild(minusBtn);
  stepper.appendChild(qtyEl);
  stepper.appendChild(plusBtn);
  card.appendChild(stepper);

  return card;
}

function changeQty(itemId, delta, qtyEl) {
  const next = Math.min(MAX_QTY, Math.max(0, quantities[itemId] + delta));
  quantities[itemId] = next;
  qtyEl.textContent = next;
  renderOrderSummary();
}

function renderOrderSummary() {
  const selected = menuItems.filter((item) => quantities[item.id] > 0);

  if (selected.length === 0) {
    els.orderItems.innerHTML = '<p id="order-empty" class="text-gray-400 text-sm">No items selected</p>';
    els.orderTotal.textContent = "\u09F30";
    return;
  }

  els.orderItems.innerHTML = "";
  let total = 0;
  selected.forEach((item) => {
    const qty = quantities[item.id];
    const lineTotal = qty * item.price;
    total += lineTotal;

    const row = document.createElement("div");
    row.className = "flex items-center justify-between text-sm py-1.5";

    const label = document.createElement("span");
    label.className = "text-gray-700";
    label.textContent = `${item.name} \u00D7 ${qty}`;

    const value = document.createElement("span");
    value.className = "text-gray-900 font-medium";
    value.textContent = `\u09F3${lineTotal}`;

    row.appendChild(label);
    row.appendChild(value);
    els.orderItems.appendChild(row);
  });

  els.orderTotal.textContent = `\u09F3${total}`;
}

function buildOrderedItems() {
  return menuItems
    .filter((item) => quantities[item.id] > 0)
    .map((item) => ({ id: item.id, name: item.name, price: item.price, qty: quantities[item.id] }));
}

function getTotal() {
  return menuItems.reduce((sum, item) => sum + item.price * (quantities[item.id] || 0), 0);
}

async function createBookingOnServer(preorderItems, charge) {
  const payload = {
    restaurant_id: resId,
    table_id: booking.tablePk || null,
    date: booking.date,
    time: booking.time,
    guests: booking.guests,
    charge: charge,
    preordered: preorderItems.length > 0,
    preorder_items: preorderItems,
  };

  const res = await fetch(`${API_BASE_URL}/bookings/create/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.json();
}

els.confirmBtn.addEventListener("click", async () => {
  const orderedItems = buildOrderedItems();
  const total = getTotal();

  if (total > 0) {
    localStorage.setItem("tb_pending_preorder", JSON.stringify({ items: orderedItems, total }));
    window.location.href = `payment.html?restaurant=${resId}`;
    return;
  }

  els.confirmBtn.disabled = true;
  els.confirmBtn.textContent = "Confirming...";
  try {
    const result = await createBookingOnServer([], 0);
    if (result.success) {
      addMyBookingId(result.booking.bookingId);
      localStorage.setItem("tb_last_confirmed_booking", JSON.stringify(result.booking));
      localStorage.removeItem("tb_pending_booking");
      window.location.href = "booking-success.html";
    } else {
      alert("Booking failed. Please try again.");
      els.confirmBtn.disabled = false;
      els.confirmBtn.textContent = "Confirm Booking →";
    }
  } catch (err) {
    console.error(err);
    alert("Could not connect to server. Is Django running?");
    els.confirmBtn.disabled = false;
    els.confirmBtn.textContent = "Confirm Booking →";
  }
});

els.skipBtn.addEventListener("click", async () => {
  els.skipBtn.disabled = true;
  try {
    const result = await createBookingOnServer([], 0);
    if (result.success) {
      addMyBookingId(result.booking.bookingId);
      localStorage.setItem("tb_last_confirmed_booking", JSON.stringify(result.booking));
      localStorage.removeItem("tb_pending_booking");
      window.location.href = "booking-success.html";
    } else {
      alert("Booking failed. Please try again.");
      els.skipBtn.disabled = false;
    }
  } catch (err) {
    console.error(err);
    alert("Could not connect to server. Is Django running?");
    els.skipBtn.disabled = false;
  }
});

els.backSummaryBtn.addEventListener("click", () => {
  window.location.href = `booking-summary.html?restaurant=${resId}`;
});

document.addEventListener("DOMContentLoaded", () => {
  loadMenuFromAPI();
});