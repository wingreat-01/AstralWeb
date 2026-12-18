/**
 * Astral Projection: pre-order registration backend (book + T-shirt)
 * -------------------------------------------------------------------
 * Paste this whole file into a Google Apps Script project that is attached
 * to a Google Sheet (Extensions > Apps Script). Step-by-step instructions
 * are in docs/PREORDER-SETUP.md.
 *
 * This file is NOT part of the website upload. It runs on Google's servers,
 * so visitors can never see it.
 *
 * Each registration is saved as a row in the "Pre-orders" tab. The buyer
 * gets a confirmation email, and you get a notification email.
 */

// ===== SETTINGS: edit these =====
var OWNER_EMAIL = '';            // Where new pre-order alerts go. Leave '' to use the Sheet owner's address.
var BOOK_TITLE  = 'Astral Projection: "Ang Aking Paglalakbay sa Astral"';
var LAUNCH_TEXT = 'December 31, 2026';
var SENDER_NAME = 'Astral Projection';
var BLOCK_DUPLICATE_EMAILS = true; // One registration per email address
// Prices in pesos. Keep in sync with prices / shirtPrice in site/assets/js/config.js.
// Ebook ('Ebook') and bundle ('Hardcover + Ebook') are not offered yet; add them here when they launch.
var PRICES = { 'Hardcover': 699, 'None': 0 };
var SHIRT_PRICE = 399;            // Same price for every design
var SHIRT_SIZES = ['S', 'M', 'L', 'XL', '2XL', '3XL'];
// T-shirt designs: form field prefix -> name. Keep in sync with DESIGNS in site/assets/js/shop.js.
var SHIRT_DESIGNS = { cosmic: 'AP Cosmic', minimalist: 'AP Minimalist', lucid: 'Lucid Reality Check' };
// ================================

