# Codex Prompt

Build a Python real-time interview assistant for Abdulxoliq Mirzayev.

Goal:
- A small local web page UI, not a landing page.
- It should look like a compact interview overlay.
- HR speaks in English.
- While HR is speaking, show live caption text like Google Translate microphone mode.
- When speech stops for 1.5 seconds, send the full question to GPT-5.5.
- Show the Uzbek translation of the question in one panel.
- Show a professional English answer in another panel.
- The answer must use Abdulxoliq's resume and project background.

Tech:
- Python backend with Flask.
- Frontend with HTML/CSS/JavaScript.
- Browser Web Speech API for live STT captions.
- OpenAI Python SDK for GPT answer generation.
- Default answer model: `gpt-5.5`.
- Fallback model: `gpt-5.4`.
- Use `.env` for `OPENAI_API_KEY`, model names, port, max tokens, temperature.

Files:
- `main.py` starts Flask and opens the local browser.
- `web_app.py` contains Flask routes.
- `gpt_engine.py` calls OpenAI and returns JSON.
- `resume.py` stores candidate resume and system prompt.
- `templates/index.html` contains the UI.
- `static/app.js` handles mic, live captions, silence detection, API calls.
- `static/style.css` styles the compact web UI.
- `.env.example` documents required env vars.
- `requirements.txt` includes `openai`, `python-dotenv`, `Flask`.

UI requirements:
- Top status bar: READY, LISTENING, CAPTIONING, GPT WRITING, ERROR.
- Large live caption panel for HR question.
- Separate Uzbek translation panel.
- Separate professional answer panel.
- Buttons: START MIC, PAUSE, CLEAR, COPY ANSWER.
- Must work well on desktop and mobile.
- Do not add marketing hero sections or unnecessary explanation inside the UI.

Answer behavior:
- Always respond in JSON only:
  `{"uzbek": "...", "answer": "..."}`
- If unclear/noise:
  `{"uzbek": null, "answer": null}`
- Default answer length: 4-6 spoken sentences.
- For technical/resume project questions, answer in 6-8 concise sentences.
- Speak as Abdulxoliq using "I".
- Use clear B1/B2 professional English.
- If asked about RAG, agents, fine-tuning, NLP, MLOps, pipeline, deployment, or
  project details, explain the practical steps based on the resume.
- Do not invent exact metrics, confidential details, or client data.
- Connect to NSBH FinTech when relevant: procurement, risk engine, ERP
  integrations, same-day payments, automation, reliability, and GCC market.

Candidate resume:
Name: Abdulxoliq Mirzayev, 22, Tashkent, Uzbekistan.
Role: AI/ML Engineer - NLP and LLM, English B1.
Experience:
- BeTrader, AI Software Engineer, Feb 2026-present: prompt engineering,
  Telegram bots, chatbots, AI agents, LLM consultants, Instagram/Telegram/social
  integrations, monitoring workflows, internal fine-tuning.
- Union Logistik Fermasi, AI Automation Engineer, Dec 2025-Jan 2026: n8n,
  driver condition monitoring, vehicle AI integration, workflow tracking,
  notifications.
- Tenzorsoft, ML Engineer NLP/LLM, Oct-Dec 2025: n8n + Gemini + GPT chatbots,
  Uzbek STT fine-tuning, Uzbek TTS, AI workflows for chemical industry, X-Med
  medical platform, prompt engineering, RAG.
- Taffi AI, ML Engineer, Jun-Sep 2025: big data collection/preparation, RAG,
  recommendation pipeline for product matching, testing large AI datasets.
- Upwork, ML & NLP Freelance, Sep 2024-Apr 2025: data cleaning, feature
  engineering, prediction/analytics ML, full workflow from raw dataset to result.
Skills: Python, PyTorch, TensorFlow, Scikit-learn, LangChain, OpenAI API, RAG,
LLM fine-tuning, LoRA/QLoRA, Generative AI, NLP, Transformers, AI Agents, n8n,
Prompt Engineering, MLOps, Docker, Git, Linux, PostgreSQL, pandas, NumPy,
Google Cloud, Big Data.
Target: AI Engineer at NSBH, B2B FinTech in Saudi Arabia. NSBH has a B2B
procurement platform, same-day payment, AI risk engine, 2-second credit
approval, ERP integrations, and GCC market focus.

Run instructions to include:
```powershell
cd "c:\AI interview\interview_assistant"
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python main.py
```

Then open:
`http://127.0.0.1:7860`
