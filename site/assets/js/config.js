/* ============================================================
   SITE SETTINGS: the only file you normally need to edit
   ============================================================ */
window.ASTRAL_CONFIG = {
  // Google Apps Script Web App URL (see docs/PREORDER-SETUP.md).
  // Leave '' to run the pre-order form in demo mode (saves nothing).
  preorderEndpoint: 'https://script.google.com/macros/s/AKfycbxcMVqhtON3rsj8VqxpfTat5VwHfVywo1bpUWPR1U6Ss3b-b3mKZl_u6CgtKbxAtBdiYQ/exec',

  // Launch date and time (visitor's local time). Drives the countdown.
  launchDate: '2026-12-31T00:00:00',

  // Prices in pesos. Keep in sync with PRICES / SHIRT_PRICE in backend/preorder-backend.gs.
  // Ebook and Hardcover + Ebook bundle are not offered yet. To add them back, see the README.
  prices: { 'Hardcover': 699, 'None': 0 },
  shirtPrice: 399
};
