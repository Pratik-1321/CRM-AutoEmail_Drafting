# CRM-AutoEmail_Drafting — DraftFlow CRM

A lightweight **MERN (MongoDB, Express, React, Node.js)** Single Page Application CRM built for automatically creating personalized email drafts and sending real emails via SMTP from contact records, pipeline stages, notes, and reusable templates.

## Features

- **CRM Contacts & Pipeline**: Search, filter by stage (`Lead`, `Contacted`, `Qualified`, `Proposal`, `Won`, `Lost`), inline stage updates, deal values, tags, and CRM notes.
- **Auto-Draft Studio**: Automatically generates tailored email subjects and bodies based on contact details, pipeline stage, CRM notes, goal, tone (`Professional`, `Friendly`, `Direct`, `Executive`), and templates.
- **Bulk Auto-Draft**: Generate personalized drafts for selected contacts or an entire pipeline stage in one click.
- **Email Drafts Queue & Real Email Sending**: Review, edit, copy to clipboard, open in your default mail app (`mailto:`), export RFC-822 `.eml` unsent drafts (`X-Unsent: 1`), or send real emails via Nodemailer/SMTP (automatically updating the contact's `lastContactedAt` and advancing `Lead` → `Contacted`).
- **Smart Templates & Sender Profile**: Customize merge templates (`{{firstName}}`, `{{company}}`, `{{openingLine}}`, `{{contextSnippet}}`, `{{ctaLine}}`, etc.) and your owner sender signature.

## Quick Start

```bash
# Run both Express API (:5000) and React Vite SPA (:5173)
npm run dev
```

Or build the React SPA and serve everything from Express (`http://localhost:5000`):

```bash
npm run build
npm start
```

## Environment & Database Configuration

Copy `server/.env.example` to `server/.env` and configure:
- `MONGODB_URI` / `MONGO_URI` — MongoDB Atlas or local MongoDB connection string (`crm_email_drafts`).
- `SENDER_NAME`, `SENDER_EMAIL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` — SMTP credentials (for Gmail, use a 16-character Google App Password).
- If MongoDB is unavailable and `ALLOW_JSON_FALLBACK=true`, the server falls back to local JSON persistence (`server/data/store.json`).
