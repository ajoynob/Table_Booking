const state = {
  search: "",
  minRating: 0,
  maxPrice: 0,
  sortBy: "rating",
  offersOnly: false,
};

async function fetchRestaurantsFromAPI() {
  try {
    const params = new URLSearchParams();
    if (state.search) params.set("q", state.search);
    if (state.minRating) params.set("minRating", state.minRating);
    if (state.maxPrice) params.set("maxPrice", state.maxPrice);
    if (state.sortBy) params.set("sortBy", state.sortBy);
    if (state.offersOnly) params.set("offersOnly", "true");

    const response = await fetch(`${API_BASE_URL}/restaurants/?${params.toString()}`);
    if (!response.ok) throw new Error("API error");
    return await response.json();
  } catch (err) {
    console.error("Error fetching restaurants from backend:", err);
    return [];
  }
}

async function renderRestaurantGrid() {
  const grid = document.getElementById("restaurantGrid");
  const emptyState = document.getElementById("emptyState");
  const resultsCount = document.getElementById("resultsCount");

  const list = await fetchRestaurantsFromAPI();

  if (resultsCount) resultsCount.textContent = `${list.length} restaurant(s) found`;

  if (list.length === 0) {
    if (grid) grid.innerHTML = "";
    if (emptyState) emptyState.classList.remove("hidden");
    return;
  }
  if (emptyState) emptyState.classList.add("hidden");

  if (grid) {
    grid.innerHTML = list
      .map((r) => `
      <article class="border border-slate-100 rounded-xl overflow-hidden bg-white hover:shadow-md transition">
        <div class="relative h-40">
          <img src="${r.image}" alt="${r.name}" class="w-full h-full object-cover" />
          ${r.special_offer ? `<span class="badge badge-offer">${r.special_offer}</span>` : ""}
        </div>
        <div class="p-4">
          <div class="flex items-start justify-between">
            <h3 class="font-semibold text-brand-dark">${r.name}</h3>
            <span class="text-xs text-slate-400 whitespace-nowrap">From ৳${r.price_from}</span>
          </div>
          <p class="text-xs text-slate-500 mt-0.5">${r.cuisine}</p>
          <div class="flex items-center gap-1 mt-2 text-xs">
            <span class="text-amber-500">★ ${r.rating}</span>
            <span class="text-slate-400">(${r.reviews_count} reviews)</span>
          </div>
          <div class="flex gap-2 mt-3">
            <button data-id="${r.id}" class="detailsBtn flex-1 py-2 text-xs font-medium border border-slate-200 rounded-lg hover:bg-slate-50 transition">Details</button>
            <button data-id="${r.id}" class="bookNowBtn flex-1 py-2 text-xs font-semibold rounded-lg bg-orange-500 text-white hover:bg-orange-600 transition">Book Now</button>
          </div>
        </div>
      </article>`)
      .join("");

    grid.querySelectorAll(".detailsBtn").forEach((btn) =>
      btn.addEventListener("click", () => {
        window.location.href = `restaurant-details.html?id=${encodeURIComponent(btn.dataset.id)}`;
      })
    );
    grid.querySelectorAll(".bookNowBtn").forEach((btn) =>
      btn.addEventListener("click", () => {
        window.location.href = `choose-datetime.html?restaurant=${encodeURIComponent(btn.dataset.id)}`;
      })
    );
  }
}

// ---------- FILTER SIDEBAR WIRING ----------

function initFilters() {
  document.querySelectorAll('input[name="sortBy"]').forEach((el) =>
    el.addEventListener("change", (e) => { state.sortBy = e.target.value; renderRestaurantGrid(); })
  );
  document.querySelectorAll('input[name="minRating"]').forEach((el) =>
    el.addEventListener("change", (e) => { state.minRating = e.target.value; renderRestaurantGrid(); })
  );
  document.querySelectorAll('input[name="maxPrice"]').forEach((el) =>
    el.addEventListener("change", (e) => { state.maxPrice = e.target.value; renderRestaurantGrid(); })
  );

  const offersCheckbox = document.getElementById("specialOffersOnly");
  if (offersCheckbox) {
    offersCheckbox.addEventListener("change", (e) => {
      state.offersOnly = e.target.checked;
      renderRestaurantGrid();
    });
  }

  const clearBtn = document.getElementById("clearFiltersBtn");
  const emptyClearBtn = document.getElementById("emptyStateClearBtn");
  const resetFilters = () => {
    state.search = ""; state.minRating = 0; state.maxPrice = 0; state.sortBy = "rating"; state.offersOnly = false;
    document.querySelector('input[name="sortBy"][value="rating"]').checked = true;
    document.querySelector('input[name="minRating"][value="0"]').checked = true;
    document.querySelector('input[name="maxPrice"][value="0"]').checked = true;
    if (offersCheckbox) offersCheckbox.checked = false;
    const navInput = document.getElementById("navSearchInput");
    if (navInput) navInput.value = "";
    renderRestaurantGrid();
  };
  if (clearBtn) clearBtn.addEventListener("click", resetFilters);
  if (emptyClearBtn) emptyClearBtn.addEventListener("click", resetFilters);

  const navSearchInput = document.getElementById("navSearchInput");
  if (navSearchInput) {
    const urlParams = new URLSearchParams(window.location.search);
    const initialQuery = urlParams.get("q") || localStorage.getItem("tb_search_query") || "";
    if (initialQuery) {
      navSearchInput.value = initialQuery;
      state.search = initialQuery;
      localStorage.removeItem("tb_search_query");
    }
    navSearchInput.addEventListener("input", debounce((e) => {
      state.search = e.target.value.trim();
      renderRestaurantGrid();
    }, 250));
  }
}

document.addEventListener("DOMContentLoaded", () => {
  initFilters();
  renderRestaurantGrid();
});