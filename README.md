# Village Health

Village Health - voice disease early alert for villages, Sarvam Year-End Hackathon.

A voice-first prototype intended to help people in villages describe symptoms in their own language and receive an early alert and guidance to seek care. It is built as a single static page (`index.html`) for easy demonstration and sharing.

## Setup

No build step or installation is required.

1. Clone or download this repository.
2. Open `index.html` in a modern web browser, or serve the folder with any static file server.
3. Allow microphone access in the browser if you want to use voice input.

Example using Python:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

Do not commit secrets or API keys to this repository. If a future version needs a key, keep it outside the repository (for example in a local environment file that is not committed) and never paste it into `index.html` or this README.

## Demo

1. Open the page as described above.
2. Choose or speak the symptoms using the voice controls shown on the page.
3. Review the alert/guidance shown and follow the recommended next step, such as contacting a local health worker or visiting the nearest health facility.

## Safety

- This is a hackathon prototype, not a medical device and not a substitute for professional medical advice, diagnosis, or treatment.
- Alerts are for early awareness only and may be incomplete or incorrect.
- For severe, worsening, or emergency symptoms, seek urgent care from a qualified health professional or emergency service immediately.
- Do not enter sensitive personal or health information that you do not want shared, and do not include secrets or API keys in the code or repository.
- Verify any health guidance with a trusted local health worker or clinician before acting on it.
