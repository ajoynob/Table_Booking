const API_BASE_URL = "http://127.0.0.1:8000/api";

// ===================== TOAST =====================

let toastTimer = null;
function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.remove("hidden");
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.classList.remove("show"); toast.classList.add("hidden"); }, 2500);
}

function statusBadgeClasses(status) {
  switch (status) {
    case "upcoming": return "bg-emerald-50 text-emerald-600";
    case "completed": return "bg-blue-50 text-blue-600";
    case "cancelled": return "bg-red-50 text-red-600";
    default: return "bg-slate-100 text-slate-600";
  }
}

// ===================== BOOKINGS TABLE (admin/bookings.html) =====================

let allBookings = [];
let bookingSearchQuery = "";
let bookingStatusFilter = "all";

async function fetchAdminBookings() {
  try {
    const params = new URLSearchParams();
    if (bookingSearchQuery) params.set("q", bookingSearchQuery);
    if (bookingStatusFilter && bookingStatusFilter !== "all") params.set("status", bookingStatusFilter);
    const res = await fetch(`${API_BASE_URL}/admin/bookings/?${params.toString()}`);
    if (!res.ok) throw new Error("API error");
    return await res.json();
  } catch (err) {
    console.error("Error loading bookings:", err);
    return [];
  }
}

function renderBookingsTable(list) {
  const tbody = document.getElementById("bookingsTableBody");
  if (!tbody) return; // এই ফাইল admin/restaurants.html-এও লোড হয়, যেখানে এই টেবিল নেই

  const empty = document.getElementById("noBookingsResult");

  if (list.length === 0) {
    tbody.innerHTML = "";
    if (empty) empty.classList.remove("hidden");
    return;
  }
  if (empty) empty.classList.add("hidden");

  tbody.innerHTML = list.map((b) => `
    <tr class="bookingRow cursor-pointer hover:bg-slate-50 transition" data-id="${b.booking_ref}">
      <td class="px-6 py-4 text-xs font-mono text-slate-400">${b.booking_ref}</td>
      <td class="px-6 py-4 font-semibold text-brand-dark">${b.customer_name}</td>
      <td class="px-6 py-4 text-slate-600">${b.restaurant_name}</td>
      <td class="px-6 py-4 text-slate-600">${b.date}</td>
      <td class="px-6 py-4 text-slate-600">${b.guests}</td>
      <td class="px-6 py-4"><span class="px-2.5 py-1 rounded-full text-xs font-medium ${statusBadgeClasses(b.status)}">${b.status}</span></td>
      <td class="px-6 py-4 text-slate-600">${b.charge > 0 ? `৳${b.charge} (${b.payment_method || 'card'})` : 'Free'}</td>
    </tr>`).join("");

  tbody.querySelectorAll(".bookingRow").forEach((row) => row.addEventListener("click", () => openBookingModal(row.dataset.id)));
}

async function refreshBookingsTable() {
  allBookings = await fetchAdminBookings();
  renderBookingsTable(allBookings);
}

