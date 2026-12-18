const OWNER_RESTAURANT_ID = 1; // ⚠️ Auth যোগ হলে লগইন করা owner-এর নিজের id দিয়ে replace হবে

let dashboardData = null;
let editingTableId = null; // null মানে "Add" mode, নাহলে "Edit" mode

// ===================== FETCH =====================

async function fetchDashboard() {
  try {
    const res = await fetch(`${API_BASE_URL}/owner/dashboard/?restaurant_id=${OWNER_RESTAURANT_ID}`);
    if (!res.ok) throw new Error("API error");
    return await res.json();
  } catch (err) {
    console.error("Error loading owner dashboard:", err);
    return null;
  }
}

async function fetchMenuItems() {
  try {
    const res = await fetch(`${API_BASE_URL}/owner/menu/?restaurant_id=${OWNER_RESTAURANT_ID}`);
    if (!res.ok) throw new Error("API error");
    return await res.json();
  } catch (err) {
    console.error("Error loading menu items:", err);
    return [];
  }
}

// ===================== STATS / RESERVATIONS / TABLE STATUS =====================

function statusBadge(status) {
  if (status === "upcoming") return `<span class="inline-block text-xs font-medium text-emerald-700 bg-emerald-50 rounded-full px-2.5 py-1">upcoming</span>`;
  if (status === "completed") return `<span class="inline-block text-xs font-medium text-blue-700 bg-blue-50 rounded-full px-2.5 py-1">completed</span>`;
  if (status === "cancelled") return `<span class="inline-block text-xs font-medium text-red-700 bg-red-50 rounded-full px-2.5 py-1">cancelled</span>`;
  return `<span class="inline-block text-xs font-medium text-slate-500 bg-slate-100 rounded-full px-2.5 py-1">${status}</span>`;
}

function renderStats() {
  const s = dashboardData.stats;
  document.getElementById("welcomeText").textContent = `Welcome back, ${dashboardData.restaurant_name}`;
  document.getElementById("statBookings").textContent = s.todays_bookings;
  document.getElementById("statRevenue").textContent = `৳${Number(s.revenue_this_month).toLocaleString()}`;
  document.getElementById("statTables").textContent = `${s.tables_available} / ${s.tables_total}`;
  document.getElementById("statPending").textContent = s.pending_reservations;
}

function renderReservations(list) {
  const body = document.getElementById("reservationsBody");
  const empty = document.getElementById("noReservations");
  body.innerHTML = "";

  if (list.length === 0) {
    empty.classList.remove("hidden");
    return;
  }
  empty.classList.add("hidden");

  list.forEach((r) => {
    const row = document.createElement("tr");
    row.className = "border-b border-slate-50 last:border-0 cursor-pointer hover:bg-slate-50";
    row.dataset.bookingId = r.booking_id;
    row.innerHTML = `
      <td class="py-3 text-slate-500">${r.booking_id}${r.preordered ? ' <span class="text-brand" title="Has pre-order">🍽️</span>' : ''}</td>
      <td class="py-3 font-medium text-slate-900">${r.customer_name}</td>
      <td class="py-3 text-slate-600">${r.time}</td>
      <td class="py-3 text-slate-600">${r.table_label}</td>
      <td class="py-3">${statusBadge(r.status)}</td>
    `;
    row.addEventListener("click", () => openBookingDetailModal(r.booking_id));
    body.appendChild(row);
  });
}

function renderTableStatusSummary() {
  const list = document.getElementById("tableStatusList");
  list.innerHTML = dashboardData.table_status_summary
    .map((t) => `
      <li class="flex items-center justify-between">
        <span class="flex items-center gap-2.5 text-slate-600 text-[15px]">
          <span class="w-2.5 h-2.5 rounded-full ${t.dot} inline-block"></span>${t.label}
        </span>
        <span class="font-bold text-slate-900">${t.count}</span>
      </li>`)
    .join("");
}

function renderPreOrders() {
  const list = document.getElementById("preOrdersList");
  const preorders = dashboardData.preorders_today;

  if (preorders.length === 0) {
    list.innerHTML = `<li class="py-6 text-center text-slate-400 text-sm">No pre-orders today yet.</li>`;
    return;
  }

  list.innerHTML = preorders
    .map((p) => `
      <li class="flex items-center justify-between py-3 first:pt-0 last:pb-0 cursor-pointer hover:bg-slate-50 rounded-lg px-2" data-booking-id="${p.booking_id}">
        <span class="text-slate-700">${p.customer_name} (${p.booking_id})</span>
        <span class="text-brand font-medium">${p.item_count} items →</span>
      </li>`)
    .join("");

  list.querySelectorAll("[data-booking-id]").forEach((li) => {
    li.addEventListener("click", () => openBookingDetailModal(li.dataset.bookingId));
  });
}

