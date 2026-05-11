# Real-Time Interview Assistant

Small local web UI for live interviews:

1. Browser microphone listens continuously after one click.
2. HR speech appears as live captions like Google Translate.
3. After 180-450 ms of silence, the full question goes to GPT-5.5.
4. The page streams Uzbek translation and a professional English answer based on
   Abdulxoliq Mirzayev's resume.
5. It also shows a separate Uzbek translation of the English answer.

## Setup

```powershell
cd "c:\AI interview\interview_assistant"
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

If `python` is not installed but `uv` is available:

```powershell
cd "c:\AI interview\interview_assistant"
uv run --python 3.12 --with-requirements requirements.txt python main.py
```

## Configure `.env`

Copy `.env.example` values into `.env`, then replace the API key:

```env
OPENAI_API_KEY=sk-your-real-key
OPENAI_MODEL=gpt-5.5
OPENAI_FALLBACK_MODEL=gpt-5.4
OPENAI_MAX_TOKENS=700
OPENAI_TEMPERATURE=0.25
OPENAI_REASONING_EFFORT=low
INTERIM_SILENCE_MS=450
FINAL_SILENCE_MS=180
APP_HOST=127.0.0.1
APP_PORT=7860
OPEN_BROWSER=1
STT_MODEL=browser-web-speech + openai-fallback
TRANSCRIBE_MODEL=gpt-4o-mini-transcribe
TRANSCRIBE_FALLBACK_MODEL=gpt-4o-transcribe
```

## Run

```powershell
cd "c:\AI interview\interview_assistant"
.\.venv\Scripts\Activate.ps1
python main.py
```

Open:

```text
http://127.0.0.1:7860
```

Click `START MIC` in Chrome or Microsoft Edge and allow microphone access.

## Mobile Browser

For a phone, do not open `http://127.0.0.1:7860`. On a phone, `127.0.0.1`
means the phone itself, not your computer.

Best option:

1. Deploy to Railway.
2. Open the Railway `https://...railway.app` URL on the phone.
3. Tap `START MIC`.
4. Allow microphone permission.

Phone browsers usually require HTTPS for microphone access. On mobile, the app
automatically uses the OpenAI transcription fallback because it is more stable
than mobile Web Speech. Desktop Chrome/Edge still uses live browser captions.

STT modes:

- Desktop: Browser Web Speech API for live captions.
- Mobile: OpenAI transcription fallback using `gpt-4o-mini-transcribe`.

If you test from the same Wi-Fi without Railway, open your computer IP address,
for example `http://192.168.1.20:7860`, but many mobile browsers will block
microphone on plain HTTP. For LAN access, set `APP_HOST=0.0.0.0`; for microphone
access, use Railway or an HTTPS tunnel.

## GitHub

```powershell
cd "c:\AI interview"
git init
git add interview_assistant .gitignore
git commit -m "Build real-time interview assistant"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

Do not commit `.env`. It is already ignored.

## Railway Deploy

This project includes:

- `Procfile`
- `railway.json`
- `runtime.txt`

Railway environment variables:

```env
OPENAI_API_KEY=sk-your-real-key
OPENAI_MODEL=gpt-5.5
OPENAI_FALLBACK_MODEL=gpt-5.4
OPENAI_MAX_TOKENS=700
OPENAI_REASONING_EFFORT=low
INTERIM_SILENCE_MS=450
FINAL_SILENCE_MS=180
OPEN_BROWSER=0
STT_MODEL=browser-web-speech + openai-fallback
TRANSCRIBE_MODEL=gpt-4o-mini-transcribe
TRANSCRIBE_FALLBACK_MODEL=gpt-4o-transcribe
```

Do not set `APP_HOST` on Railway. Railway provides `PORT` automatically, and
`main.py` binds to `0.0.0.0` in cloud mode.

## Notes

- Live captions use the browser Web Speech API, so Chrome/Edge is recommended.
- For Russian interview questions, choose `RU` in the language selector.
- `MIC OFF` fully stops microphone recognition; `MIC ON` starts it again.
- GPT answer generation uses `OPENAI_MODEL`, default `gpt-5.5`.
- Answer text streams into the UI, so it starts appearing before the full
  response is complete.
- If GPT-5.5 is not available on your API account, the code falls back to
  `OPENAI_FALLBACK_MODEL`.
- The deploy version does not depend on PyAudio or Tkinter, which avoids common
  Windows and Railway install errors.