var SHEET_NAME = 'Pre-orders';
// Columns are matched by their heading, so new ones are added to the right of an
// existing sheet and earlier rows are never moved or deleted.
var HEADERS = [
  'Reference', 'Submitted At', 'Full Name', 'Email', 'Phone', 'Country',
  'Book Format', 'Book Qty', 'Book Price (PHP)',
  'AP Cosmic Qty', 'AP Cosmic Size', 'AP Minimalist Qty', 'AP Minimalist Size',
  'Lucid Reality Check Qty', 'Lucid Reality Check Size', 'Shirt Price (PHP)',
  'Total (PHP)', 'Shipping Address', 'City / Province', 'Postal Code',
  'Heard About Us', 'Notes', 'Wants Updates', 'Status'
];

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var p = (e && e.parameter) || {};

    // Spam trap: bots fill the hidden "website" field
    if (p.website) return json({ ok: true, ref: 'AP-0000' });

    var name    = clean(p.name, 120);
    var email   = clean(p.email, 160).toLowerCase();
    var format  = clean(p.format, 40);
    var country = clean(p.country, 80);

    var hasBook   = PRICES.hasOwnProperty(format) && format !== 'None';
    var bookQty   = hasBook ? parseInt(p.quantity, 10) : 0;
    // One quantity + size per design, e.g. cosmicQty / cosmicSize
    var shirts = [];
    var shirtQty = 0;
    var shirtsValid = true;
    Object.keys(SHIRT_DESIGNS).forEach(function (key) {
      var q = parseInt(p[key + 'Qty'], 10) || 0;
      var s = q > 0 ? clean(p[key + 'Size'], 5) : '';
      if (q < 0 || q > 10 || (q > 0 && SHIRT_SIZES.indexOf(s) === -1)) shirtsValid = false;
      shirts.push({ key: key, name: SHIRT_DESIGNS[key], qty: q, size: s });
      shirtQty += q;
    });

    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || !PRICES.hasOwnProperty(format) || !country ||
        (hasBook && !(bookQty >= 1 && bookQty <= 10)) || !shirtsValid || (!hasBook && shirtQty === 0)) {
      return json({ ok: false, error: 'Please fill in all required fields.' });
    }
    if (p.consent !== 'Yes') {
      return json({ ok: false, error: 'Consent is required.' });
    }

    lock.waitLock(20000);
    var sheet = getSheet();

    var cols = columnMap(sheet);

    if (BLOCK_DUPLICATE_EMAILS && sheet.getLastRow() > 1) {
      var emails = sheet.getRange(2, cols['Email'] + 1, sheet.getLastRow() - 1, 1).getValues();
      for (var i = 0; i < emails.length; i++) {
        if (String(emails[i][0]).toLowerCase() === email) {
          return json({ ok: false, error: 'This email has already pre-ordered. Check your inbox for your confirmation, or contact us to change your order.' });
        }
      }
    }

    var ref = 'AP-' + ('0000' + sheet.getLastRow()).slice(-4);
    var hasShipping = format.indexOf('Hardcover') !== -1 || shirtQty > 0;
    var bookUnit = PRICES[format];

    var row = {
      ref: ref,
      name: name,
      email: email,
      phone: clean(p.phone, 40),
      country: country,
      format: hasBook ? format : 'No book',
      bookQty: bookQty,
      bookUnit: bookUnit,
      shirts: shirts,
      shirtQty: shirtQty,
      total: bookUnit * bookQty + SHIRT_PRICE * shirtQty,
      address: hasShipping ? clean(p.address, 200) : '',
      city: hasShipping ? clean(p.city, 100) : '',
      zip: hasShipping ? clean(p.zip, 20) : '',
      source: clean(p.source, 60),
      notes: clean(p.notes, 1000),
      updates: p.updates === 'Yes' ? 'Yes' : 'No'
    };

    var values = {
      'Reference': row.ref, 'Submitted At': new Date(), 'Full Name': safe(row.name), 'Email': safe(row.email),
      'Phone': safe(row.phone), 'Country': safe(row.country),
      'Book Format': row.format, 'Book Qty': row.bookQty, 'Book Price (PHP)': hasBook ? bookUnit : '',
      'Shirt Price (PHP)': shirtQty ? SHIRT_PRICE : '', 'Total (PHP)': row.total,
      'Shipping Address': safe(row.address), 'City / Province': safe(row.city), 'Postal Code': safe(row.zip),
      'Heard About Us': safe(row.source), 'Notes': safe(row.notes), 'Wants Updates': row.updates, 'Status': 'Reserved'
    };
    shirts.forEach(function (s) {
      values[s.name + ' Qty'] = s.qty;
      values[s.name + ' Size'] = s.size;
    });
    var out = [];
    for (var h in cols) out[cols[h]] = values.hasOwnProperty(h) ? values[h] : '';
    for (var c = 0; c < out.length; c++) if (out[c] === undefined) out[c] = '';
    sheet.appendRow(out);
    lock.releaseLock();

    sendEmails(row);
    return json({ ok: true, ref: ref });
  } catch (err) {
    console.error(err);
    return json({ ok: false, error: 'Server error. Please try again.' });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

// Lets you open the Web App URL in a browser to confirm it's live.
function doGet() {
  return json({ ok: true, message: 'Pre-order endpoint is running.' });
}

function getSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#ecd49b');
    sheet.setFrozenRows(1);
    return sheet;
  }
  // Existing sheet: add any missing column headings to the right
  var head = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  HEADERS.forEach(function (h) {
    if (head.indexOf(h) === -1) {
      head.push(h);
      sheet.getRange(1, head.length).setValue(h).setFontWeight('bold').setBackground('#ecd49b');
    }
  });
  return sheet;
}

// Heading text -> zero-based column index, for the sheet's current layout
function columnMap(sheet) {
  var head = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var map = {};
  head.forEach(function (h, i) { if (h !== '' && !map.hasOwnProperty(h)) map[h] = i; });
  return map;
}

