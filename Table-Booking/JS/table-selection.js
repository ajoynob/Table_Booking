function getRestaurantIdFromURL() {
  const params = new URLSearchParams(window.location.search);
  return params.get("restaurant") || "1";
}

async function loadTableGrid() {
  const resId = getRestaurantIdFromURL();
  const gridContainer = document.getElementById("table-grid");
  const summaryLine = document.getElementById("booking-summary-line");
  const recommendText = document.getElementById("recommend-text");

  const step2Data = JSON.parse(localStorage.getItem("tb_step2_selection")) || {
    date: new Date().toISOString().split("T")[0], time: "7:00 PM", guests: 2,
  };
  const selectedDate = step2Data.date;
  const selectedTime = step2Data.time;
  const requiredGuests = parseInt(step2Data.guests) || 2;

  try {
    const [restaurantRes, tablesRes] = await Promise.all([
      fetch(`${API_BASE_URL}/restaurants/${resId}/`),
      fetch(`${API_BASE_URL}/restaurants/${resId}/tables/?date=${encodeURIComponent(selectedDate)}&time=${encodeURIComponent(selectedTime)}&guests=${requiredGuests}`),
    ]);
    const restaurant = await restaurantRes.json();
    const tablesData = await tablesRes.json();
    let tables = tablesData.tables || [];

    if (summaryLine) {
      summaryLine.textContent = `${restaurant.name} • ${selectedDate} at ${selectedTime} • ${requiredGuests} guests`;
    }

    // ---------- SMART SORT ----------
    // guests সংখ্যার সাথে সবচেয়ে কাছাকাছি seat-count এর available টেবিল সবার
    // আগে দেখাবো (best-fit)। এরপর বাকি available টেবিল (বেশি বড়)। সবশেষে
    // booked/too_small/maintenance — এগুলো নিচে/disabled থাকবে।
    const rank = (t) => {
      if (t.computed_status !== "available") return 1000 + (t.seats || 0);
      const extraSeats = (t.seats || 0) - requiredGuests; // 0 = perfect fit
      return extraSeats;
    };
    tables = [...tables].sort((a, b) => rank(a) - rank(b));

    // সবচেয়ে ভালো ম্যাচ (available তালিকার প্রথমটা) — সেটাকেই "Recommended" ট্যাগ দেব
    const bestMatch = tables.find((t) => t.computed_status === "available");

    if (recommendText) {
      const availableCount = tables.filter((t) => t.computed_status === "available").length;
      if (availableCount > 0 && bestMatch) {
        recommendText.textContent =
          `Table ${bestMatch.table_number} (${bestMatch.seats} seats) is the best match for your ${requiredGuests} guest(s) — we've marked it "Recommended" below.`;
      } else {
        recommendText.textContent = `No tables currently match ${requiredGuests} guest(s) for ${selectedDate} at ${selectedTime}. Try a different date/time on the previous step.`;
      }
    }

    if (!gridContainer) return;

    if (tables.length === 0) {
      gridContainer.innerHTML = "<p class='text-center text-slate-500 col-span-full py-8'>No tables found for this restaurant.</p>";
      return;
    }

    gridContainer.innerHTML = tables.map((table) => {
      const isAvailable = table.computed_status === "available";
      const isRecommended = bestMatch && table.id === bestMatch.id;

      let statusText = "Available";
      let badgeBg = "bg-emerald-100 text-emerald-800";
      if (table.computed_status === "booked") { statusText = "Booked"; badgeBg = "bg-rose-100 text-rose-700"; }
      else if (table.computed_status === "too_small") { statusText = "Too Small"; badgeBg = "bg-amber-100 text-amber-800"; }
      else if (table.computed_status === "maintenance") { statusText = "Maintenance"; badgeBg = "bg-slate-200 text-slate-500"; }
      else if (isRecommended) { statusText = "Recommended"; badgeBg = "bg-brand-faint text-brand-dark"; }

      let cardColor;
      if (!isAvailable) {
        cardColor = "bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-70";
      } else if (isRecommended) {
        cardColor = "bg-brand-faint border-brand/40 text-gray-800 cursor-pointer hover:border-brand shadow-sm";
      } else {
        cardColor = "bg-white border-gray-300 text-gray-700 cursor-pointer hover:border-brand shadow-sm";
      }

      return `
        <div data-table-pk="${table.id}" data-table-number="${table.table_number}" data-type="${table.table_type}"
             data-seats="${table.seats}" data-available="${isAvailable}"
             class="table-card p-4 border rounded-xl flex flex-col items-center justify-between transition ${cardColor}">
          <span class="font-bold text-lg">${table.table_number}</span>
          <span class="text-xs font-medium mt-1">${table.table_type} (${table.seats} Seats)</span>
          <span class="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full mt-2 ${badgeBg}">${statusText}</span>
        </div>`;
    }).join("");

    let selectedTableData = null;
    const continueBtn = document.getElementById("continue-btn");

    gridContainer.querySelectorAll(".table-card").forEach((card) => {
      card.addEventListener("click", () => {
        if (card.dataset.available === "false") return;

        gridContainer.querySelectorAll(".table-card").forEach(c => c.classList.remove("ring-2", "ring-brand", "border-brand"));
        card.classList.add("ring-2", "ring-brand", "border-brand");

        selectedTableData = {
          tablePk: card.dataset.tablePk,
          tableNumber: card.dataset.tableNumber,
          tableType: card.dataset.type,
          tableSeats: card.dataset.seats,
        };

        if (continueBtn) {
          continueBtn.disabled = false;
          continueBtn.classList.remove("bg-brand-light", "cursor-not-allowed");
          continueBtn.classList.add("bg-brand", "hover:bg-brand-dark");
        }
      });
    });

    // Recommended টেবিলটা প্রথমেই অটো-সিলেক্ট করে দিচ্ছি, ইউজার চাইলে অন্যটা বেছে নিতে পারবেন
    if (bestMatch) {
      const recommendedCard = gridContainer.querySelector(`[data-table-pk="${bestMatch.id}"]`);
      if (recommendedCard) recommendedCard.click();
    }

    if (continueBtn) {
      continueBtn.addEventListener("click", (e) => {
        e.preventDefault();
        if (!selectedTableData) { alert("Please select an available table!"); return; }

        const pendingBooking = {
          restaurantId: resId,
          restaurantName: restaurant.name,
          restaurantCuisine: restaurant.cuisine,
          restaurantLocation: restaurant.location_label || restaurant.address || "",
          restaurantImage: restaurant.hero_image,
          tablePk: selectedTableData.tablePk,
          tableNumber: selectedTableData.tableNumber,
          tableType: selectedTableData.tableType,
          tableSeats: selectedTableData.tableSeats,
          date: selectedDate,
          time: selectedTime,
          guests: requiredGuests,
        };

        localStorage.setItem("tb_pending_booking", JSON.stringify(pendingBooking));
        window.location.href = `booking-summary.html?restaurant=${resId}`;
      });
    }

    const backBtn = document.getElementById("back-btn");
    if (backBtn) backBtn.addEventListener("click", () => window.history.back());

  } catch (err) {
    console.error("Error loading tables:", err);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  loadTableGrid();
});