# Astral Projection website

```
Astral Projection web/
├── site/                     ← UPLOAD THIS FOLDER'S CONTENTS to your hosting
│   ├── index.html            page content and structure
│   └── assets/
│       ├── css/styles.css    all styling
│       ├── js/config.js      ★ settings: form URL, launch date, prices
│       ├── js/main.js        navigation, newsletter, animations, star field
│       ├── js/shop.js        countdown, pre-order form, merch
│       └── images/           photos (T-shirt, later: book cover, author…)
├── backend/
│   └── preorder-backend.gs   Google Apps Script (runs on Google, never uploaded)
└── docs/
    └── PREORDER-SETUP.md     how to connect the form to Google Sheets
```

## Common edits
| To change…                          | Edit                                                  |
|-------------------------------------|-------------------------------------------------------|
| Book or shirt price                 | `site/assets/js/config.js` **and** `backend/preorder-backend.gs` (then redeploy the script) |
| Launch date / countdown             | `site/assets/js/config.js`                            |
| Text, sections, images on the page  | `site/index.html`                                     |
| Colors, fonts, spacing              | `site/assets/css/styles.css`                          |
| Emails sent to buyers, Sheet columns| `backend/preorder-backend.gs` (then redeploy)         |

## Adding the Ebook later
The pre-order form currently offers **Hardcover** and **No book (T-shirt only)**. When the ebook is ready:
1. In `site/index.html`, add a format option next to the Hardcover one:
   ```html
   <label class="format-option"><input type="radio" name="format" value="Ebook"><span>Ebook<small><b data-price-for="Ebook">₱0</b> · Instant download</small></span></label>
   ```
   Do the same with `value="Hardcover + Ebook"` for a bundle.
2. Add the price to `prices` in `site/assets/js/config.js`, for example `'Ebook': 399`.
3. Add the same price to `PRICES` in `backend/preorder-backend.gs`, then redeploy the script as a new version.

## What visitors can and can't see
Everything inside `site/` is downloaded by the visitor's browser, so anyone can view it
with F12 / View Source. That is true of every website. Never put passwords, API keys
or private data in these files.

`backend/` and `docs/` are not uploaded, so visitors can't see them. The order logic, price
checks, your Sheet and your email address stay on Google's side.
