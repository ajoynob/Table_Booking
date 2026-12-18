

function getRestaurantIdFromURL() {
  const params = new URLSearchParams(window.location.search);
  return params.get("restaurant") || "1";
}

// 12-hour AM/PM সময়কে মিনিটে রূপান্তর করার Helper
function parseTimeToMinutes(timeStr) {
  const match = timeStr.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return 0;
  let [_, hours, minutes, period] = match;
  hours = parseInt(hours, 10);
  minutes = parseInt(minutes, 10);
  if (period.toUpperCase() === "PM" && hours !== 12) hours += 12;
  if (period.toUpperCase() === "AM" && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

document.addEventListener("DOMContentLoaded", async () => {
  const resId = getRestaurantIdFromURL();

  const dateInput = document.getElementById("booking-date");
  const timeGrid = document.getElementById("time-grid");
  const guestsCountSpan = document.getElementById("guests-count");
  const guestsMinusBtn = document.getElementById("guests-minus");
  const guestsPlusBtn = document.getElementById("guests-plus");
  const continueBtn = document.getElementById("continue-btn");
  const backBtn = document.getElementById("back-btn");
  const dateError = document.getElementById("date-error");
  const timeError = document.getElementById("time-error");

  let selectedTime = "";
  let currentGuests = 2;

  if (dateInput) {
    const today = new Date().toISOString().split("T")[0];
    dateInput.min = today;
    dateInput.value = today;
  }

  if (guestsMinusBtn && guestsPlusBtn && guestsCountSpan) {
    guestsMinusBtn.addEventListener("click", () => {
      if (currentGuests > 1) { currentGuests--; guestsCountSpan.textContent = currentGuests; }
    });
    guestsPlusBtn.addEventListener("click", () => {
      if (currentGuests < 20) { currentGuests++; guestsCountSpan.textContent = currentGuests; }
    });
  }

  try {
    const response = await fetch(`${API_BASE_URL}/restaurants/${resId}/`);
    const restaurant = await response.json();

    const resNameEl = document.getElementById("restaurant-name");
    const resMetaEl = document.getElementById("restaurant-meta");
    const resImgEl = document.getElementById("restaurant-image");

    if (resNameEl) resNameEl.textContent = restaurant.name;
    if (resMetaEl) resMetaEl.textContent = `${restaurant.cuisine} • ${restaurant.location_label || restaurant.address || ""}`;
    if (resImgEl) resImgEl.src = restaurant.hero_image;

    // ব্যাকএন্ডে স্লট থাকলে ব্যবহার করবে, না থাকলে ডিফোল্ট তালিকা সর্ট করে দেখাবে
    let rawTimeSlots = restaurant.time_slots || ["12:00 PM", "1:00 PM", "2:00 PM", "6:00 PM", "7:00 PM", "8:00 PM", "9:00 PM"];
    
    // সময়গুলোকে ক্রমানুসারে (Ascending Order) সর্টিং করা
    const timeSlots = rawTimeSlots.sort((a, b) => parseTimeToMinutes(a) - parseTimeToMinutes(b));

    if (timeGrid) {
      timeGrid.innerHTML = timeSlots.map(time => `
        <button type="button" data-time="${time}"
          class="time-btn py-3 px-4 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:border-brand hover:text-brand transition text-center">
          ${time}
        </button>`).join("");

      timeGrid.querySelectorAll(".time-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          timeGrid.querySelectorAll(".time-btn").forEach(b => {
            b.classList.remove("bg-brand", "text-white", "border-brand");
            b.classList.add("border-gray-200", "text-gray-700");
          });
          btn.classList.add("bg-brand", "text-white", "border-brand");
          btn.classList.remove("border-gray-200", "text-gray-700");
          selectedTime = btn.dataset.time;
          if (timeError) timeError.classList.add("hidden");
          validateForm();
        });
      });
    }
  } catch (err) {
    console.error("Error loading restaurant:", err);
  }

  function validateForm() {
    const isDateValid = dateInput && dateInput.value !== "";
    const isTimeValid = selectedTime !== "";
    if (isDateValid && isTimeValid) {
      continueBtn.disabled = false;
      continueBtn.classList.remove("bg-brand-light", "cursor-not-allowed");
      continueBtn.classList.add("bg-brand", "hover:bg-brand-dark");
    } else {
      continueBtn.disabled = true;
      continueBtn.classList.add("bg-brand-light", "cursor-not-allowed");
      continueBtn.classList.remove("bg-brand", "hover:bg-brand-dark");
    }
  }

  if (dateInput) {
    dateInput.addEventListener("change", () => {
      if (dateError) dateError.classList.add("hidden");
      validateForm();
    });
  }

  if (continueBtn) {
    continueBtn.addEventListener("click", () => {
      if (!dateInput.value) { if (dateError) dateError.classList.remove("hidden"); return; }
      if (!selectedTime) { if (timeError) timeError.classList.remove("hidden"); return; }

      const tempBooking = { restaurantId: resId, date: dateInput.value, time: selectedTime, guests: currentGuests };
      localStorage.setItem("tb_step2_selection", JSON.stringify(tempBooking));
      window.location.href = `table-selection.html?restaurant=${resId}`;
    });
  }

  if (backBtn) backBtn.addEventListener("click", () => window.history.back());
});