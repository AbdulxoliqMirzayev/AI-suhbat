# Minimal Interview Assistant

Simple web assistant for live HR interviews.

It only shows:

- live English caption while HR speaks
- Uzbek translation of the HR question
- short professional English answer

## Run Locally

Recommended:

```powershell
cd "c:\AI interview\interview_assistant"
uv run --python 3.11 --with-requirements requirements.txt python main.py
```

Or:

```powershell
cd "c:\AI interview\interview_assistant"
.\run.bat
```

Open:

```text
http://127.0.0.1:7860
```

Use Chrome or Microsoft Edge, click `MIC ON`, and allow microphone access.

## Environment

Create `.env`:

```env
OPENAI_API_KEY=sk-your-real-key
OPENAI_MODEL=gpt-5.5
OPENAI_FALLBACK_MODELS=gpt-4o,gpt-4o-mini
TRANSCRIBE_MODEL=gpt-5.5-transcribe
TRANSCRIBE_FALLBACK_MODELS=gpt-4o-mini-transcribe,gpt-4o-transcribe,whisper-1
```

## Railway

Railway can deploy this repo using `Dockerfile` and `railway.toml`.

Set env vars in Railway:

```env
OPENAI_API_KEY=sk-your-real-key
OPENAI_MODEL=gpt-5.5
OPENAI_FALLBACK_MODELS=gpt-4o,gpt-4o-mini
```

Healthcheck:

```text
/health
```