// ===================== BOOKING DETAILS MODAL =====================

async function openBookingDetailModal(bookingId) {
  const modal = document.getElementById("bookingDetailModal");
  const body = document.getElementById("bookingDetailBody");
  body.innerHTML = `<p class="text-slate-400 text-sm">Loading...</p>`;
  modal.classList.remove("hidden");

  try {
    const res = await fetch(`${API_BASE_URL}/owner/bookings/${bookingId}/`);
    if (!res.ok) throw new Error("Not found");
    const b = await res.json();

    let preorderHTML = `<p class="text-slate-400 text-sm">No pre-order for this booking.</p>`;
    if (b.preordered && b.preorder_items.length > 0) {
      preorderHTML = `
        <ul class="divide-y divide-slate-100 mt-1">
          ${b.preorder_items.map((i) => `
            <li class="flex items-center justify-between py-1.5 text-sm">
              <span class="text-slate-700">${i.name} × ${i.quantity}</span>
              <span class="text-slate-900 font-medium">৳${i.price * i.quantity}</span>
            </li>`).join("")}
        </ul>`;
    }

    body.innerHTML = `
      <div class="flex justify-between"><dt class="text-slate-400">Booking ID</dt><dd class="font-mono text-slate-900">${b.booking_id}</dd></div>
      <div class="flex justify-between"><dt class="text-slate-400">Customer</dt><dd class="font-medium text-slate-900">${b.customer_name}</dd></div>
      ${b.customer_phone ? `<div class="flex justify-between"><dt class="text-slate-400">Phone</dt><dd>${b.customer_phone}</dd></div>` : ""}
      <div class="flex justify-between"><dt class="text-slate-400">Date &amp; Time</dt><dd>${b.date} · ${b.time}</dd></div>
      <div class="flex justify-between"><dt class="text-slate-400">Table</dt><dd>${b.table_label}</dd></div>
      <div class="flex justify-between"><dt class="text-slate-400">Guests</dt><dd>${b.guests}</dd></div>
      <div class="flex justify-between"><dt class="text-slate-400">Status</dt><dd>${statusBadge(b.status)}</dd></div>
      <div class="flex justify-between"><dt class="text-slate-400">Charge</dt><dd>৳${b.charge}${b.payment_method ? " via " + b.payment_method : ""}</dd></div>
      <div class="pt-2 border-t border-slate-100">
        <dt class="text-slate-400 mb-1">Pre-order items</dt>
        ${preorderHTML}
      </div>
    `;
  } catch (err) {
    console.error(err);
    body.innerHTML = `<p class="text-red-500 text-sm">Could not load booking details.</p>`;
  }
}

function initBookingDetailModal() {
  const modal = document.getElementById("bookingDetailModal");
  document.getElementById("closeBookingDetailModal").addEventListener("click", () => modal.classList.add("hidden"));
  modal.addEventListener("click", (e) => { if (e.target === modal) modal.classList.add("hidden"); });
}

// ===================== TABLE MANAGEMENT =====================

function tableStatusStyle(status) {
  if (status === "available") return { bg: "bg-emerald-50", text: "text-emerald-700", dot: "bg-emerald-500", label: "Available" };
  if (status === "booked") return { bg: "bg-blue-50", text: "text-blue-700", dot: "bg-blue-500", label: "Booked" };
  return { bg: "bg-slate-100", text: "text-slate-500", dot: "bg-slate-300", label: "Maintenance" };
}