async function openBookingModal(bookingId) {
  const modal = document.getElementById("bookingModal");
  const body = document.getElementById("bookingModalBody");
  if (!modal || !body) return;

  body.innerHTML = `<p class="text-slate-400 text-sm">Loading...</p>`;
  modal.classList.remove("hidden");
  modal.classList.add("flex");

  try {
    const res = await fetch(`${API_BASE_URL}/owner/bookings/${bookingId}/`);
    if (!res.ok) throw new Error("Not found");
    const b = await res.json();

    let preorderHTML = `<p class="text-slate-400">No pre-order.</p>`;
    if (b.preordered && b.preorder_items.length > 0) {
      preorderHTML = b.preorder_items.map((i) => `<div class="flex justify-between text-sm"><span>${i.name} × ${i.quantity}</span><span>৳${i.price * i.quantity}</span></div>`).join("");
    }

    body.innerHTML = `
      <div class="flex justify-between"><dt class="text-slate-400">Booking ID</dt><dd class="font-mono text-brand-dark">${b.booking_id}</dd></div>
      <div class="flex justify-between"><dt class="text-slate-400">Customer</dt><dd class="font-medium text-brand-dark">${b.customer_name}</dd></div>
      <div class="flex justify-between"><dt class="text-slate-400">Restaurant</dt><dd>${b.restaurant_name}</dd></div>
      <div class="flex justify-between"><dt class="text-slate-400">Date &amp; Time</dt><dd>${b.date} · ${b.time}</dd></div>
      <div class="flex justify-between"><dt class="text-slate-400">Table</dt><dd>${b.table_label}</dd></div>
      <div class="flex justify-between"><dt class="text-slate-400">Guests</dt><dd>${b.guests}</dd></div>
      <div class="flex justify-between"><dt class="text-slate-400">Status</dt><dd><span class="px-2.5 py-1 rounded-full text-xs font-medium ${statusBadgeClasses(b.status)}">${b.status}</span></dd></div>
      <div class="flex justify-between"><dt class="text-slate-400">Charge</dt><dd>৳${b.charge}${b.payment_method ? " via " + b.payment_method : ""}</dd></div>
      <div class="pt-2 border-t border-slate-100"><dt class="text-slate-400 mb-1">Pre-order</dt>${preorderHTML}</div>
    `;
  } catch (err) {
    console.error(err);
    body.innerHTML = `<p class="text-red-500 text-sm">Could not load booking details.</p>`;
  }
}

function closeBookingModal() {
  const modal = document.getElementById("bookingModal");
  if (!modal) return;
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

function initBookingsPage() {
  const searchInput = document.getElementById("bookingSearch");
  const statusSelect = document.getElementById("statusFilter");

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      bookingSearchQuery = searchInput.value.trim();
      refreshBookingsTable();
    });
  }
  if (statusSelect) {
    statusSelect.addEventListener("change", () => {
      bookingStatusFilter = statusSelect.value;
      refreshBookingsTable();
    });
  }

  const closeBtn = document.getElementById("closeBookingModal");
  const modal = document.getElementById("bookingModal");
  if (closeBtn) closeBtn.addEventListener("click", closeBookingModal);
  if (modal) modal.addEventListener("click", (e) => { if (e.target === modal) closeBookingModal(); });

  refreshBookingsTable();
}

// ===================== RESTAURANTS TABLE (admin/restaurants.html) =====================

let allRestaurants = [];

async function fetchAdminRestaurants(q = "") {
  try {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    const res = await fetch(`${API_BASE_URL}/admin/restaurants/?${params.toString()}`);
    if (!res.ok) throw new Error("API error");
    return await res.json();
  } catch (err) {
    console.error("Error loading restaurants:", err);
    return [];
  }
}

function statusPill(status) {
  const map = {
    Active: "text-emerald-700 bg-emerald-50",
    Inactive: "text-slate-500 bg-slate-100",
    Suspended: "text-red-700 bg-red-50",
  };
  const cls = map[status] || map.Inactive;
  return `<span class="inline-block text-xs font-medium ${cls} rounded-full px-2.5 py-1">${status}</span>`;
}

function ratingStars(rating) {
  const formatted = Number(rating).toFixed(1);
  return `${formatted} <span class="text-amber-400">&#9733;</span>`;
}

