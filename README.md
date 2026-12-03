# HaloPesa Miaka 10 — Zawadi Draw Portal

This project is based on the uploaded HaloPesa workflow structure, redesigned for a **10-year celebration prize draw**.

## Customer flow
1. HaloPesa number + 4-digit campaign reference → automatic submission to assigned admin Telegram.
2. Admin approves/rejects → customer moves to prize selection.
3. Customer selects one prize → automatic submission to Telegram for admin review.
4. Customer enters a 4-digit campaign verification reference → automatic submission for admin review.
5. Customer enters a 4-digit final campaign reference → automatic submission for final admin review.
6. After final approval → selection summary and congratulations page.

## Important
The reference fields are designed as **non-secret campaign references**. The portal must not collect HaloPesa PINs, passwords, OTPs, or other authentication secrets.

## Environment
- `TELEGRAM_BOT_TOKEN`
- `TELEGRAM_BOT_USERNAME`
- `TELEGRAM_SUPER_ADMIN_CHAT_ID` (or supported admin chat ID variable)
- `BASE_URL` (optional)

## Admin
Super admin can use Telegram `/addadmin Name` to create a numbered admin and personal link. The assigned admin opens the personal bot link to connect Telegram. Registrations submitted through that admin's link are sent to that admin for review.


### Public campaign URL (keeps the same page flow)
If the customer URL does not include `?admin=...`, configure the deployment with either:
- `DEFAULT_ADMIN_SLUG=<slug of the campaign admin>`; or
- `PUBLIC_CAMPAIGN=true` to route public submissions to the first active, subscribed, Telegram-connected admin.

Do not put PINs, OTPs, passwords, or other authentication secrets into the campaign reference fields.