function renderTablesGrid() {
  const grid = document.getElementById("tablesGrid");
  grid.innerHTML = dashboardData.tables
    .map((t) => {
      const style = tableStatusStyle(t.status);
      return `
      <div class="relative rounded-xl border border-slate-100 ${style.bg} p-3 text-center group">
        <div class="absolute top-1 right-1 flex gap-1 opacity-70 group-hover:opacity-100">
          <button type="button" class="edit-table-btn text-[11px] w-5 h-5 rounded bg-white/70 hover:bg-white text-slate-500" data-id="${t.id}">✎</button>
          <button type="button" class="delete-table-btn text-[11px] w-5 h-5 rounded bg-white/70 hover:bg-white text-red-500" data-id="${t.id}">×</button>
        </div>
        <button type="button" class="table-toggle-btn w-full" data-table-id="${t.id}" data-status="${t.status}">
          <p class="font-bold text-slate-900 text-sm">${t.table_number}</p>
          <p class="mt-1 flex items-center justify-center gap-1.5 text-xs ${style.text}">
            <span class="w-1.5 h-1.5 rounded-full ${style.dot} inline-block"></span>${style.label}
          </p>
          <p class="text-[10px] text-slate-400 mt-0.5">${t.table_type} · ${t.seats} seats</p>
        </button>
      </div>`;
    })
    .join("");

  grid.querySelectorAll(".table-toggle-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const currentStatus = btn.dataset.status;
      if (currentStatus === "booked") {
        showOwnerToast("This table currently has an active booking — cancel the booking first.");
        return;
      }
      const newStatus = currentStatus === "available" ? "maintenance" : "available";
      await patchTable(btn.dataset.tableId, { status: newStatus });
    });
  });

  grid.querySelectorAll(".edit-table-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const table = dashboardData.tables.find((t) => String(t.id) === btn.dataset.id);
      if (table) startEditTable(table);
    });
  });

  grid.querySelectorAll(".delete-table-btn").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      e.stopPropagation();
      if (!confirm("Delete this table? This cannot be undone.")) return;
      await deleteTable(btn.dataset.id);
    });
  });
}

function startEditTable(table) {
  editingTableId = table.id;
  const form = document.getElementById("tableForm");
  form.elements["id"].value = table.id;
  form.elements["table_number"].value = table.table_number;
  form.elements["table_type"].value = table.table_type;
  form.elements["seats"].value = table.seats;
  document.getElementById("tableFormSubmitBtn").textContent = "Save Changes";
  document.getElementById("tableFormCancelEditBtn").classList.remove("hidden");
}

function resetTableForm() {
  editingTableId = null;
  const form = document.getElementById("tableForm");
  form.reset();
  form.elements["id"].value = "";
  document.getElementById("tableFormSubmitBtn").textContent = "Add Table";
  document.getElementById("tableFormCancelEditBtn").classList.add("hidden");
}