function itemLines(r) {
  var lines = [];
  if (r.bookQty) lines.push(esc(BOOK_TITLE) + ' (' + esc(r.format) + ') × ' + r.bookQty + ' @ ' + peso(r.bookUnit));
  r.shirts.forEach(function (s) {
    if (s.qty) lines.push(esc(s.name) + ' T-shirt, size ' + esc(s.size) + ' × ' + s.qty + ' @ ' + peso(SHIRT_PRICE));
  });
  return lines;
}

function sendEmails(r) {
  var owner = OWNER_EMAIL || Session.getEffectiveUser().getEmail();
  var shipLine = r.address ? '<p><b>Ship to:</b> ' + esc(r.address) + ', ' + esc(r.city) + ' ' + esc(r.zip) + ', ' + esc(r.country) + '</p>' : '';
  var items = itemLines(r);
  var itemsHtml = '<ul>' + items.map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ul>';

  // Confirmation to the buyer
  try {
    MailApp.sendEmail({
      to: r.email,
      name: SENDER_NAME,
      replyTo: owner,
      subject: 'Your pre-order is reserved (' + r.ref + ')',
      htmlBody:
        '<div style="font-family:Georgia,serif;max-width:560px;margin:auto;color:#222">' +
        '<h2 style="color:#7c6cf0">Your order is reserved ✦</h2>' +
        '<p>Hi ' + esc(r.name.split(' ')[0]) + ',</p>' +
        '<p>Thank you for your pre-order' + (r.bookQty ? ' of <b>' + esc(BOOK_TITLE) + '</b>, launching ' + esc(LAUNCH_TEXT) : '') + '.</p>' +
        '<p><b>Reference:</b> ' + r.ref + '</p>' + itemsHtml +
        '<p><b>Total:</b> ' + peso(r.total) + '</p>' +
        shipLine +
        '<p>No payment has been taken. We will email you before launch to confirm your order and share payment and delivery details.' +
        (r.address ? ' Any shipping fee will be confirmed at that time.' : '') + '</p>' +
        '<p>Just reply to this email if you have any questions.</p>' +
        '<p style="color:#888">Warmly,<br>' + esc(SENDER_NAME) + '</p></div>'
    });
  } catch (err) { console.error('Buyer email failed', err); }

  // Alert to you
  try {
    var summary = [];
    if (r.bookQty) summary.push(r.format + ' x' + r.bookQty);
    r.shirts.forEach(function (s) { if (s.qty) summary.push(s.name + ' ' + s.size + ' x' + s.qty); });
    MailApp.sendEmail({
      to: owner,
      subject: 'New pre-order ' + r.ref + ': ' + r.name + ' (' + summary.join(', ') + ', ' + peso(r.total) + ')',
      htmlBody:
        '<p><b>' + esc(r.name) + '</b> &lt;' + esc(r.email) + '&gt; ' + esc(r.phone) + ' · ' + esc(r.country) + '</p>' +
        itemsHtml + '<p><b>Total: ' + peso(r.total) + '</b></p>' + shipLine +
        (r.notes ? '<p><b>Notes:</b> ' + esc(r.notes) + '</p>' : '') +
        '<p>Heard via: ' + esc(r.source || 'n/a') + ' · Updates: ' + r.updates + '</p>' +
        '<p><a href="' + SpreadsheetApp.getActiveSpreadsheet().getUrl() + '">Open the pre-order sheet</a></p>'
    });
  } catch (err) { console.error('Owner email failed', err); }
}

// ---------- helpers ----------
function peso(n) { return '₱' + Number(n).toLocaleString('en-US'); }
function clean(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max); }
// Stop entries like "=HYPERLINK(...)" from running as spreadsheet formulas
function safe(v) { return /^[=+\-@]/.test(v) ? "'" + v : v; }
function esc(v) {
  return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
