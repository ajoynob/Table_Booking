let bookings = [];
let activeTab = "upcoming";
let searchQuery = "";
let pendingCancelId = null;

function getMyBookingIds() {
  try {
    return JSON.parse(localStorage.getItem("tb_my_booking_ids") || "[]");
  } catch (e) {
    return [];
  }
}

async function fetchMyBookings() {
  const ids = getMyBookingIds();
  if (ids.length === 0) return [];

  try {
    const res = await fetch(`${API_BASE_URL}/bookings/mine/?ids=${encodeURIComponent(ids.join(","))}`);
    if (!res.ok) throw new Error("API error");
    const data = await res.json();
    // backend ফিল্ড নাম -> frontend-এর পুরনো নাম ম্যাপ করছি যাতে render লজিক না বদলাতে হয়
    return data.map((b) => ({
      id: b.ref,
      ref: b.ref,
      restaurant: b.restaurant_name,
      cuisine: b.cuisine,
      status: b.status,
      date: b.date,
      time: b.time,
      table: b.table_label,
      guests: b.guests,
      payment: b.payment_label,
    }));
  } catch (err) {
    console.error("Error fetching bookings:", err);
    return [];
  }
}

const STATUS_STYLES = {
  upcoming: "bg-green-50 text-green-700",
  completed: "bg-blue-50 text-blue-700",
  cancelled: "bg-red-50 text-red-600",
};

function matchesSearch(booking) {
  if (!searchQuery) return true;
  const q = searchQuery.toLowerCase();
  return (
    booking.restaurant.toLowerCase().includes(q) ||
    booking.cuisine.toLowerCase().includes(q)
  );
}

function getFiltered(status) {
  return bookings.filter((b) => b.status === status && matchesSearch(b));
}

function updateTabCounts() {
  document.getElementById("count-upcoming").textContent = bookings.filter((b) => b.status === "upcoming").length;
  document.getElementById("count-completed").textContent = bookings.filter((b) => b.status === "completed").length;
  document.getElementById("count-cancelled").textContent = bookings.filter((b) => b.status === "cancelled").length;
}

function bookingCardHTML(booking) {
  const statusClass = STATUS_STYLES[booking.status] || "bg-gray-100 text-gray-600";

  let actionsHTML = "";
  if (booking.status === "upcoming") {
    actionsHTML = `
      <button type="button" data-action="download" data-id="${booking.id}"
        class="w-full sm:w-36 px-4 py-2 rounded-lg border border-gray-200 text-gray-700 text-sm font-medium hover:bg-gray-50 transition-colors">
        Download Slip
      </button>
      <button type="button" data-action="cancel" data-id="${booking.id}"
        class="w-full sm:w-36 px-4 py-2 rounded-lg border border-red-200 text-red-600 text-sm font-medium hover:bg-red-50 transition-colors">
        Cancel
      </button>`;
  } else {
    actionsHTML = `
      <button type="button" data-action="download" data-id="${booking.id}"
        class="w-full sm:w-36 px-4 py-2 rounded-lg border border-gray-200 text-gray-700 text-sm font-medium hover:bg-gray-50 transition-colors">
        Download Slip
      </button>
      <button type="button" data-action="rebook" data-id="${booking.id}"
        class="w-full sm:w-36 px-4 py-2 rounded-lg bg-orange-50 text-orange-600 text-sm font-medium hover:bg-orange-100 transition-colors">
        Book Again
      </button>`;
  }

  return `
    <div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-6" data-booking-card="${booking.id}">
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-2 flex-wrap">
          <h3 class="text-lg font-semibold text-gray-900">${booking.restaurant}</h3>
          <span class="text-xs font-medium px-2 py-0.5 rounded-full ${statusClass}">${booking.status}</span>
        </div>
        <p class="booking-ref text-sm text-gray-400 mt-0.5">${booking.ref}</p>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-3 mt-4">
          <div>
            <p class="text-xs text-gray-400">Date</p>
            <p class="text-sm font-medium text-gray-900 mt-0.5">${booking.date}</p>
          </div>
          <div>
            <p class="text-xs text-gray-400">Time</p>
            <p class="text-sm font-medium text-gray-900 mt-0.5">${booking.time}</p>
          </div>
          <div>
            <p class="text-xs text-gray-400">Table</p>
            <p class="text-sm font-medium text-gray-900 mt-0.5">${booking.table}</p>
          </div>
          <div>
            <p class="text-xs text-gray-400">Guests</p>
            <p class="text-sm font-medium text-gray-900 mt-0.5">${booking.guests}</p>
          </div>
        </div>

        <div class="mt-3 pt-3 border-t border-gray-100">
          <p class="text-sm text-gray-500">Payment: <span class="font-medium text-gray-900">${booking.payment}</span></p>
        </div>
      </div>

      <div class="flex sm:flex-col gap-2 sm:w-36 shrink-0">
        ${actionsHTML}
      </div>
    </div>`;
}

