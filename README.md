# Village Health

Voice-first disease early alert app for villages, built with **Next.js (App Router)**, **Tailwind CSS**, and **Sarvam AI** server-side API routes (**Saaras STT**, **Bulbul TTS**, **Mayura Translate**). Ready to deploy on Vercel.

The original single-file static prototype is kept intact in [`index.html`](./index.html) as reference.

## Features

- **Villager zero-reading entry (`/`)**: Giant 2×2 language selector (**Telugu · Hindi · Marathi · English**) that speaks each language name via **Bulbul TTS** (with instant browser speech fallback), leading to a single huge pulsing microphone button and icon-only quick actions (`Fever`, `Stomach`, `Breath`, `108`) with spoken read-back confirmation (`Yes` / `Again`).
- **Separate ASHA Dashboard (`/asha`)**: Dedicated workspace with KPI summary strip, ASHA verification queue, real-lane **Village corridor map**, **Register Photo (Document AI)**, **Phone Agent (Samvaad placeholder)**, **Emergency 108**, **Wellness**, and **First Aid** tabs. Both `/` and `/asha` share the same local report store in real time.

- **Voice early alert pipeline**: Record speech (up to 28s) → Sarvam **Saaras** (`saaras:v4`) speech-to-text → **Mayura** (`mayura:v1`) translation → **Sarvam 105B** (`sarvam-105b`) structured extraction & explanation → read-back confirmation with **Bulbul** (`bulbul:v3`, speaker `shubh`) spoken audio.
- **Document AI register photo**: Snap or upload an ASHA / sub-centre register photo or PDF → Sarvam **Document AI** (`/doc-ai/v1/job/parse`) OCR → pre-fills the report form via Sarvam 105B.
- **Dictate ASHA notes**: Record field visit notes directly inside the ASHA verification queue using Saaras STT, cleaned into concise factual bullets via Sarvam 105B and playable via Bulbul TTS.
- **Voice Agents phone report (placeholder)**: Blueprint and sample inbound call preview for **Sarvam Voice Agents (Samvaad)** toll-free keypad-phone reporting.
- **Village corridor map**: Highway & feeder lane map (NH-44, NH-65, NH-163, NH-365A, SH corridors, PHC Hub, and active risk-corridor highlighting) — village level only, no names, no exact houses.
- **Languages**: English, Telugu, Hindi, Marathi.
- **Signal tiers**: `Log`, `Watch`, `Verify`, and `Alert` with transparent scoring rules.
- **Duplicate & household logic**: Blocks exact duplicates without inflating counts; tracks people, different houses, and unique reporter types separately.
- **Why-flagged panel**: Plain-language reason with triggered scoring factors, translation, and audio playback.
- **Village Map**: Village-level-only synthetic map (no names, no exact houses).
- **ASHA Queue**: Verify (→ Alert), Close false (audit trail kept), Escalate, and 48-hour follow-up (`better` / `same` / `worse` / `hospital`).
- **Emergency Mode**: Prominent `tel:108` Call 108 button and immediate safety guidance.
- **Wellness & First Aid tabs**: General food, lifestyle, and basic first aid only.

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and set your Sarvam API key:
   ```env
   SARVAM_API_KEY=your_sarvam_api_key_here
   ```
   `.env.local` is gitignored. Never commit or paste real API keys into code or docs.
3. Start the dev server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

Without `SARVAM_API_KEY`, the app automatically runs in **Demo Voice Mode** using sample phrases so every workflow can still be tested.

## Server-Side API Routes

- `GET /api/sarvam/status` — returns `{ configured: boolean, capabilities }` only (never exposes the key).
- `POST /api/sarvam/stt` — Sarvam Saaras (`saaras:v4`) speech-to-text.
- `POST /api/sarvam/tts` — Sarvam Bulbul (`bulbul:v3`, `shubh`) text-to-speech with safety filter.
- `POST /api/sarvam/translate` — Sarvam Mayura (`mayura:v1`) translation with safety filter.
- `POST /api/sarvam/brain` — Sarvam 105B (`sarvam-105b`, `/v2/chat/completions`) structured extraction, plain-language explanation, and ASHA note cleanup with safety filter.
- `POST /api/sarvam/doc-ai` & `GET /api/sarvam/doc-ai/[jobId]` — Sarvam Document AI (`/doc-ai/v1/job/parse`, status polling, and OCR text extraction).

## Vercel Deployment

1. Import this repository in Vercel.
2. Add environment variable `SARVAM_API_KEY` in **Project Settings → Environment Variables**.
3. Deploy.

## Safety

- Synthetic demo data only; not a medical device and not a replacement for government IDSP or qualified clinical care.
- **No medicine names, no doses, no cure promises.** Basic care guidance only — water/ORS, rest, and PHC or 108 for danger signs.
- For severe or emergency symptoms (chest pain, breathing trouble, fits, confusion, heavy bleeding), call **108** immediately.
