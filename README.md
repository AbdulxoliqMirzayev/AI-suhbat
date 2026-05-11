# Real-Time AI Interview Assistant

Production-ready web assistant for Abdulxoliq Mirzayev's AI Engineer interview.
It works like Google Translate microphone mode: speech appears live, then the
completed question is answered from the resume and project knowledge base.

## What It Does

- Browser microphone captures HR speech after one click.
- Live captions appear immediately with the Web Speech API.
- Final accurate transcript comes from OpenAI STT after HR stops speaking.
- Resume and project questions are answered instantly from `PROJECT_QA`.
- Other questions are answered with `OPENAI_MODEL`, default `gpt-5.5`.
- The UI shows three panels: question plus Uzbek translation, English answer,
  and Uzbek answer.
- Web Speech is used only for live captions; MediaRecorder audio is always sent
  to OpenAI STT for the final transcript.

## Stack

- Backend: Python 3.11, FastAPI, WebSocket, OpenAI SDK
- Frontend: HTML, CSS, vanilla JavaScript
- Audio: Web Speech API live captions, OpenAI STT final transcription
- Deploy: Dockerfile and `railway.toml` for Railway

## Local Setup

Recommended on Windows:

```powershell
cd "c:\AI interview\interview_assistant"
.\run.bat
```

or:

```powershell
cd "c:\AI interview\interview_assistant"
powershell -ExecutionPolicy Bypass -File .\run.ps1
```

You do not need `pip` or `uvicorn` commands in PATH. The script uses `uv` to
install dependencies and run the app.

If `uv` is missing, install it once:

```powershell
powershell -ExecutionPolicy Bypass -c "irm https://astral.sh/uv/install.ps1 | iex"
```

Manual setup, only if Python and pip are installed:

```powershell
cd "c:\AI interview\interview_assistant"
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

Create `.env`:

```env
OPENAI_API_KEY=sk-your-real-key
OPENAI_MODEL=gpt-5.5
OPENAI_FALLBACK_MODELS=gpt-4o,gpt-4o-mini
TRANSCRIBE_MODEL=gpt-5.5-transcribe
TRANSCRIBE_FALLBACK_MODELS=gpt-4o-mini-transcribe,gpt-4o-transcribe,whisper-1
```

Run:

```powershell
python -m uvicorn main:app --host 127.0.0.1 --port 7860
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

Mobile browsers usually require HTTPS for microphone access. Live captions use
browser support when available; final STT still goes through OpenAI.

## Railway Deploy

1. Push this folder to GitHub.
2. Go to Railway, create a new project, and choose "Deploy from GitHub".
3. Add environment variables:

```env
OPENAI_API_KEY=sk-your-real-key
OPENAI_MODEL=gpt-5.5
OPENAI_FALLBACK_MODELS=gpt-4o,gpt-4o-mini
TRANSCRIBE_MODEL=gpt-5.5-transcribe
TRANSCRIBE_FALLBACK_MODELS=gpt-4o-mini-transcribe,gpt-4o-transcribe,whisper-1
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
- Raw audio transcription uses `TRANSCRIBE_MODEL`, default
  `gpt-5.5-transcribe`, with automatic fallback models for Railway stability.
- The project answer bank includes STT, Whisper, Common Voice, WER 10 percent,
  RAG, AI agents, n8n, X-Med, logistics, Docker/MLOps, API integrations,
  PyTorch/TensorFlow, prompting, and recommendation questions.
