/* ============================================================
   TableBook — Shared logic (loaded on almost every page).
   Home-page-only rendering runs only when index.html's own
   elements exist, so this file is safe to include everywhere.
   ============================================================ */

const API_BASE_URL = "http://127.0.0.1:8000/api";

// ---------- HOME-PAGE-ONLY DATA ----------

const cuisines = [
  { id: "burgers", name: "Burgers", count: 24, icon: "🍔" },
  { id: "fried-chicken", name: "Fried Chicken", count: 12, icon: "🍗" },
  { id: "pizza", name: "Pizza", count: 8, icon: "🍕" },
  { id: "biryani", name: "Biryani", count: 15, icon: "🍚" },
  { id: "desserts", name: "Desserts", count: 10, icon: "🍰" },
  { id: "drinks", name: "Drinks", count: 30, icon: "🥤" },
];

const stats = [
  { label: "Restaurants Listed", value: "200+" },
  { label: "Happy Customers", value: "15,000+" },
  { label: "Tables Booked", value: "50,000+" },
  { label: "Average Rating", value: "4.6★" },
];

// ---------- API FETCH ----------

async function fetchRestaurants() {
  try {
    const res = await fetch(`${API_BASE_URL}/restaurants/`);
    if (!res.ok) throw new Error("API error");
    return await res.json();
  } catch (err) {
    console.error("Error fetching restaurants:", err);
    return [];
  }
}

// ---------- RENDER FUNCTIONS (index.html only) ----------

function renderStars(rating) {
  const full = Math.round(rating);
  return "★".repeat(full) + "☆".repeat(5 - full);
}

async function renderRestaurants() {
  const grid = document.getElementById("restaurantGrid");
  if (!grid) return;

  const list = await fetchRestaurants();

  if (list.length === 0) {
    grid.innerHTML = `<p class="col-span-full text-center text-slate-400 py-10">No restaurants available right now.</p>`;
    return;
  }

  grid.innerHTML = list
    .slice(0, 4)
    .map(
      (r) => `
    <article class="border border-slate-100 rounded-xl overflow-hidden hover:shadow-md transition">
      <div class="relative h-36">
        <img src="${r.image}" alt="${r.name}" class="w-full h-full object-cover" />
        ${r.special_offer ? `<span class="badge badge-offer">${r.special_offer}</span>` : ""}
        <span class="badge badge-distance">${r.location_label || ""}</span>
      </div>
      <div class="p-4">
        <div class="flex items-start justify-between">
          <h3 class="font-semibold text-brand-dark">${r.name}</h3>
          <span class="text-xs text-slate-400 whitespace-nowrap">From ৳${r.price_from}</span>
        </div>
        <p class="text-xs text-slate-500 mt-0.5">${r.cuisine}</p>
        <div class="flex items-center gap-1 mt-2 text-xs">
          <span class="stars">${renderStars(r.rating)}</span>
          <span class="text-slate-400">${r.rating} (${Number(r.reviews_count).toLocaleString()} reviews)</span>
        </div>
        <p class="text-xs ${r.available_tables_count > 0 ? 'text-emerald-600' : 'text-red-500'} mt-2 flex items-center gap-1">
          <span class="w-1.5 h-1.5 rounded-full ${r.available_tables_count > 0 ? 'bg-emerald-500' : 'bg-red-500'} inline-block"></span>
          ${r.available_tables_count > 0 ? 'Tables available' : 'Fully booked'}
        </p>
        <div class="flex gap-2 mt-3">
          <button data-id="${r.id}" class="detailsBtn flex-1 py-2 text-xs font-medium border border-slate-200 rounded-lg hover:bg-slate-50 transition">Details</button>
          <button data-id="${r.id}" class="bookNowBtn flex-1 py-2 text-xs font-semibold bg-brand-orange text-white rounded-lg hover:bg-orange-600 transition">Book Now</button>
        </div>
      </div>
    </article>`
    )
    .join("");

  grid.querySelectorAll(".detailsBtn").forEach((btn) =>
    btn.addEventListener("click", () => goToRestaurantDetails(btn.dataset.id))
  );
  grid.querySelectorAll(".bookNowBtn").forEach((btn) =>
    btn.addEventListener("click", () => startBooking(btn.dataset.id))
  );
}

