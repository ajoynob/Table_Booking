document.addEventListener("DOMContentLoaded", () => {
  const booking = JSON.parse(localStorage.getItem("tb_pending_booking") || "{}");

  const nameEl = document.getElementById("restaurant-name");
  const cuisineEl = document.getElementById("restaurant-cuisine");
  const locationEl = document.getElementById("restaurant-location");
  const imageEl = document.getElementById("restaurant-image");
  const dateEl = document.getElementById("summary-date");
  const timeEl = document.getElementById("summary-time");
  const guestsEl = document.getElementById("summary-guests");
  const tableEl = document.getElementById("summary-table");

  if (nameEl) nameEl.textContent = booking.restaurantName || "Restaurant";
  if (cuisineEl) cuisineEl.textContent = booking.restaurantCuisine || "";
  if (locationEl) locationEl.textContent = booking.restaurantLocation || "";
  if (imageEl) imageEl.src = booking.restaurantImage || "";
  if (dateEl) dateEl.textContent = booking.date || "";
  if (timeEl) timeEl.textContent = booking.time || "";
  if (guestsEl) guestsEl.textContent = booking.guests || "";
  if (tableEl) tableEl.textContent = `${booking.tableNumber || ""} (${booking.tableType || ""} - ${booking.tableSeats || ""} Seats)`;

  const backBtn = document.getElementById("back-btn");
  if (backBtn) backBtn.addEventListener("click", () => window.history.back());

  const preorderBtn = document.getElementById("preorder-btn");
  if (preorderBtn) {
    preorderBtn.addEventListener("click", () => {
      window.location.href = `food-menu.html?restaurant=${booking.restaurantId}`;
    });
  }

  const confirmBtn = document.getElementById("confirm-btn");
  if (confirmBtn) {
    confirmBtn.addEventListener("click", async () => {
      // ---------- সুরক্ষা চেক: প্রয়োজনীয় ডাটা আছে কিনা আগেই যাচাই ----------
      // পুরনো/অসম্পূর্ণ localStorage ডাটা থাকলে backend-এ পাঠানোর আগেই
      // ধরে ফেলবো, আর স্পষ্ট মেসেজ দিয়ে আগের ধাপে ফিরিয়ে দেবো।
      const missing = [];
      if (!booking.restaurantId) missing.push("restaurant");
      if (!booking.date) missing.push("date");
      if (!booking.time) missing.push("time");
      if (!booking.guests) missing.push("guests");

      if (missing.length > 0) {
        alert(
          "Your booking session data is incomplete (missing: " + missing.join(", ") +
          "). Please start again from the restaurant page."
        );
        window.location.href = "restaurants.html";
        return;
      }

      confirmBtn.disabled = true;
      confirmBtn.textContent = "Confirming...";

      try {
        const payload = {
          restaurant_id: booking.restaurantId,
          table_id: booking.tablePk || null,
          date: booking.date,
          time: booking.time,
          guests: booking.guests,
          charge: 0,
          preordered: false,
        };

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
          window.location.href = "booking-success.html";
        } else {
          console.error("Booking validation error:", result);
          alert("Booking failed: " + JSON.stringify(result));
          confirmBtn.disabled = false;
          confirmBtn.textContent = "Confirm Booking →";
        }
      } catch (err) {
        console.error("Booking error:", err);
        alert("Could not connect to server. Is Django running?");
        confirmBtn.disabled = false;
        confirmBtn.textContent = "Confirm Booking →";
      }
    });
  }
});