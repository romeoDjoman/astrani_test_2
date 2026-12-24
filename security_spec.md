# ASTRANI Security Specification

## 1. Data Invariants
- A `UserProfile` at `/users/{userId}` can only be read/written by that verified user or an admin; users cannot self-assign admin roles.
- A `Favorite` at `/users/{userId}/favorites/{productId}` requires the referenced product to exist and belongs exclusively to `userId`.
- An `Order` can only be created by a signed-in verified user with `userId == request.auth.uid`, initial `status == 'pending'`, and `createdAt == request.time`. Only admins can transition order status arbitrarily or delete orders.
- An `OrderReturn` can only be created for an existing order belonging to `request.auth.uid` whose `status == 'delivered'`. Initial status must be `'pending'`.
- A `Review` can only be created by a signed-in verified user with `userId == request.auth.uid`, `rating` between 1 and 5, `isApproved == false`, and referencing an existing product. Public reads only expose approved reviews (`isApproved == true`).
- `PromoCode` documents can be looked up individually (`get`) by exact code ID for checkout validation, never listed/scraped by non-admins.
- `NewsletterSubscriber` and `ContactMessage` are write-only for public visitors (strictly bounded schema + `createdAt == request.time`) and readable/manageable only by admins.
- `Product`, `Promotion`, `CmsPage`, and `SiteSettings` are writable solely by admins.
- Admin privileges require `request.auth.token.email_verified == true` and either the bootstrapped admin email (`cra.djoman@gmail.com`) or an existing `/admins/{uid}` record.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unverified Admin Email Spoof**: Token `{ email: "cra.djoman@gmail.com", email_verified: false }` trying to write `/products/p1` -> DENIED.
2. **Self-Assigned Role Field**: User writing `{ uid: "u1", role: "admin", ... }` to `/users/u1` -> DENIED (`hasOnly` rejects ghost key `role`).
3. **Cross-User Order Read**: User `u2` calling `get` or `list` on `/orders` owned by `u1` -> DENIED.
4. **Order Status Skipping on Create**: User creating an order with `status: "delivered"` instead of `"pending"` -> DENIED.
5. **Return on Non-Delivered Order**: User creating `/orderReturns/r1` referencing an order with `status: "preparing"` -> DENIED.
6. **Auto-Approved Review**: User submitting a review with `isApproved: true` -> DENIED.
7. **Out-of-Range Review Rating**: User submitting `rating: 99` -> DENIED.
8. **Promo Code Scraping**: Non-admin calling `list` on `/promoCodes` -> DENIED.
9. **Newsletter PII Listing**: Non-admin calling `list` on `/newsletterSubscribers` -> DENIED.
10. **Contact Message Oversized Payload**: Submitting a 10KB `message` to `/contactMessages/m1` -> DENIED (`size() <= 2000`).
11. **ID Poisoning**: Creating `/reviews/bad..id!!` -> DENIED (`isValidId`).
12. **Forged Timestamp**: Creating `/orders/o1` with a client-backdated `createdAt` -> DENIED (`request.time`).
