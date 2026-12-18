const API_BASE_URL = "http://127.0.0.1:8000/api";

const avatarPalette = ["bg-orange-50 text-brand", "bg-rose-50 text-rose-600", "bg-blue-50 text-blue-600", "bg-emerald-50 text-emerald-600"];

let allCustomers = [];
let activeCustomerId = null;

async function fetchCustomers(q = "") {
  try {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    const res = await fetch(`${API_BASE_URL}/admin/customers/?${params.toString()}`);
    if (!res.ok) throw new Error("API error");
    return await res.json();
  } catch (err) {
    console.error("Error loading customers:", err);
    return [];
  }
}

function statusPill(status) {
  return status === "active"
    ? `<span class="inline-block text-xs font-medium text-emerald-700 bg-emerald-50 rounded-full px-2.5 py-1">active</span>`
    : `<span class="inline-block text-xs font-medium text-red-700 bg-red-50 rounded-full px-2.5 py-1">suspended</span>`;
}

function renderCustomers(list) {
  const body = document.getElementById("customersBody");
  const empty = document.getElementById("noResults");
  const countEl = document.getElementById("resultsCount");
  body.innerHTML = "";

  if (list.length === 0) {
    empty.classList.remove("hidden");
    countEl.textContent = "";
    return;
  }
  empty.classList.add("hidden");
  countEl.textContent = `Showing ${list.length} of ${allCustomers.length} customers`;

  list.forEach((c, i) => {
    const palette = avatarPalette[i % avatarPalette.length];
    const row = document.createElement("tr");
    row.className = "border-t border-slate-100 hover:bg-slate-50/50 transition-colors";
    row.innerHTML = `
      <td class="px-6 py-4">
        <div class="flex items-center gap-3">
          <span class="w-8 h-8 rounded-full ${palette} flex items-center justify-center font-semibold text-sm">${c.name.charAt(0).toUpperCase()}</span>
          <span class="font-semibold text-slate-900">${c.name}</span>
        </div>
      </td>
      <td class="px-6 py-4 text-slate-500">${c.email}</td>
      <td class="px-6 py-4 text-slate-700">${c.total_bookings}</td>
      <td class="px-6 py-4 text-slate-500">${c.member_since}</td>
      <td class="px-6 py-4">${statusPill(c.status)}</td>
      <td class="px-6 py-4"><button class="view-btn text-brand font-medium hover:underline" data-id="${c.id}">View</button></td>
    `;
    body.appendChild(row);
  });

  body.querySelectorAll(".view-btn").forEach((btn) => btn.addEventListener("click", () => openViewModal(btn.dataset.id)));
}

function initNavSearch() {
  const input = document.getElementById("navSearch");
  input.addEventListener("input", async () => {
    const filtered = await fetchCustomers(input.value.trim());
    renderCustomers(filtered);
  });
}

async function openViewModal(id) {
  activeCustomerId = id;
  const modal = document.getElementById("viewModal");
  modal.classList.remove("hidden");

  try {
    const res = await fetch(`${API_BASE_URL}/admin/customers/${id}/`);
    if (!res.ok) throw new Error("Not found");
    const customer = await res.json();

    const idx = allCustomers.findIndex((c) => String(c.id) === String(id));
    const palette = avatarPalette[(idx >= 0 ? idx : 0) % avatarPalette.length];

    const avatar = document.getElementById("modalAvatar");
    avatar.className = `w-14 h-14 rounded-full flex items-center justify-center font-bold text-lg ${palette}`;
    avatar.textContent = customer.name.charAt(0).toUpperCase();

    document.getElementById("modalName").textContent = customer.name;
    document.getElementById("modalEmail").textContent = customer.email;
    document.getElementById("modalBookings").textContent = customer.total_bookings;
    document.getElementById("modalSince").textContent = customer.member_since;
    document.getElementById("modalPhone").textContent = customer.phone;

    const recentList = document.getElementById("modalRecentBookings");
    if (customer.recent_bookings.length === 0) {
      recentList.innerHTML = `<li class="py-4 text-center text-slate-400 text-sm">No bookings yet.</li>`;
    } else {
      recentList.innerHTML = customer.recent_bookings.map((b) => `
        <li class="flex items-center justify-between py-2.5 first:pt-0 last:pb-0 text-sm">
          <span class="text-slate-700">${b.restaurant}</span>
          <span class="text-slate-400">${b.date}</span>
        </li>`).join("");
    }

    updateToggleButton(customer.status);
  } catch (err) {
    console.error(err);
    modal.classList.add("hidden");
  }
}

function updateToggleButton(status) {
  const btn = document.getElementById("toggleStatusBtn");
  if (status === "active") {
    btn.textContent = "Suspend account";
    btn.className = "text-sm font-medium px-4 py-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition-colors";
  } else {
    btn.textContent = "Reactivate account";
    btn.className = "text-sm font-medium px-4 py-2 rounded-lg border border-emerald-200 text-emerald-600 hover:bg-emerald-50 transition-colors";
  }
}

function initViewModal() {
  const modal = document.getElementById("viewModal");
  document.getElementById("closeViewModal").addEventListener("click", () => modal.classList.add("hidden"));
  modal.addEventListener("click", (e) => { if (e.target === modal) modal.classList.add("hidden"); });

  document.getElementById("toggleStatusBtn").addEventListener("click", async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/customers/${activeCustomerId}/toggle-status/`, { method: "POST" });
      if (!res.ok) throw new Error("Toggle failed");
      const result = await res.json();
      updateToggleButton(result.status);
      allCustomers = await fetchCustomers();
      renderCustomers(allCustomers);
    } catch (err) {
      console.error(err);
    }
  });
}

async function init() {
  allCustomers = await fetchCustomers();
  renderCustomers(allCustomers);
  initNavSearch();
  initViewModal();
}

document.addEventListener("DOMContentLoaded", init);