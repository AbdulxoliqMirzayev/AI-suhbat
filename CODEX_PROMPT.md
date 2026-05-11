# Codex Prompt

Build a production-grade real-time AI interview assistant as a web app.

Requirements:
- FastAPI backend with WebSocket endpoint `/ws`.
- Vanilla HTML, CSS, and JavaScript frontend.
- Web Speech API for primary live captions.
- MediaRecorder plus OpenAI audio transcription fallback when browser STT fails.
- GPT answer and translation model from `OPENAI_MODEL`, default `gpt-5.5`.
- Resume-aware answers from `data/resume.py`.
- Fast preloaded project answers for STT, TTS, RAG, AI agents, n8n, fine-tuning,
  X-Med, logistics, Docker/MLOps, APIs, PyTorch/TensorFlow, prompting, and
  recommendation questions.
- Railway deployment with Dockerfile and `railway.toml`.

UI:
- Premium dark AI product style.
- Desktop: three panels side by side.
- Mobile: panels stacked.
- Panel 1: HR question live caption and Uzbek question translation.
- Panel 2: English answer Abdulxoliq can speak.
- Panel 3: Uzbek translation of the answer.
- Buttons: mic on/off, clear, copy answer.

Local run:

```powershell
cd "c:\AI interview\interview_assistant"
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 7860
```

Open:

```text
http://127.0.0.1:7860
```