function renderCuisines() {
  const grid = document.getElementById("cuisineGrid");
  if (!grid) return;

  grid.innerHTML = cuisines
    .map(
      (c) => `
    <button data-id="${c.id}" class="cuisineCard flex flex-col items-center gap-2 py-5 border border-slate-100 rounded-xl hover:border-brand-orange hover:shadow-sm transition">
      <span class="text-2xl">${c.icon}</span>
      <span class="text-sm font-medium text-brand-dark">${c.name}</span>
      <span class="text-xs text-slate-400">${c.count} restaurants</span>
    </button>`
    )
    .join("");

  grid.querySelectorAll(".cuisineCard").forEach((btn) =>
    btn.addEventListener("click", () => {
      window.location.href = `pages/restaurants.html?cuisine=${encodeURIComponent(btn.dataset.id)}`;
    })
  );
}

function renderStats() {
  const grid = document.getElementById("statsGrid");
  if (!grid) return;

  grid.innerHTML = stats
    .map(
      (s) => `
    <div>
      <p class="text-3xl font-extrabold">${s.value}</p>
      <p class="text-sm text-white/80 mt-1">${s.label}</p>
    </div>`
    )
    .join("");
}

// ---------- NAVIGATION HELPERS ----------

function goToRestaurantDetails(id) {
  window.location.href = `pages/restaurant-details.html?id=${encodeURIComponent(id)}`;
}

function startBooking(id) {
  window.location.href = `pages/choose-datetime.html?restaurant=${encodeURIComponent(id)}`;
}

// ---------- SEARCH ----------

function handleSearchSubmit(inputEl) {
  const query = inputEl.value.trim();
  const url = query
    ? `pages/restaurants.html?q=${encodeURIComponent(query)}`
    : `pages/restaurants.html`;
  window.location.href = url;
}

// ---------- TOAST ----------

let toastTimer = null;
function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.remove("hidden");
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
    toast.classList.add("hidden");
  }, 2500);
}

// ---------- AUTH MODAL (only pages that have #authModal) ----------

function setupAuthModal() {
  const modal = document.getElementById("authModal");
  if (!modal) return;

  const title = document.getElementById("authModalTitle");
  const closeBtn = document.getElementById("closeAuthModal");
  const form = document.getElementById("authForm");

  function openModal(mode) {
    title.textContent = mode === "login" ? "Log In" : "Register";
    modal.classList.remove("hidden");
    modal.classList.add("flex");
  }
  function closeModal() {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
    form.reset();
  }

  const loginBtn = document.getElementById("openLoginBtn");
  const registerBtn = document.getElementById("openRegisterBtn");
  if (loginBtn) loginBtn.addEventListener("click", () => openModal("login"));
  if (registerBtn) registerBtn.addEventListener("click", () => openModal("register"));
  if (closeBtn) closeBtn.addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });

  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      closeModal();
      showToast(`${title.textContent} successful (demo).`);
    });
  }
}

// ---------- MY BOOKINGS TRACKING (no login yet — track by browser) ----------
// booking confirm হওয়ার পর booking-summary.js / food-menu.js এই ফাংশন কল করে
// booking_id-টা এই ব্রাউজারের "আমার বুকিং" লিস্টে জমা রাখে। bookings.js পরে
// এই লিস্ট দিয়ে backend থেকে আসল ডাটা টেনে আনে।
function addMyBookingId(bookingId) {
  if (!bookingId) return;
  let ids = [];
  try {
    ids = JSON.parse(localStorage.getItem("tb_my_booking_ids") || "[]");
  } catch (e) {
    ids = [];
  }
  if (!ids.includes(bookingId)) {
    ids.push(bookingId);
    localStorage.setItem("tb_my_booking_ids", JSON.stringify(ids));
  }
}

// ---------- SHARED HELPERS (used by other pages' JS too) ----------

function formatTaka(amount) {
  return '৳' + Number(amount).toLocaleString('en-US');
}

function formatDate(isoDate) {
  const d = new Date(isoDate + 'T00:00:00');
  return d.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' });
}

function debounce(fn, delay = 200) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

function downloadTextFile(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ---------- INIT ----------

document.addEventListener("DOMContentLoaded", () => {
  renderRestaurants();
  renderCuisines();
  renderStats();
  setupAuthModal();

  const navForm = document.getElementById("navSearchForm");
  if (navForm) {
    navForm.addEventListener("submit", (e) => {
      e.preventDefault();
      handleSearchSubmit(document.getElementById("navSearchInput"));
    });
  }

  const heroForm = document.getElementById("heroSearchForm");
  if (heroForm) {
    heroForm.addEventListener("submit", (e) => {
      e.preventDefault();
      handleSearchSubmit(document.getElementById("heroSearchInput"));
    });
  }

  const globalSearch = document.getElementById("global-search");
  if (globalSearch) {
    globalSearch.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && globalSearch.value.trim()) {
        localStorage.setItem("tb_search_query", globalSearch.value.trim());
        window.location.href = "restaurants.html";
      }
    });
  }
});