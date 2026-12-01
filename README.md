# Moov Money-inspired Easy Loan Demo

An independent loan-application demonstration adapted from the supplied project. It uses an orange, blue and white visual theme and supports phone-number entry for eight West African countries that use the XOF currency:

- Benin (+229)
- Burkina Faso (+226)
- Côte d’Ivoire (+225)
- Guinea-Bissau (+245)
- Mali (+223)
- Niger (+227)
- Senegal (+221)
- Togo (+228)

## Important

This is **not an official Moov Money or Moov Africa service** and is not connected to Moov's wallet, lending, SMS, or payment infrastructure. It does not verify wallet balances or issue real loans or transfers. Do not request or store a customer's mobile-money PIN, password, or SMS/OTP. The customer-facing flow has no PIN or OTP collection fields.

Amounts and repayment calculations are demonstration values in XOF. A real lending service requires an authorized lender, appropriate regulatory approval, secure identity and consent processes, and official provider integrations.

## Run

```bash
npm install
npm start
```

For local testing only, configure `DEMO_MODE=true` as described in the server configuration. Production use requires PostgreSQL and secure deployment configuration.

## Telegram review

The existing Telegram administrator workflow is retained for demo application review. Configure the bot token and authorized administrator IDs using environment variables already supported by `server.js`. Do not use this demo to collect financial-service credentials or claim that approval guarantees a real disbursement.
