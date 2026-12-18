function loadPendingBooking() {
  const saved = localStorage.getItem("tb_pending_booking");
  return saved ? JSON.parse(saved) : {};
}

function loadPreorderData() {
  const saved = localStorage.getItem("tb_pending_preorder");
  return saved ? JSON.parse(saved) : { items: [], total: 0 };
}

const booking = loadPendingBooking();
const preorder = loadPreorderData();

const PAYMENT_METHODS = [
  { id: "bkash", label: "bKash", icon: "📱" },
  { id: "nagad", label: "Nagad", icon: "💳" },
  { id: "rocket", label: "Rocket", icon: "🚀" },
  { id: "card", label: "Credit/Debit Card", icon: "💳" },
];

let selectedMethod = null;

// ---------- RENDER ----------

function renderOrderTotal() {
  const totalEl = document.getElementById("total-amount");
  const countEl = document.getElementById("item-count");

  if (totalEl) totalEl.textContent = `৳${preorder.total || 0}`;
  if (countEl) {
    const itemCount = (preorder.items || []).reduce((sum, i) => sum + i.qty, 0);
    countEl.textContent = `${itemCount} item(s) pre-ordered`;
  }
}

function renderPaymentMethods() {
  const container = document.getElementById("payment-methods");
  if (!container) return;

  container.innerHTML = PAYMENT_METHODS.map(
    (m) => `
    <button type="button" data-method="${m.id}"
      class="method-btn flex items-center gap-3 px-4 py-3 rounded-xl border-2 border-gray-200 text-left hover:border-brand/50 transition">
      <span class="text-xl">${m.icon}</span>
      <span class="font-medium text-gray-800">${m.label}</span>
    </button>`
  ).join("");

  container.querySelectorAll(".method-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      container.querySelectorAll(".method-btn").forEach((b) => {
        b.classList.remove("border-brand", "bg-brand-faint");
        b.classList.add("border-gray-200");
      });
      btn.classList.remove("border-gray-200");
      btn.classList.add("border-brand", "bg-brand-faint");

      selectedMethod = btn.dataset.method;
      updatePayButtonState();
    });
  });
}

function updatePayButtonState() {
  const payBtn = document.getElementById("pay-btn");
  const label = document.getElementById("pay-btn-label");
  if (!payBtn) return;

  if (selectedMethod) {
    payBtn.disabled = false;
    payBtn.classList.remove("bg-brand-light", "cursor-not-allowed");
    payBtn.classList.add("bg-brand", "hover:bg-brand-dark");
    if (label) label.textContent = `Pay ৳${preorder.total || 0}`;
  } else {
    payBtn.disabled = true;
    payBtn.classList.add("bg-brand-light", "cursor-not-allowed");
    payBtn.classList.remove("bg-brand", "hover:bg-brand-dark");
    if (label) label.textContent = "Select a payment method";
  }
}

// ---------- CONFIRM BOOKING (backend call) ----------

async function confirmBookingToBackend() {
  const missing = [];
  if (!booking.restaurantId) missing.push("restaurant");
  if (!booking.date) missing.push("date");
  if (!booking.time) missing.push("time");
  if (!booking.guests) missing.push("guests");

  if (missing.length > 0) {
    alert("Your booking session data is incomplete (missing: " + missing.join(", ") + "). Please start again.");
    window.location.href = "restaurants.html";
    return;
  }

  const payload = {
    restaurant_id: booking.restaurantId,
    table_id: booking.tablePk || null,
    date: booking.date,
    time: booking.time,
    guests: booking.guests,
    charge: preorder.total || 0,
    preordered: (preorder.items && preorder.items.length > 0),
    preorder_items: (preorder.items || []).map((i) => ({
      id: String(i.id),
      name: i.name,
      price: i.price,
      qty: i.qty,
    })),
    payment_method: selectedMethod,
  };

  try {
    const res = await fetch(`${API_BASE_URL}/bookings/create/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const result = await res.json();

    if (result.success) {
      addMyBookingId(result.booking.bookingId);
      localStorage.setItem("tb_last_confirmed_booking", JSON.stringify(result.booking));
      localStorage.removeItem("tb_pending_booking");
      localStorage.removeItem("tb_pending_preorder");
      window.location.href = "booking-success.html";
    } else {
      console.error("Payment/booking error:", result);
      alert("Payment failed: " + JSON.stringify(result));
    }
  } catch (err) {
    console.error("Booking API Error:", err);
    alert("Could not connect to server. Is Django running?");
  }
}

// ---------- INIT ----------

document.addEventListener("DOMContentLoaded", () => {
  renderOrderTotal();
  renderPaymentMethods();
  updatePayButtonState();

  const payBtn = document.getElementById("pay-btn");
  if (payBtn) {
    payBtn.addEventListener("click", async (e) => {
      e.preventDefault();
      if (!selectedMethod) return;

      payBtn.disabled = true;
      const label = document.getElementById("pay-btn-label");
      if (label) label.textContent = "Processing...";

      await confirmBookingToBackend();
    });
  }

  const backBtn = document.getElementById("back-btn");
  if (backBtn) {
    backBtn.addEventListener("click", () => window.history.back());
  }
});