function emptyStateHTML() {
  const hasAnyBookings = getMyBookingIds().length > 0;
  let message;
  if (searchQuery) {
    message = `No ${activeTab} bookings match "${searchQuery}".`;
  } else if (!hasAnyBookings) {
    message = `You haven't made any bookings yet.`;
  } else {
    message = `You don't have any ${activeTab} bookings yet.`;
  }
  return `
    <div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center">
      <div class="mx-auto w-12 h-12 rounded-full bg-gray-50 flex items-center justify-center mb-4">
        <svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
          <path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      </div>
      <p class="text-gray-500 text-sm">${message}</p>
      <a href="restaurants.html" class="inline-block mt-4 text-sm font-medium text-orange-600 hover:text-orange-700">Browse restaurants →</a>
    </div>`;
}

function render() {
  const list = getFiltered(activeTab);
  const container = document.getElementById("bookings-list");
  container.innerHTML = list.length
    ? list.map(bookingCardHTML).join('<div class="h-4"></div>')
    : emptyStateHTML();
  updateTabCounts();
}

function setActiveTab(tab) {
  activeTab = tab;
  document.querySelectorAll("[data-tab]").forEach((btn) => {
    const isActive = btn.dataset.tab === tab;
    btn.classList.toggle("text-orange-600", isActive);
    btn.classList.toggle("border-orange-600", isActive);
    btn.classList.toggle("font-medium", isActive);
    btn.classList.toggle("text-gray-500", !isActive);
    btn.classList.toggle("border-transparent", !isActive);
  });
  render();
}

function openCancelModal(id) {
  pendingCancelId = id;
  const booking = bookings.find((b) => b.id === id);
  document.getElementById("cancel-modal-restaurant").textContent = booking.restaurant;
  document.getElementById("cancel-modal-ref").textContent = booking.ref;
  document.getElementById("cancel-modal").classList.remove("hidden");
}

function closeCancelModal() {
  pendingCancelId = null;
  document.getElementById("cancel-modal").classList.add("hidden");
}

async function confirmCancel() {
  if (!pendingCancelId) return;
  const confirmBtn = document.getElementById("cancel-modal-confirm");
  confirmBtn.disabled = true;
  confirmBtn.textContent = "Cancelling...";

  try {
    const res = await fetch(`${API_BASE_URL}/bookings/cancel/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ booking_id: pendingCancelId }),
    });
    const result = await res.json();

    if (result.success) {
      const booking = bookings.find((b) => b.id === pendingCancelId);
      if (booking) booking.status = "cancelled";
      closeCancelModal();
      setActiveTab("cancelled");
    } else {
      alert("Could not cancel booking. Please try again.");
    }
  } catch (err) {
    console.error("Cancel error:", err);
    alert("Could not connect to server. Is Django running?");
  } finally {
    confirmBtn.disabled = false;
    confirmBtn.textContent = "Cancel Booking";
  }
}

function handleDownload(id) {
  const b = bookings.find((x) => x.id === id);
  if (!b) return;
  const slip = [
    "TABLEBOOK — RESERVATION SLIP",
    "================================",
    `Booking Ref : ${b.ref}`,
    `Restaurant  : ${b.restaurant}`,
    `Status      : ${b.status}`,
    `Date        : ${b.date}`,
    `Time        : ${b.time}`,
    `Table       : ${b.table}`,
    `Guests      : ${b.guests}`,
    `Payment     : ${b.payment}`,
    "================================",
    "Thank you for booking with TableBook.",
  ].join("\n");
  downloadTextFile(`${b.ref}-slip.txt`, slip);
}

function initSearchFromNav() {
  const input = document.getElementById("nav-search");
  if (!input) return;
  input.addEventListener(
    "input",
    debounce((e) => {
      searchQuery = e.target.value.trim();
      render();
    }, 150)
  );
}

async function init() {
  bookings = await fetchMyBookings();
  render();
  initSearchFromNav();

  document.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => setActiveTab(btn.dataset.tab));
  });

  document.getElementById("bookings-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const { action, id } = btn.dataset;
    if (action === "download") handleDownload(id);
    if (action === "cancel") openCancelModal(id);
    if (action === "rebook") window.location.href = "restaurants.html";
  });

  document.getElementById("cancel-modal-close").addEventListener("click", closeCancelModal);
  document.getElementById("cancel-modal-keep").addEventListener("click", closeCancelModal);
  document.getElementById("cancel-modal-confirm").addEventListener("click", confirmCancel);
  document.getElementById("cancel-modal").addEventListener("click", (e) => {
    if (e.target.id === "cancel-modal") closeCancelModal();
  });

  document.getElementById("new-booking-btn").addEventListener("click", () => {
    window.location.href = "restaurants.html";
  });
}

document.addEventListener("DOMContentLoaded", init);