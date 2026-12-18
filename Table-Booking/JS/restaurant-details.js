function getRestaurantIdFromURL() {
  const params = new URLSearchParams(window.location.search);
  return params.get("id") || params.get("restaurant") || "1";
}

function renderStars(rating) {
  const full = Math.round(rating);
  return "★".repeat(full) + "☆".repeat(5 - full);
}

async function loadRestaurantDetails() {
  const resId = getRestaurantIdFromURL();

  try {
    const response = await fetch(`${API_BASE_URL}/restaurants/${resId}/`);
    if (!response.ok) throw new Error("Restaurant not found");
    const r = await response.json();

    document.title = `${r.name} - TableBook`;

    document.getElementById("restaurant-name").textContent = r.name;
    document.getElementById("restaurant-sub").textContent = r.cuisine;
    document.getElementById("restaurant-stars").textContent = renderStars(r.rating);
    document.getElementById("restaurant-rating").textContent = r.rating;
    document.getElementById("restaurant-reviews").textContent = `(${r.reviews_count} reviews)`;
    document.getElementById("restaurant-distance").textContent = r.location_label || "";
    document.getElementById("restaurant-price").textContent = `From ৳${r.price_from}`;
    document.getElementById("restaurant-description").textContent = r.description;

    document.getElementById("restaurant-hours").textContent = r.hours || "Not specified";
    document.getElementById("restaurant-phone").textContent = r.phone || "Not specified";
    document.getElementById("restaurant-tables").textContent = `${r.available_tables_count} of ${r.total_tables} available`;

    document.getElementById("hero-image").src = r.hero_image;
    document.getElementById("hero-image").alt = r.name;
    document.getElementById("side-image").src = r.side_image || r.hero_image;
    document.getElementById("side-image").alt = r.name;

    document.getElementById("sidebar-tables-available").textContent =
      r.available_tables_count > 0
        ? `${r.available_tables_count} tables available now`
        : "Fully booked — try another time";

    renderMenu(r.menu_items);
    renderFacilities(r.facilities);
    renderReviews(r.reviews);

    document.getElementById("book-table-btn").addEventListener("click", () => {
      window.location.href = `choose-datetime.html?restaurant=${r.id}`;
    });

    initMenuSearch(r.menu_items);
    localStorage.setItem("tb_current_restaurant", JSON.stringify(r));
  } catch (err) {
    console.error("Error loading restaurant details:", err);
    document.getElementById("restaurant-name").textContent = "Restaurant not found";
  }
}

function renderMenu(items) {
  const grid = document.getElementById("menu-grid");
  if (!items || items.length === 0) {
    grid.innerHTML = `<p class="text-sm text-gray-400 col-span-full">No menu items added yet.</p>`;
    return;
  }
  grid.innerHTML = items
    .map(
      (m) => `
    <div class="flex items-center gap-3 border border-gray-100 rounded-lg p-3">
      <img src="${m.image || 'https://via.placeholder.com/64'}" alt="${m.name}" class="w-14 h-14 rounded-lg object-cover bg-gray-100 shrink-0" />
      <div class="min-w-0">
        <p class="text-sm font-medium text-gray-900 truncate">${m.name}</p>
        <p class="text-xs text-gray-400">${m.category}</p>
        <p class="text-sm font-semibold text-orange-500 mt-0.5">৳${m.price}</p>
      </div>
    </div>`
    )
    .join("");
}

function initMenuSearch(items) {
  const input = document.getElementById("menu-search-input");
  if (!input) return;
  input.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase();
    const filtered = items.filter((m) => m.name.toLowerCase().includes(q));
    renderMenu(filtered);
  });
}

function renderFacilities(facilities) {
  const grid = document.getElementById("facilities-grid");
  if (!facilities || facilities.length === 0) {
    grid.innerHTML = `<p class="text-sm text-gray-400 col-span-full">No facility info added yet.</p>`;
    return;
  }
  grid.innerHTML = facilities
    .map(
      (f) => `
    <div class="flex items-center gap-2 border border-gray-100 rounded-lg p-3 text-sm text-gray-700">
      <span>${f.icon || "✅"}</span> ${f.name}
    </div>`
    )
    .join("");
}

function renderReviews(reviews) {
  const list = document.getElementById("reviews-list");
  if (!reviews || reviews.length === 0) {
    list.innerHTML = `<p class="text-sm text-gray-400">No reviews yet.</p>`;
    return;
  }
  list.innerHTML = reviews
    .map(
      (rv) => `
    <div class="border-b border-gray-100 py-3 last:border-0">
      <div class="flex items-center justify-between">
        <p class="text-sm font-medium text-gray-900">${rv.reviewer_name}</p>
        <span class="text-amber-500 text-sm">${renderStars(rv.rating)}</span>
      </div>
      <p class="text-sm text-gray-500 mt-1">${rv.comment}</p>
    </div>`
    )
    .join("");
}

// ---------- TABS ----------
function initTabs() {
  const buttons = document.querySelectorAll("[data-tab]");
  const panels = document.querySelectorAll("[data-panel]");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      buttons.forEach((b) => {
        b.classList.remove("text-orange-500", "border-orange-500");
        b.classList.add("text-gray-500", "border-transparent");
      });
      btn.classList.remove("text-gray-500", "border-transparent");
      btn.classList.add("text-orange-500", "border-orange-500");

      panels.forEach((p) => p.classList.add("hidden"));
      document.querySelector(`[data-panel="${btn.dataset.tab}"]`).classList.remove("hidden");
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  loadRestaurantDetails();
  initTabs();
});