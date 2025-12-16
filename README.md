# yhub.me

Minimal website for yhub.me (SaaS) to support social platform review requirements.

## What you get

- Home page: `/`
- Social connect hub: `/connect`
- Provider pages: `/connect/instagram`, `/connect/facebook`, `/connect/tiktok`
- OAuth redirect endpoints (placeholder): `/auth/:provider` and `/auth/:provider/callback`
- Compliance pages:
  - Privacy Policy: `/privacy`
  - Terms of Service: `/terms`
  - Data Deletion Instructions: `/data-deletion`

## Setup

```bash
npm install
npm run build:css
npm run dev
```

Then open `http://localhost:3000`.

## Configuration

Copy env template:

```bash
cp .env.example .env
```

Set OAuth URLs (used by `/auth/:provider`):

- `INSTAGRAM_AUTH_URL`
- `FACEBOOK_AUTH_URL`
- `TIKTOK_AUTH_URL`

## Notes

- The legal texts are intentionally minimal placeholders. For production, replace with your official Terms/Privacy and company details.
- The data deletion form currently logs requests to server console only. Connect it to email/ticketing/DB in production.
