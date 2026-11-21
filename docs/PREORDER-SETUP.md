# Pre-order setup (about 10 minutes, free)

Every pre-order from your website will be saved to a Google Sheet you own. The buyer gets a confirmation email, and you get an alert for each new pre-order.

## 1. Create the Google Sheet
1. Go to https://sheets.new and name the sheet something like **Astral Book Pre-orders**.
2. In the menu, open **Extensions > Apps Script**.

## 2. Add the backend code
1. Delete everything in the `Code.gs` editor.
2. Open `backend/preorder-backend.gs`, copy all of it, and paste it into the editor.
3. Optional: in the **SETTINGS** block at the top, set `OWNER_EMAIL` to the address that should get new-order alerts. If you leave it empty, alerts go to your Google account.
4. Click **Save** (the disk icon).

## 3. Deploy it as a Web App
1. Click **Deploy > New deployment**.
2. Click the gear icon next to "Select type" and choose **Web app**.
3. Set:
   - **Execute as:** Me
   - **Who has access:** Anyone
4. Click **Deploy**, then **Authorize access**. Pick your Google account. If you see "Google hasn't verified this app", click **Advanced > Go to (project name)**, then **Allow**. You see this warning because the script is your own and hasn't gone through Google's review.
5. Copy the **Web app URL**. It looks like `https://script.google.com/macros/s/AKfy..../exec`.

## 4. Connect your website
Open `site/assets/js/config.js`:

```js
preorderEndpoint: '',
launchDate: '2026-12-31T00:00:00',
```

- Paste your Web app URL between the quotes of `preorderEndpoint`.
- Change `launchDate` to your exact launch day. It drives the countdown.

Save the file and upload the contents of the `site` folder to your hosting.

## 5. Test it
1. Open your site and submit a pre-order using your own email.
2. Check the following:
   - A new row appears in the **Pre-orders** tab of your Sheet.
   - You received the buyer confirmation email.
   - You received the "New pre-order" alert email.

## Good to know
- **No payment is collected.** The form only reserves a copy. Before launch, use the Sheet to email buyers a payment link (PayPal, GCash, Stripe, etc.). You can track progress in the **Status** column (Reserved → Paid → Shipped).
- **Duplicate emails are blocked** by default. Set `BLOCK_DUPLICATE_EMAILS = false` in the script to allow repeat orders.
- **If you edit the script later**, go to **Deploy > Manage deployments**, click the pencil icon, choose **Version: New version**, and click **Deploy**. Otherwise the website keeps using the old code. The URL stays the same.
- **Email limits:** free Gmail accounts can send about 100 emails per day from Apps Script. Each pre-order uses 2, so that covers about 50 pre-orders a day. Google Workspace accounts get about 1,500 per day.
- **Demo mode:** while `preorderEndpoint` is empty, the form still works on the page but saves nothing, and it shows a yellow "Demo mode" note after submitting.
- **Privacy:** you are now collecting names, emails and addresses, so update the Privacy Policy link in the site footer to say how you use them.