function renderRestaurantsTable(list) {
  const body = document.getElementById("restaurantsBody");
  if (!body) return; // এই ফাইল admin/bookings.html-এও লোড হয়

  const empty = document.getElementById("noResults");
  const countEl = document.getElementById("resultsCount");
  body.innerHTML = "";

  if (list.length === 0) {
    if (empty) empty.classList.remove("hidden");
    if (countEl) countEl.textContent = "";
    return;
  }
  if (empty) empty.classList.add("hidden");
  if (countEl) countEl.textContent = `Showing ${list.length} of ${allRestaurants.length} restaurants`;

  list.forEach((r) => {
    const row = document.createElement("tr");
    row.className = "border-t border-slate-100 hover:bg-slate-50/50 transition-colors";
    row.innerHTML = `
      <td class="px-6 py-4 font-semibold text-slate-900">${r.name}</td>
      <td class="px-6 py-4 text-slate-600">${r.cuisine}</td>
      <td class="px-6 py-4 text-slate-700">${ratingStars(r.rating)}</td>
      <td class="px-6 py-4 text-slate-500">${r.location_label || "-"}</td>
      <td class="px-6 py-4 text-slate-700">${r.total_tables}</td>
      <td class="px-6 py-4">${statusPill(r.status)}</td>
      <td class="px-6 py-4"><button class="manage-btn text-brand font-medium hover:underline" data-id="${r.id}">Manage</button></td>
    `;
    body.appendChild(row);
  });

  body.querySelectorAll(".manage-btn").forEach((btn) => btn.addEventListener("click", () => openManageModal(btn.dataset.id)));
}

function initRestaurantsPageSearch() {
  const input = document.getElementById("navSearch");
  if (!input) return;
  input.addEventListener("input", async () => {
    const filtered = await fetchAdminRestaurants(input.value.trim());
    renderRestaurantsTable(filtered);
  });
}

function openManageModal(id) {
  const restaurant = allRestaurants.find((r) => String(r.id) === String(id));
  if (!restaurant) return;

  const modal = document.getElementById("manageModal");
  const form = document.getElementById("manageForm");
  const success = document.getElementById("manageSuccess");

  form.elements["id"].value = restaurant.id;
  form.elements["name"].value = restaurant.name;
  form.elements["cuisine"].value = restaurant.cuisine;
  form.elements["tables_display"].value = `${restaurant.total_tables} table(s) — managed by the owner`;
  form.elements["status"].value = restaurant.status;
  success.classList.add("hidden");
  form.querySelectorAll(".error-text").forEach((el) => el.classList.add("hidden"));

  modal.classList.remove("hidden");
}

async function saveRestaurantChanges(id, payload) {
  const res = await fetch(`${API_BASE_URL}/admin/restaurants/${id}/`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Save failed");
  return res.json();
}

function initManageModal() {
  const modal = document.getElementById("manageModal");
  if (!modal) return;

  const form = document.getElementById("manageForm");
  const success = document.getElementById("manageSuccess");

  document.getElementById("closeManageModal").addEventListener("click", () => modal.classList.add("hidden"));
  modal.addEventListener("click", (e) => { if (e.target === modal) modal.classList.add("hidden"); });

  document.getElementById("deactivateBtn").addEventListener("click", () => { form.elements["status"].value = "Suspended"; });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    let valid = true;
    form.querySelectorAll(".error-text").forEach((el) => el.classList.add("hidden"));

    const name = form.elements["name"];
    const cuisine = form.elements["cuisine"];

    if (!name.value.trim()) { valid = false; name.parentElement.querySelector(".error-text").classList.remove("hidden"); }
    if (!cuisine.value.trim()) { valid = false; cuisine.parentElement.querySelector(".error-text").classList.remove("hidden"); }
    if (!valid) return;

    const id = form.elements["id"].value;
    try {
      await saveRestaurantChanges(id, {
        name: name.value.trim(),
        cuisine: cuisine.value.trim(),
        status: form.elements["status"].value,
      });
      allRestaurants = await fetchAdminRestaurants();
      renderRestaurantsTable(allRestaurants);
      success.classList.remove("hidden");
      setTimeout(() => modal.classList.add("hidden"), 900);
    } catch (err) {
      console.error(err);
      showToast("Could not save changes.");
    }
  });
}

async function initRestaurantsPage() {
  allRestaurants = await fetchAdminRestaurants();
  renderRestaurantsTable(allRestaurants);
  initRestaurantsPageSearch();
  initManageModal();
}

// ===================== INIT (উভয় পেজের জন্য একই ফাইল, guard দিয়ে ঠিক পার্ট চলে) =====================

document.addEventListener("DOMContentLoaded", () => {
  if (document.getElementById("bookingsTableBody")) initBookingsPage();
  if (document.getElementById("restaurantsBody")) initRestaurantsPage();
});