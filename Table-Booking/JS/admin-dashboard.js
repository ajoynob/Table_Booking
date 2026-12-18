// এই পেজে main.js লোড হয় না (দরকার নেই), তাই এখানে নিজের API_BASE_URL।
const API_BASE_URL = "http://127.0.0.1:8000/api";

const PAYMENT_METHOD_ICONS = { bkash: "📱", nagad: "💳", rocket: "🚀", card: "💳" };
const PAYMENT_METHOD_BG = { bkash: "bg-pink-50", nagad: "bg-orange-50", rocket: "bg-purple-50", card: "bg-slate-100" };

async function fetchDashboardStats() {
  try {
    const res = await fetch(`${API_BASE_URL}/admin/dashboard-stats/`);
    if (!res.ok) throw new Error("API error");
    return await res.json();
  } catch (err) {
    console.error("Error loading admin stats:", err);
    return null;
  }
}

async function fetchApprovals() {
  try {
    const res = await fetch(`${API_BASE_URL}/admin/approvals/`);
    if (!res.ok) throw new Error("API error");
    return await res.json();
  } catch (err) {
    console.error("Error loading approvals:", err);
    return [];
  }
}

function renderStats(data) {
  document.getElementById("statRestaurants").textContent = data.total_restaurants;
  document.getElementById("statRestaurantsSub").textContent = `+${data.pending_approval_count} pending approval`;
  document.getElementById("statCustomers").textContent = Number(data.total_customers).toLocaleString();
  document.getElementById("statBookings").textContent = Number(data.total_bookings).toLocaleString();
  document.getElementById("statRevenue").textContent = `৳${Number(data.total_revenue).toLocaleString()}`;
}

async function renderApprovals() {
  const approvals = await fetchApprovals();
  const list = document.getElementById("approvalsList");
  const empty = document.getElementById("noApprovals");
  const badge = document.getElementById("pendingBadge");

  badge.textContent = `${approvals.length} pending`;

  if (approvals.length === 0) {
    list.innerHTML = "";
    empty.classList.remove("hidden");
    return;
  }
  empty.classList.add("hidden");

  list.innerHTML = approvals.map((a) => `
    <div class="flex items-center justify-between py-4 first:pt-0 last:pb-0" data-row="${a.id}">
      <div>
        <p class="font-semibold text-slate-900">${a.name}</p>
        <p class="text-sm text-slate-400 mt-0.5">Owner: ${a.owner_email} &middot; Tables requested: ${a.tables_requested} &middot; Applied: ${a.applied_at.slice(0, 10)}</p>
      </div>
      <div class="flex items-center gap-3">
        <button class="approve-btn bg-brand hover:bg-brand-dark transition-colors text-white text-sm font-medium px-4 py-2 rounded-lg" data-id="${a.id}">Approve</button>
        <button class="reject-btn border border-red-200 text-red-600 hover:bg-red-50 transition-colors text-sm font-medium px-4 py-2 rounded-lg" data-id="${a.id}">Reject</button>
      </div>
    </div>`).join("");

  list.querySelectorAll(".approve-btn").forEach((btn) => btn.addEventListener("click", () => resolveApproval(btn.dataset.id, "approve")));
  list.querySelectorAll(".reject-btn").forEach((btn) => btn.addEventListener("click", () => resolveApproval(btn.dataset.id, "reject")));
}

async function resolveApproval(id, action) {
  const row = document.querySelector(`[data-row="${id}"]`);
  try {
    const res = await fetch(`${API_BASE_URL}/admin/approvals/${id}/${action}/`, { method: "POST" });
    if (!res.ok) throw new Error("API error");

    if (row) {
      row.classList.add("fade-out");
      setTimeout(async () => {
        await renderApprovals();
        const stats = await fetchDashboardStats();
        if (stats) renderStats(stats);
      }, 300);
    }
  } catch (err) {
    console.error(err);
    alert("Could not process this application. Is Django running?");
  }
}

function renderBookingReports(report) {
  const container = document.getElementById("bookingReports");
  const rows = [
    { label: "Total Bookings", value: report.total },
    { label: "Confirmed", value: report.confirmed },
    { label: "Cancelled", value: report.cancelled },
    { label: "Pending", value: report.pending },
  ];
  const max = Math.max(1, ...rows.map((r) => r.value));

  container.innerHTML = rows.map((r) => `
    <div>
      <div class="flex items-center justify-between mb-1.5 text-sm">
        <span class="text-slate-600">${r.label}</span>
        <span class="font-bold text-slate-900">${r.value}</span>
      </div>
      <div class="bar-track"><div class="bar-fill" style="width:${(r.value / max) * 100}%"></div></div>
    </div>`).join("");
}

function renderPaymentMonitoring(paymentSummary) {
  const list = document.getElementById("paymentList");
  const empty = document.getElementById("noPayments");

  if (paymentSummary.length === 0) {
    list.innerHTML = "";
    empty.classList.remove("hidden");
    return;
  }
  empty.classList.add("hidden");

  list.innerHTML = paymentSummary.map((p) => `
    <li class="flex items-center justify-between py-3.5 first:pt-0 last:pb-0">
      <div class="flex items-center gap-3">
        <span class="w-9 h-9 rounded-lg ${PAYMENT_METHOD_BG[p.method] || 'bg-slate-100'} flex items-center justify-center text-lg">${PAYMENT_METHOD_ICONS[p.method] || '💳'}</span>
        <div>
          <p class="font-semibold text-slate-900 text-sm capitalize">${p.method}</p>
          <p class="text-xs text-slate-400">${p.transactions} transactions</p>
        </div>
      </div>
      <span class="font-bold text-slate-900 text-sm">৳${Number(p.amount).toLocaleString()}</span>
    </li>`).join("");
}

function initNavSearch() {
  const input = document.getElementById("navSearch");
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && input.value.trim()) {
      window.location.href = `../restaurants.html?q=${encodeURIComponent(input.value.trim())}`;
    }
  });
}

async function init() {
  const stats = await fetchDashboardStats();
  if (stats) {
    renderStats(stats);
    renderBookingReports(stats.booking_report);
    renderPaymentMonitoring(stats.payment_summary);
  }
  await renderApprovals();
  initNavSearch();
}

document.addEventListener("DOMContentLoaded", init);