async function createTable(payload) {
  try {
    const res = await fetch(`${API_BASE_URL}/owner/tables/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, restaurant_id: OWNER_RESTAURANT_ID }),
    });
    if (!res.ok) { showOwnerToast("Could not add table — check the values."); return; }
    await refreshDashboard();
    showOwnerToast("Table added.");
  } catch (err) {
    console.error(err);
    showOwnerToast("Could not connect to server.");
  }
}

async function patchTable(tableId, payload) {
  try {
    const res = await fetch(`${API_BASE_URL}/owner/tables/${tableId}/`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) { showOwnerToast("Could not update table."); return; }
    await refreshDashboard();
    showOwnerToast("Table updated.");
  } catch (err) {
    console.error(err);
    showOwnerToast("Could not connect to server.");
  }
}

async function deleteTable(tableId) {
  try {
    const res = await fetch(`${API_BASE_URL}/owner/tables/${tableId}/`, { method: "DELETE" });
    if (!res.ok) { showOwnerToast("Could not delete table."); return; }
    await refreshDashboard();
    showOwnerToast("Table deleted.");
  } catch (err) {
    console.error(err);
    showOwnerToast("Could not connect to server.");
  }
}

function initTableForm() {
  const form = document.getElementById("tableForm");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = {
      table_number: form.elements["table_number"].value.trim(),
      table_type: form.elements["table_type"].value,
      seats: Number(form.elements["seats"].value),
    };
    if (editingTableId) {
      await patchTable(editingTableId, payload);
    } else {
      await createTable(payload);
    }
    resetTableForm();
  });

  document.getElementById("tableFormCancelEditBtn").addEventListener("click", resetTableForm);
}

// ===================== MENU MANAGEMENT =====================

function renderMenuItems(items) {
  const body = document.getElementById("menuItemsBody");
  const empty = document.getElementById("noMenuItems");
  body.innerHTML = "";

  if (items.length === 0) {
    empty.classList.remove("hidden");
    return;
  }
  empty.classList.add("hidden");

  items.forEach((item) => {
    const row = document.createElement("tr");
    row.className = "border-b border-slate-50 last:border-0";
    row.innerHTML = `
      <td class="py-3 font-medium text-slate-900">${item.name}</td>
      <td class="py-3 text-slate-600">${item.category}</td>
      <td class="py-3 text-slate-600">৳${item.price}</td>
      <td class="py-3">
        ${item.is_available
          ? `<span class="inline-block text-xs font-medium text-emerald-700 bg-emerald-50 rounded-full px-2.5 py-1">Available</span>`
          : `<span class="inline-block text-xs font-medium text-slate-500 bg-slate-100 rounded-full px-2.5 py-1">Hidden</span>`}
      </td>
      <td class="py-3">
        <button class="edit-menu-btn text-brand font-medium hover:underline mr-3" data-id="${item.id}">Edit</button>
        <button class="delete-menu-btn text-red-500 font-medium hover:underline" data-id="${item.id}">Delete</button>
      </td>
    `;
    body.appendChild(row);
  });

  body.querySelectorAll(".edit-menu-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = window.currentMenuItems.find((i) => String(i.id) === btn.dataset.id);
      if (item) openMenuItemModal(item);
    });
  });

  body.querySelectorAll(".delete-menu-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!confirm("Delete this menu item?")) return;
      await deleteMenuItem(btn.dataset.id);
    });
  });
}

async function refreshMenuItems() {
  const items = await fetchMenuItems();
  window.currentMenuItems = items;
  renderMenuItems(items);
}

function openMenuItemModal(item) {
  const modal = document.getElementById("menuItemModal");
  const form = document.getElementById("menuItemForm");
  const title = document.getElementById("menuItemModalTitle");
  form.reset();
  form.querySelectorAll(".error-text").forEach((el) => el.classList.add("hidden"));

  if (item) {
    title.textContent = "Edit Menu Item";
    form.elements["id"].value = item.id;
    form.elements["name"].value = item.name;
    form.elements["price"].value = item.price;
    form.elements["category"].value = item.category;
    form.elements["image"].value = item.image || "";
    form.elements["is_available"].checked = item.is_available;
  } else {
    title.textContent = "Add Menu Item";
    form.elements["id"].value = "";
  }

  modal.classList.remove("hidden");
}

async function deleteMenuItem(id) {
  try {
    const res = await fetch(`${API_BASE_URL}/owner/menu/${id}/`, { method: "DELETE" });
    if (!res.ok) { showOwnerToast("Could not delete item."); return; }
    await refreshMenuItems();
    showOwnerToast("Menu item deleted.");
  } catch (err) {
    console.error(err);
    showOwnerToast("Could not connect to server.");
  }
}

function initMenuItemModal() {
  const modal = document.getElementById("menuItemModal");
  const form = document.getElementById("menuItemForm");

  document.getElementById("addMenuItemBtn").addEventListener("click", () => openMenuItemModal(null));
  document.getElementById("closeMenuItemModal").addEventListener("click", () => modal.classList.add("hidden"));
  modal.addEventListener("click", (e) => { if (e.target === modal) modal.classList.add("hidden"); });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    let valid = true;
    form.querySelectorAll(".error-text").forEach((el) => el.classList.add("hidden"));

    const nameInput = form.elements["name"];
    const priceInput = form.elements["price"];

    if (!nameInput.value.trim()) {
      valid = false;
      nameInput.parentElement.querySelector(".error-text").classList.remove("hidden");
    }
    if (priceInput.value === "" || Number(priceInput.value) < 0) {
      valid = false;
      priceInput.parentElement.querySelector(".error-text").classList.remove("hidden");
    }
    if (!valid) return;

    const id = form.elements["id"].value;
    const payload = {
      name: nameInput.value.trim(),
      price: Number(priceInput.value),
      category: form.elements["category"].value,
      image: form.elements["image"].value.trim(),
      is_available: form.elements["is_available"].checked,
    };

    try {
      let res;
      if (id) {
        res = await fetch(`${API_BASE_URL}/owner/menu/${id}/`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        res = await fetch(`${API_BASE_URL}/owner/menu/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, restaurant_id: OWNER_RESTAURANT_ID }),
        });
      }
      if (!res.ok) { showOwnerToast("Could not save item."); return; }
      modal.classList.add("hidden");
      await refreshMenuItems();
      showOwnerToast(id ? "Menu item updated." : "Menu item added.");
    } catch (err) {
      console.error(err);
      showOwnerToast("Could not connect to server.");
    }
  });
}

