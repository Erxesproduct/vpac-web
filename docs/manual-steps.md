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
