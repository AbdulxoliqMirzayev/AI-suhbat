# Real-Time AI Interview Assistant

Production-ready web assistant for Abdulxoliq Mirzayev's AI Engineer interview.
It works like Google Translate microphone mode: speech appears live, then the
completed question is answered from the resume and project knowledge base.

## What It Does

- Browser microphone captures HR speech after one click.
- Live captions appear immediately with the Web Speech API.
- Stable final transcript is sent through WebSocket after a short pause.
- Resume and project questions are answered instantly from `PROJECT_QA`.
- Other questions are answered with `OPENAI_MODEL`, default `gpt-5.5`.
- The UI shows three panels: question plus Uzbek translation, English answer,
  and Uzbek answer.
- If browser STT is unavailable, MediaRecorder audio is sent to OpenAI
  transcription fallback.

## Stack

- Backend: Python 3.11, FastAPI, WebSocket, OpenAI SDK
- Frontend: HTML, CSS, vanilla JavaScript
- Audio: Web Speech API primary, OpenAI audio transcription fallback
- Deploy: Dockerfile and `railway.toml` for Railway

## Local Setup

```powershell
cd "c:\AI interview\interview_assistant"
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Create `.env`:

```env
OPENAI_API_KEY=sk-your-real-key
OPENAI_MODEL=gpt-5.5
OPENAI_FALLBACK_MODELS=gpt-4o,gpt-4o-mini
TRANSCRIBE_MODEL=whisper-1
TRANSCRIBE_FALLBACK_MODEL=gpt-4o-mini-transcribe
```

Run:

```powershell
uvicorn main:app --host 127.0.0.1 --port 7860
```

Open:

```text
http://127.0.0.1:7860
```

Use Chrome or Microsoft Edge for best live captions, then click `MIC`.

## Mobile Browser

Do not open `127.0.0.1` on a phone. That address points to the phone itself.

Use the Railway HTTPS URL after deploy:

```text
https://your-app.up.railway.app
```

Mobile browsers usually require HTTPS for microphone access. The app can still
fall back to OpenAI transcription when browser live STT is not stable.

## Railway Deploy

1. Push this folder to GitHub.
2. Go to Railway, create a new project, and choose "Deploy from GitHub".
3. Add environment variables:

```env
OPENAI_API_KEY=sk-your-real-key
OPENAI_MODEL=gpt-5.5
OPENAI_FALLBACK_MODELS=gpt-4o,gpt-4o-mini
TRANSCRIBE_MODEL=whisper-1
TRANSCRIBE_FALLBACK_MODEL=gpt-4o-mini-transcribe
```

Railway uses `railway.toml` and the Dockerfile automatically. Healthcheck:

```text
/health
```

## GitHub Commands

```powershell
cd "c:\AI interview\interview_assistant"
git add -A
git commit -m "Build FastAPI real-time interview assistant"
git push origin main
```

## Notes

- `.env` is ignored and must not be committed.
- GPT answer and translation use `OPENAI_MODEL`, default `gpt-5.5`.
- Raw audio transcription uses the OpenAI audio transcription endpoint. The
  default model is `whisper-1` because it is the stable STT endpoint model.
- The project answer bank includes STT, Whisper, Common Voice, WER 10 percent,
  RAG, AI agents, n8n, X-Med, logistics, Docker/MLOps, API integrations,
  PyTorch/TensorFlow, prompting, and recommendation questions.