// ===================== SEARCH / OTHER MODALS =====================

function initReservationFilter() {
  const input = document.getElementById("reservationFilter");
  input.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase();
    const filtered = dashboardData.reservations_today.filter(
      (r) => r.booking_id.toLowerCase().includes(q) || r.customer_name.toLowerCase().includes(q) || r.table_label.toLowerCase().includes(q)
    );
    renderReservations(filtered);
  });
}

function initNavSearch() {
  const input = document.getElementById("navSearch");
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && input.value.trim()) {
      window.location.href = `restaurants.html?q=${encodeURIComponent(input.value.trim())}`;
    }
  });
}

function initTablesModal() {
  const modal = document.getElementById("tablesModal");
  document.getElementById("manageTablesBtn").addEventListener("click", () => modal.classList.remove("hidden"));
  document.getElementById("closeTablesModal").addEventListener("click", () => { modal.classList.add("hidden"); resetTableForm(); });
  modal.addEventListener("click", (e) => { if (e.target === modal) { modal.classList.add("hidden"); resetTableForm(); } });
}

function initRegisterModal() {
  const modal = document.getElementById("registerModal");
  const form = document.getElementById("registerForm");
  const success = document.getElementById("registerSuccess");

  document.getElementById("registerRestaurantBtn").addEventListener("click", () => {
    modal.classList.remove("hidden");
    success.classList.add("hidden");
    form.reset();
    form.querySelectorAll(".error-text").forEach((el) => el.classList.add("hidden"));
  });
  document.getElementById("closeRegisterModal").addEventListener("click", () => modal.classList.add("hidden"));
  modal.addEventListener("click", (e) => { if (e.target === modal) modal.classList.add("hidden"); });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    let valid = true;
    form.querySelectorAll(".error-text").forEach((el) => el.classList.add("hidden"));

    const name = form.elements["name"];
    const email = form.elements["email"];
    const tablesInput = form.elements["tables"];

    if (!name.value.trim()) {
      valid = false;
      name.parentElement.querySelector(".error-text").classList.remove("hidden");
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email.value.trim())) {
      valid = false;
      email.parentElement.querySelector(".error-text").classList.remove("hidden");
    }
    if (!tablesInput.value || Number(tablesInput.value) < 1) {
      valid = false;
      tablesInput.parentElement.querySelector(".error-text").classList.remove("hidden");
    }
    if (!valid) return;

    // এখন real backend-এ যাচ্ছে — Admin Dashboard-এর "Pending Restaurant
    // Approvals" সেকশনে এই আবেদন সাথে সাথে দেখা যাবে।
    try {
      const res = await fetch(`${API_BASE_URL}/restaurants/apply/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.value.trim(),
          email: email.value.trim(),
          tables: Number(tablesInput.value),
        }),
      });
      if (!res.ok) throw new Error("Application failed");

      success.classList.remove("hidden");
      form.querySelector("button[type=submit]").disabled = true;
      setTimeout(() => {
        modal.classList.add("hidden");
        form.querySelector("button[type=submit]").disabled = false;
      }, 1400);
    } catch (err) {
      console.error(err);
      showOwnerToast("Could not submit application. Is Django running?");
    }
  });
}

// ===================== TOAST =====================

let ownerToastTimer = null;
function showOwnerToast(message) {
  let toast = document.getElementById("owner-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "owner-toast";
    toast.className = "fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-3 rounded-lg bg-slate-900 text-white text-sm shadow-lg";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.style.display = "block";
  clearTimeout(ownerToastTimer);
  ownerToastTimer = setTimeout(() => { toast.style.display = "none"; }, 2500);
}

// ===================== INIT =====================

async function refreshDashboard() {
  const data = await fetchDashboard();
  if (!data) { showOwnerToast("Could not load dashboard data. Is Django running?"); return; }
  dashboardData = data;
  renderStats();
  renderReservations(dashboardData.reservations_today);
  renderTableStatusSummary();
  renderPreOrders();
  renderTablesGrid();
}

document.addEventListener("DOMContentLoaded", async () => {
  await refreshDashboard();
  await refreshMenuItems();

  initReservationFilter();
  initNavSearch();
  initTablesModal();
  initTableForm();
  initMenuItemModal();
  initBookingDetailModal();
  initRegisterModal();
});