# VPAC VAPE STORE — Manual Steps (erxes 3.0 Admin)

> Note: No erxes 3.0 instance URL or API keys were configured for this account (`erxes (3.0): NOT SET`). Provision and connect the erxes 3.0 workspace before executing the admin steps below.

## [1.2] Payment setup (QPay)

- **Admin path:** `Settings → Payments → QPay`
- **Steps:**
  1. Register or confirm VPAC VAPE STORE's QPay v2 merchant credentials (username, password, invoice code, and callback URL).
  2. In erxes 3.0 admin, open `Settings → Payments → QPay` and create a new QPay payment configuration using the merchant credentials.
  3. Set the callback URL to the erxes 3.0 payment webhook endpoint and enable QPay for the e-Commerce sales channel.
  4. Verify bank settlement account details and test an invoice generation in QPay sandbox/live mode.
  5. Confirm the storefront checkout policy matches VPAC's payment rule: 100% prepayment with the order reference number.

## [1.3] eBarimt setup

- **Admin path:** `Settings → eBarimt / PosAPI` (or `Settings → Integrations → eBarimt`)
- **Steps:**
  1. Obtain VPAC VAPE STORE's company registration number (РД), district code (ХУД — Хан-Уул дүүрэг), and PosAPI 3.0 endpoint/credentials from eBarimt.
  2. In erxes 3.0 admin, open `Settings → eBarimt / PosAPI` and enter the PosAPI endpoint URL, merchant TIN/registration number, branch number, and VAT/city-tax settings.
  3. Map product categories (`VAPE`, `Шингэн`, `Шүүлтүүр, дагалдах хэрэгсэл`) to their corresponding eBarimt classification codes (БҮНА).
  4. Link eBarimt receipt generation to paid e-Commerce orders so individual (хувь хүн) and organization (байгууллага) receipts are issued automatically upon QPay confirmation.
  5. Run a test receipt and verify lottery/QR output in the PosAPI portal.

## [1.4] Configure delivery zones, fees, and order statuses

- **Admin path:** `Settings → e-Commerce → Delivery zones` and `Settings → e-Commerce → Order statuses`
- **Configured in storefront (`src/data/fulfillment.ts`) and to be mirrored in erxes 3.0 admin:**
  - **Улаанбаатар — Үндсэн хүргэлт:** `7,500₮` (Free delivery at `≥ 60,000₮`; orders confirmed before 09:00 ship same day, otherwise next day).
  - **Дэлгүүрээс өөрөө авах:** `0₮` (`ХУД 18-р хороо Gerlug Vista 58/8`).
  - **Order statuses:** `pending_payment` → `paid` → `preparing` → `out_for_delivery` → `delivered` / `cancelled`.

## [1.5] Place a test order from cart to receipt

- **Blocked on live payment/receipt until `[1.2]` QPay and `[1.3]` eBarimt are configured in erxes 3.0.**
- **Storefront cart-to-order-summary flow** is implemented and verified in `src/App.tsx`.
- **Live end-to-end verification steps (once erxes 3.0 is connected):**
  1. Add an item to the cart, select `Улаанбаатар — Үндсэн хүргэлт` or `Дэлгүүрээс өөрөө авах`, and submit the checkout form.
  2. Complete a live/sandbox QPay payment and verify the order status transitions from `pending_payment` to `paid`.
  3. Confirm the eBarimt receipt (QR/lottery) is generated and attached to the order.
