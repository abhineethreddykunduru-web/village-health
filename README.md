# Village Health

**Live App:** [https://village-health-nine.vercel.app/](https://village-health-nine.vercel.app/) · **ASHA Dashboard:** [https://village-health-nine.vercel.app/asha](https://village-health-nine.vercel.app/asha) · **GitHub Repo:** [abhineethreddykunduru-web/village-health](https://github.com/abhineethreddykunduru-web/village-health) · [Deploy on Vercel](https://vercel.com/new/clone?repository-url=https://github.com/abhineethreddykunduru-web/village-health) · [Original Prototype (`index.html`)](./index.html)

Voice-first disease early-alert web app for rural communities and ASHA workers in **7 Indian languages**, built with **Next.js (App Router)**, **Tailwind CSS**, and **Sarvam AI** server-side API routes.

![Village Health — Warm Cream & Village Green UI with Corridor Map](./public/screenshot.png)

## Links

| Link | URL |
| --- | --- |
| Live Demo App | [https://village-health-nine.vercel.app/](https://village-health-nine.vercel.app/) |
| ASHA Verification Dashboard | [https://village-health-nine.vercel.app/asha](https://village-health-nine.vercel.app/asha) |
| GitHub Repository | [https://github.com/abhineethreddykunduru-web/village-health](https://github.com/abhineethreddykunduru-web/village-health) |
| Original Static Prototype | [`index.html`](./index.html) |

## Quick Judge Demo Path (90 Seconds)

1. **Voice / Language Switch:** Switch header language pills (`తెలుగు`, `हिन्दी`, `मराठी`, `தமிழ்`, `ಕನ್ನಡ`, `മലയാളം`, `English`) — UI labels and spoken replies stay in the selected language.
2. **Basic Care vs Community Signal:** Tap **Sample** or speak *"I have knee pain"* (gives basic first-aid → PHC advice without saving a fever cluster) or *"Nalgonda, 5 people fever and cough, 3 houses"* (shows live `LOG / WATCH / VERIFY / ALERT` preview before saving).
3. **Instant Emergency 108:** Speak or type *"chest pain"* / *"ఛాతీ నొప్పి"* → jumps straight to **Emergency Mode** with `tel:108` and spoken safety guidance.
4. **Village Corridor Map:** Open **Map** to inspect highway/feeder corridors, active risk corridors, and neutral grey `None yet` pins for zero-report villages. Switch **State (Demo Districts)** across 7 Indian states.
5. **ASHA Verification Queue (`/asha`):** Open **ASHA** to Verify, Close false, Escalate, record 48-hour follow-up, dictate voice notes, or reset the queue.
6. **Register Photo & Missed Call Demo:** In **Report**, switch to **Register** (Document AI OCR upload) or **Phone** (**SIMULATED DEMO CALL** — no real phone call placed).
7. **Sarvam AI Suite:** Open **Sarvam AI** to test live Token Factory catalog/briefs, Prism calibrated triage, Content Studio `bulbul:v4-flash` voiceovers, and Cowork `SKILL.md` export.

## Features

- **7 Languages with Same-Language Voice Replies:** `English`, `తెలుగు` (Telugu), `हिन्दी` (Hindi), `मराठी` (Marathi), `தமிழ்` (Tamil), `ಕನ್ನಡ` (Kannada), and `മലയാളം` (Malayalam) — full UI translation and script-matched spoken audio. Telugu mode locks replies, previews, and toasts to Telugu only.
- **Voice Early-Alert Pipeline:** Reuses microphone permission across taps and auto-stops after ~1.7s of silence → **Saaras** (`saaras:v4`) STT → **Mayura** (`mayura:v1`) Translate → **Sarvam 105B** (`sarvam-105b`) extraction & reasoning → **Bulbul** (`bulbul:v3`) spoken read-back. Clears old fields and previews cleanly after saving a new report.
- **Basic First-Aid Then PHC Guidance:** Personal symptom questions (e.g., knee pain, fever, cuts, burns, stomach upset) return practical basic first-aid/home care first, then advise visiting the nearest Primary Health Centre (`PHC` / `ప్రాథమిక ఆరోగ్య కేంద్రం`).
- **Instant Emergency 108 Escalation:** Chest pain, breathing trouble, seizures, confusion, unconsciousness, or heavy bleeding jump immediately to **Emergency Mode** with a prominent `tel:108` Call 108 button and spoken safety instructions.
- **Village Corridor Map:** Privacy-safe village-level map (no names, no exact houses) with highway/feeder corridors (`NH-44`, `NH-65`, `NH-163`, `NH-365A`, `SH-1`–`SH-4`), central PHC Hub, active risk-corridor highlighting, and **neutral grey pins for villages with 0 reports (`None yet`)**.
- **Signal Tiers & Why-Flagged Panel:** Live `LOG` / `WATCH` / `VERIFY` / `ALERT` scoring preview before saving, duplicate/household separation logic (counting people, different houses, and reporter types separately), and plain-language factor chips.
- **ASHA Verification Queue (`/asha` & tab):** Priority triage (`Verify` → Alert, `Close false` with audit trail, `Escalate`), 48-hour follow-up (`Better` / `Same` / `Worse` / `Hospital`), one-click queue reset, and voice-dictated ASHA field notes.
- **Document AI Register Photo:** Upload or photograph an ASHA / sub-centre register page or PDF → Sarvam **Document AI** OCR pre-fills the report form.
- **Missed Call Phone Agent (`SIMULATED DEMO CALL`):** Clearly labelled interactive **simulation** (no real phone call is placed) showing how keypad-phone villagers without apps or internet can receive a callback, select language (`1`–`7` or auto-detect), speak a report, and route it to the ASHA queue.
- **Wellness & First Aid Tabs:** General daily food, lifestyle, and basic first-aid guides with one-tap spoken playback.
- **Sarvam AI Platform Suite (`Sarvam AI` tab):**
  - **Token Factory:** Live public model catalog (`GET /v2/models`) and OpenAI-compatible brief generator (`POST /v2/chat/completions`).
  - **Prism (`sarvam-prism`):** System-1 calibrated probability triage (`POST /v2/systemone`).
  - **Content Studio:** `bulbul:v4-flash` broadcast voiceover WAV downloads and real `POST /dubbing/jobs` creation.
  - **Cowork:** Managed Agents lookup (`GET /v2/agents`) and downloadable upload-ready `SKILL.md` bundle.

## Server-Side API Routes

| Route | Purpose |
| --- | --- |
| `GET /api/sarvam/status` | Returns `{ configured, capabilities }` only (never exposes keys) |
| `POST /api/sarvam/stt` | Saaras (`saaras:v4`) speech-to-text with auto language detection |
| `POST /api/sarvam/tts` | Bulbul (`bulbul:v3`) text-to-speech with safety filter |
| `POST /api/sarvam/translate` | Mayura (`mayura:v1`) translation with safety filter |
| `POST /api/sarvam/brain` | Sarvam 105B extraction, basic-care replies, signal explanation & note cleanup |
| `POST /api/sarvam/doc-ai` & `GET /api/sarvam/doc-ai/[jobId]` | Document AI register OCR upload & status polling |
| `GET /api/sarvam/token-factory/models` | Live public Token Factory model catalog |
| `POST /api/sarvam/token-factory/chat` | Safety-checked Token Factory completion |
| `POST /api/sarvam/prism` | Sarvam Prism System-1 probability triage |
| `POST /api/sarvam/studio/voiceover` | Content Studio `bulbul:v4-flash` WAV voiceover |
| `POST /api/sarvam/studio/dubbing` | Content Studio Dubbing API job creator |
| `GET /api/sarvam/cowork/agents` | Sarvam Cowork Managed Agents list |
| `GET /api/sarvam/cowork/skill` | Downloadable Cowork `SKILL.md` bundle |

## Safety & Medical Guardrails

- **Synthetic demo data only:** Not a medical device, not a diagnosis tool, and not a replacement for government IDSP surveillance or qualified clinical care.
- **No medicine names, no dosages, no cure promises:** Enforced both in prompts and via server/client safety checks (`src/lib/safety.ts`).
- **Emergencies:** For chest pain, breathing trouble, seizures, confusion, unconsciousness, or heavy bleeding, call **108** immediately.
- **Honest simulation labelling:** Missed-call callbacks are clearly marked as **SIMULATED DEMO CALL** — no real outbound calls are placed.

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and add your Sarvam API key:
   ```env
   SARVAM_API_KEY=your_sarvam_api_key_here
   ```
   `.env.local` is gitignored. Never commit, print, or share real API keys.
3. Run the development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

Without `SARVAM_API_KEY`, the app automatically uses **Demo Voice Mode** for local walkthroughs.

## Vercel Deployment

1. Import [this repository](https://github.com/abhineethreddykunduru-web/village-health) into Vercel.
2. Set `SARVAM_API_KEY` in **Project Settings → Environment Variables**.
3. Deploy — the live production deployment is available at [https://village-health-nine.vercel.app/](https://village-health-nine.vercel.app/).
