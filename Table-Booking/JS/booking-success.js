// booking-success.js — logic for pages/booking-success.html
// Final step of the booking flow, reached after confirmation (with or
// without a paid pre-order).

const PAYMENT_METHOD_LABELS = {
  bkash: "bkash",
  nagad: "nagad",
  rocket: "rocket",
  card: "card",
};

const DEFAULT_CONFIRMED = {
  bookingId: "BK-51067004",
  restaurantName: "Burgerology",
  date: "2026-07-22",
  time: "6:00 PM",
  guests: 2,
  tableId: "T03",
  tableType: "Indoor",
  tableSeats: 4,
  charge: 660,
  preordered: true,
  paymentMethod: "bkash",
};

function loadConfirmed() {
  const saved = localStorage.getItem("tb_last_confirmed_booking");
  if (!saved) return { ...DEFAULT_CONFIRMED };
  try {
    return { ...DEFAULT_CONFIRMED, ...JSON.parse(saved) };
  } catch (e) {
    return { ...DEFAULT_CONFIRMED };
  }
}

const booking = loadConfirmed();

// ---------- Elements ----------
const els = {
  bookingId: document.getElementById("booking-id"),
  restaurant: document.getElementById("detail-restaurant"),
  date: document.getElementById("detail-date"),
  time: document.getElementById("detail-time"),
  guests: document.getElementById("detail-guests"),
  table: document.getElementById("detail-table"),
  payment: document.getElementById("detail-payment"),
  qr: document.getElementById("qr-code"),
  qrCaption: document.getElementById("qr-caption"),
  downloadBtn: document.getElementById("download-btn"),
  printBtn: document.getElementById("print-btn"),
  pdfBtn: document.getElementById("pdf-btn"),
  myBookingsBtn: document.getElementById("my-bookings-btn"),
  homeBtn: document.getElementById("home-btn"),
};

// ---------- Render ----------
function paymentStatusText() {
  if (booking.preordered && booking.charge > 0) {
    const method = PAYMENT_METHOD_LABELS[booking.paymentMethod] || booking.paymentMethod || "card";
    return `Paid \u09F3${booking.charge} via ${method}`;
  }
  return "Free \u2014 no payment required";
}

function render() {
  els.bookingId.textContent = booking.bookingId;
  els.restaurant.textContent = booking.restaurantName;
  els.date.textContent = booking.date;
  els.time.textContent = booking.time;
  els.guests.textContent = `${booking.guests}`;
  els.table.textContent = `${booking.tableId} \u2014 ${booking.tableType}, ${booking.tableSeats} seats`;
  els.payment.textContent = paymentStatusText();
  els.qrCaption.textContent = booking.bookingId;
  renderQr(booking.bookingId);
}

// ---------- Decorative QR-style pattern ----------
// Not a real scannable code (no backend to verify against yet) — a
// deterministic pixel pattern derived from the booking ID so each
// booking gets a distinct-looking "code" to show at the restaurant.
function renderQr(seedText) {
  els.qr.innerHTML = "";
  let seed = 0;
  for (let i = 0; i < seedText.length; i++) {
    seed = (seed * 31 + seedText.charCodeAt(i)) >>> 0;
  }
  const size = 7;
  for (let i = 0; i < size * size; i++) {
    seed = (seed * 1103515245 + 12345) >>> 0;
    const on = (seed >>> 16) % 100 < 45 || isFinderCell(i, size);
    const cell = document.createElement("div");
    cell.className = `rounded-[2px] ${on ? "bg-white" : "bg-transparent"}`;
    els.qr.appendChild(cell);
  }
}

// Force the three corner "finder pattern" blocks on, like a real QR code.
function isFinderCell(index, size) {
  const row = Math.floor(index / size);
  const col = index % size;
  const inCorner = (r, c) => r < 3 && c < 3;
  return (
    inCorner(row, col) ||
    inCorner(row, size - 1 - col) ||
    inCorner(size - 1 - row, col)
  );
}

// ---------- Actions ----------
function buildSlipText() {
  return [
    "TABLEBOOK — BOOKING SLIP",
    "==========================",
    `Booking ID: ${booking.bookingId}`,
    "",
    "BOOKING DETAILS",
    `Restaurant: ${booking.restaurantName}`,
    `Date: ${booking.date}`,
    `Time: ${booking.time}`,
    `Guests: ${booking.guests}`,
    `Table: ${booking.tableId} \u2014 ${booking.tableType}, ${booking.tableSeats} seats`,
    `Payment Status: ${paymentStatusText()}`,
    "",
    "Please present this slip or the booking ID at the restaurant.",
  ].join("\n");
}

els.downloadBtn.addEventListener("click", () => {
  const blob = new Blob([buildSlipText()], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${booking.bookingId}-slip.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
});

// Print and Save-as-PDF both hand off to the browser's print dialog —
// choosing "Save as PDF" there is the standard way a frontend-only page
// lets someone export a PDF without a server or PDF library.
els.printBtn.addEventListener("click", () => window.print());
els.pdfBtn.addEventListener("click", () => window.print());

els.myBookingsBtn.addEventListener("click", () => {
  window.location.href = "bookings.html";
});

els.homeBtn.addEventListener("click", () => {
  window.location.href = "../index.html";
});

// ---------- Init ----------
render();