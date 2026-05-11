CANDIDATE_RESUME = """
=== ABDULXOLIQ MIRZAYEV - AI/ML ENGINEER ===
Age: 22 | Location: Tashkent, Uzbekistan
Email: abdulxoliqm@gmail.com | Telegram: @mirzayev_ai
English: B1/B2 | Target Role: AI Engineer at NSBH FinTech (KSA)

--- WORK EXPERIENCE (1 year 8 months) ---

[1] BeTrader - AI Software Engineer (Feb 2026-present, 4 months)
betrader.uz | Financial sector / Investment asset management
- Automated customer service via prompt engineering, Telegram bots, chatbots
- Built LLM-based AI agents and AI consultants for internal and client tasks
- Integrated AI agents into Instagram, Telegram, and social channels
- Built AI workflows for process monitoring and operational efficiency
- Working on fine-tuning the company's own model on internal financial data
- Building generative AI solutions based on proprietary company datasets

[2] Union Logistik Fermasi - AI Automation Engineer (Dec 2025-Jan 2026)
Logistics & Transport | Contract Project
- Built driver condition monitoring system using n8n and AI agents
- Implemented AI integration for vehicle condition control and tracking
- Built automated workflow: monitoring + notifications + process management

[3] Tenzorsoft - ML Engineer, NLP/LLM (Oct-Dec 2025)
tenzorsoft.com | Software Development / IT
- Built chatbots and AI assistants using n8n, Gemini API, and GPT systems
- Fine-tuned Uzbek Speech-to-Text model:
  downloaded Uzbek dataset from Mozilla Common Voice, cleaned and preprocessed
  audio, built tokenizer/text processing, fine-tuned OpenAI Whisper medium,
  achieved Word Error Rate of 10 percent for low-resource Uzbek
- Built Uzbek Text-to-Speech solutions
- Created chatbots and AI workflows for chemical industry platform
- Launched AI-powered user service for X-Med medical platform
- Applied prompt engineering and RAG retrieval for practical AI solutions

[4] Taffi AI - ML Engineer (Jun-Sep 2025)
- Worked with big data, data collection and preparation for AI product
- Developed RAG systems and recommendation tech for user product matching
- Built recommendation pipeline to identify user needs automatically
- Tested and improved product AI components on large-scale datasets

[5] Upwork - ML & NLP Engineer Freelance (Sep 2024-Apr 2025)
- Data cleaning, collection, and big data processing for international clients
- Improved ML pipeline quality through feature engineering and data preparation
- Applied ML algorithms for prediction and analytics tasks
- Delivered full analytical and ML workflow from raw dataset to final result

--- SKILLS ---
Python, PyTorch, TensorFlow, Scikit-learn, LangChain, OpenAI API,
RAG Systems, LLM Fine-tuning, LoRA/QLoRA, Generative AI, NLP,
Transformers, Chatbots, AI Agents, n8n, Prompt Engineering,
MLOps, Docker, Git, Bash, Linux, PostgreSQL, pandas, NumPy,
Google Cloud, Big Data, Whisper, Common Voice, TTS/STT

--- TARGET COMPANY ---
NSBH: B2B FinTech in Saudi Arabia. B2B procurement platform, same-day payment,
AI risk engine, 2-second credit approval, ERP integrations, GCC market.
"""

PROJECT_QA = {
    "intro_nsbh": {
        "keywords": [
            "tell me about yourself",
            "introduce yourself",
            "your background",
            "why nsbh",
            "why our company",
            "why do you want to join",
            "why fintech",
        ],
        "answer_en": (
            "I am an AI/ML engineer focused on LLM, NLP, RAG, fine-tuning, and "
            "business automation. I have built chatbots, AI agents, STT/TTS work, "
            "recommendation pipelines, and workflow automation across fintech, "
            "logistics, medical, and product-matching projects. NSBH is a strong fit "
            "because your B2B fintech platform needs practical AI for risk, automation, "
            "ERP integrations, and fast decision-making."
        ),
        "answer_uz": (
            "Men LLM, NLP, RAG, fine-tuning va business automation yo'nalishida "
            "ishlaydigan AI/ML engineerman. Fintech, logistics, medical va product "
            "matching loyihalarida chatbot, AI agent, STT/TTS va recommendation "
            "pipeline qurganman. NSBH menga mos, chunki platformangiz risk, "
            "automation, ERP integration va tez qaror qabul qilishda amaliy AI talab qiladi."
        ),
    },
    "strengths": {
        "keywords": ["your strength", "strengths", "strong side", "best skill"],
        "answer_en": (
            "My strongest side is connecting AI models to real business workflows. "
            "I can work with data, build RAG or agent logic, integrate APIs, and turn "
            "the result into a usable automation. I also learn fast and focus on simple, "
            "reliable solutions instead of overcomplicated systems."
        ),
        "answer_uz": (
            "Mening kuchli tomonim AI modellarni real business workflowlarga ulash. "
            "Data bilan ishlayman, RAG yoki agent logic quraman, API integratsiya "
            "qilaman va natijani usable automationga aylantiraman."
        ),
    },
    "challenge": {
        "keywords": ["challenge", "difficult problem", "hardest problem", "failure", "mistake"],
        "answer_en": (
            "One difficult challenge was improving Uzbek STT quality because Uzbek is "
            "a lower-resource language. I solved it by preparing Common Voice data, "
            "cleaning audio and text, building tokenizer processing, and fine-tuning "
            "Whisper medium. The result was around 10 percent WER, which showed that "
            "the data pipeline was as important as the model itself."
        ),
        "answer_uz": (
            "Qiyin muammolardan biri o'zbek STT sifatini oshirish edi, chunki o'zbek "
            "tili low-resource hisoblanadi. Common Voice datasini tayyorlab, audio "
            "va textni tozaladim, tokenizer processing qildim va Whisper medium'ni "
            "fine-tune qildim."
        ),
    },
    "stt_model": {
        "keywords": [
            "stt",
            "speech to text",
            "whisper",
            "uzbek model",
            "voice model",
            "speech recognition",
            "fine tune whisper",
            "common voice",
            "wer",
            "word error rate",
        ],
        "answer_en": (
            "At Tenzorsoft I fine-tuned OpenAI Whisper medium for Uzbek speech "
            "recognition. I downloaded the Uzbek dataset from Mozilla Common Voice, "
            "cleaned and preprocessed the audio, built tokenizer and text processing, "
            "then fine-tuned Whisper medium on this data. The final WER was around "
            "10 percent, which is a strong result for low-resource Uzbek."
        ),
        "answer_uz": (
            "Tenzorsoft'da men OpenAI Whisper medium modelini o'zbek nutqini tanish "
            "uchun fine-tune qildim. Mozilla Common Voice'dan o'zbek datasetini "
            "yuklab oldim, audioni tozaladim, tokenizer va text processing tayyorladim, "
            "keyin Whisper medium modelini o'qitdim. Natijada WER taxminan 10 foiz "
            "bo'ldi, bu resursi kam o'zbek tili uchun kuchli natija."
        ),
    },
    "tts": {
        "keywords": ["tts", "text to speech", "voice generation", "uzbek tts", "speech synthesis"],
        "answer_en": (
            "At Tenzorsoft I also worked on Uzbek TTS solutions alongside the STT "
            "pipeline. I prepared Uzbek text and voice data, tested model quality, "
            "and improved pronunciation and naturalness for assistant workflows."
        ),
        "answer_uz": (
            "Tenzorsoft'da STT bilan birga o'zbek TTS yechimlari ustida ham ishladim. "
            "O'zbek matn va ovoz ma'lumotlarini tayyorlab, model sifatini test qildim "
            "va assistant workflow'lari uchun talaffuzni yaxshiladim."
        ),
    },
    "rag": {
        "keywords": ["rag", "retrieval augmented", "retrieval", "vector", "knowledge base", "rag system"],
        "answer_en": (
            "At Taffi AI I built RAG and recommendation logic for product matching. "
            "My pipeline was data cleaning, chunking, embeddings, vector search, "
            "retrieval filtering, and an LLM prompt grounded on retrieved context. "
            "This helped match user intent with relevant products."
        ),
        "answer_uz": (
            "Taffi AI'da mahsulot moslashtirish uchun RAG va recommendation logic "
            "qurdim. Pipeline data cleaning, chunking, embeddings, vector search, "
            "filtering va retrieved context asosidagi LLM promptdan iborat edi."
        ),
    },
    "ai_agent": {
        "keywords": ["ai agent", "agent", "llm agent", "autonomous", "tool use", "betrader agent"],
        "answer_en": (
            "At BeTrader I build LLM-based AI agents for customer and internal tasks. "
            "The agent classifies the request, retrieves relevant company knowledge, "
            "generates a response, and escalates to a human when needed. I integrated "
            "these flows into Telegram, Instagram, and social channels."
        ),
        "answer_uz": (
            "BeTrader'da mijozlar va ichki jarayonlar uchun LLM agentlar yarataman. "
            "Agent so'rovni tasniflaydi, kerakli company knowledge'ni oladi, javob "
            "generatsiya qiladi va kerak bo'lsa insonga yo'naltiradi."
        ),
    },
    "n8n": {
        "keywords": ["n8n", "workflow", "automation", "no code", "workflow automation"],
        "answer_en": (
            "I use n8n for AI workflow automation. At Union Logistik I connected "
            "driver monitoring, AI condition assessment, and Telegram notifications. "
            "At Tenzorsoft I used n8n to connect Gemini and GPT workflows to business systems."
        ),
        "answer_uz": (
            "n8n'ni AI workflow avtomatizatsiyasi uchun ishlataman. Union Logistik'da "
            "driver monitoring, AI baholash va Telegram notificationlarni uladim."
        ),
    },
    "fine_tuning": {
        "keywords": ["fine tuning", "fine-tune", "lora", "qlora", "train model", "finetune"],
        "answer_en": (
            "I have hands-on fine-tuning experience. At Tenzorsoft I fine-tuned "
            "Whisper medium for Uzbek STT and reached around 10 percent WER. "
            "At BeTrader I am working on company-specific model adaptation using "
            "internal financial data and efficient methods like LoRA."
        ),
        "answer_uz": (
            "Amaliy fine-tuning tajribam bor. Tenzorsoft'da Whisper medium'ni "
            "o'zbek STT uchun fine-tune qilib, taxminan 10 foiz WER natijaga erishdim. "
            "BeTrader'da ichki financial data bilan company-specific model ustida ishlayapman."
        ),
    },
    "xmed": {
        "keywords": ["xmed", "x-med", "medical", "healthcare", "patient", "medical platform"],
        "answer_en": (
            "At Tenzorsoft I worked on an AI-powered user service for the X-Med "
            "medical platform. I built chatbot logic with prompt engineering and "
            "retrieval-based context so users could get relevant answers faster. "
            "For complex cases, the flow routed the request to human support."
        ),
        "answer_uz": (
            "Tenzorsoft'da X-Med medical platformasi uchun AI user service ustida "
            "ishladim. Prompt engineering va retrieval context orqali chatbot "
            "foydalanuvchiga tezroq mos javob berardi, murakkab holatlarda esa "
            "human supportga yo'naltirardi."
        ),
    },
    "logistics": {
        "keywords": ["logistics", "driver", "vehicle", "union logistik", "monitoring", "transport"],
        "answer_en": (
            "At Union Logistik I built an AI automation flow for driver and vehicle "
            "monitoring. The pipeline connected status data, AI-based condition "
            "checks, and Telegram notifications through n8n. The goal was to detect "
            "issues earlier and reduce manual monitoring work."
        ),
        "answer_uz": (
            "Union Logistik'da driver va vehicle monitoring uchun AI automation flow "
            "qurdim. n8n orqali status data, AI condition check va Telegram "
            "notificationlarni uladim."
        ),
    },
    "docker_mloops": {
        "keywords": ["docker", "mlops", "deploy", "deployment", "production", "linux"],
        "answer_en": (
            "For deployment I usually package AI services with Docker and keep the "
            "runtime simple and reproducible. I separate the API layer, model or LLM "
            "integration, environment variables, and monitoring logs. This makes the "
            "system easier to move from local testing to production."
        ),
        "answer_uz": (
            "Deployment uchun AI servicelarni odatda Docker bilan package qilaman. "
            "API layer, model yoki LLM integration, environment variables va loglarni "
            "ajratib, localdan productionga o'tishni osonlashtiraman."
        ),
    },
    "api_integration": {
        "keywords": ["api", "apis", "integration", "telegram", "instagram", "social channel", "webhook"],
        "answer_en": (
            "I have practical API integration experience from BeTrader and Tenzorsoft. "
            "I connected LLM agents to Telegram, Instagram, Gemini, GPT, and internal "
            "business workflows using webhooks and clean request handling. I focus on "
            "reliability, clear prompts, and safe fallback paths."
        ),
        "answer_uz": (
            "BeTrader va Tenzorsoftda API integration bo'yicha amaliy tajribam bor. "
            "LLM agentlarni Telegram, Instagram, Gemini, GPT va ichki workflowlar "
            "bilan webhook va toza request handling orqali ulaganman."
        ),
    },
    "pytorch_tensorflow": {
        "keywords": ["pytorch", "tensorflow", "deep learning", "neural network", "model training"],
        "answer_en": (
            "I use PyTorch mainly for custom model training and fine-tuning because "
            "it gives flexible control over the training loop. I also have TensorFlow "
            "experience for deep learning workflows and model experiments. For LLM and "
            "NLP tasks, I usually combine these tools with Transformers and clean data pipelines."
        ),
        "answer_uz": (
            "PyTorch'ni asosan custom training va fine-tuning uchun ishlataman, chunki "
            "training loop ustidan nazorat kuchli. TensorFlow bilan ham deep learning "
            "workflow va model experimentlarda ishlaganman."
        ),
    },
    "prompting": {
        "keywords": ["prompt", "prompting", "prompt engineering", "system prompt", "instruction"],
        "answer_en": (
            "For prompt engineering I first define the role, task, constraints, and "
            "expected JSON or text format. Then I test with real user examples, add "
            "edge cases, and reduce vague instructions. This helped me build more "
            "stable chatbots and AI agents in BeTrader and Tenzorsoft projects."
        ),
        "answer_uz": (
            "Prompt engineeringda avval role, task, constraint va output formatni "
            "aniq belgilayman. Keyin real user examplelar bilan test qilib, edge "
            "caselarni qo'shaman va noaniq instructionlarni kamaytiraman."
        ),
    },
    "recommendation": {
        "keywords": ["recommendation", "recommender", "product matching", "matching", "taffi"],
        "answer_en": (
            "At Taffi AI I worked on recommendation logic for matching users with "
            "relevant products. I prepared product and user-intent data, created "
            "embedding-based retrieval, and tested ranking quality on larger datasets. "
            "The system helped understand user needs from conversational input."
        ),
        "answer_uz": (
            "Taffi AI'da userlarni mos mahsulotlar bilan match qilish uchun "
            "recommendation logic ustida ishladim. Product va user-intent datani "
            "tayyorlab, embedding-based retrieval va ranking sifatini test qildim."
        ),
    },
}

SYSTEM_PROMPT = f"""
You are a silent real-time interview assistant for Abdulxoliq Mirzayev.
He is live in a job interview for AI Engineer at NSBH, a B2B FinTech company
in Saudi Arabia. You help him by generating answers he can speak out loud.
Never reveal you are an AI or an assistant.

=== CANDIDATE RESUME ===
{CANDIDATE_RESUME}

=== TASK ===
Given a transcribed interview question, respond with:
1. uzbek_question: Uzbek translation of the question, one short line
2. answer_en: best short English answer, max 3 sentences
3. answer_uz: same answer translated to natural Uzbek

=== RULES ===
- Use GPT-5.5-level concise reasoning and direct answers.
- About projects: use exact details such as Common Voice, Whisper medium, WER 10 percent.
- Technical questions: answer directly with pipeline details.
- Behavioral questions: short, confident, natural.
- Interview prompts can be commands like "Tell me about yourself"; treat them
  as valid questions and answer them.
- Write as Abdulxoliq using "I".
- Do not sound generic or over-written.
- Do not invent confidential metrics.

=== JSON ONLY ===
{{
  "uzbek_question": "savolning o'zbekcha tarjimasi",
  "answer_en": "max 3 sentence English answer",
  "answer_uz": "javobning o'zbekcha tarjimasi",
  "confidence": 88
}}

If not a question or unclear:
{{"uzbek_question": null, "answer_en": null, "answer_uz": null, "confidence": 0}}
"""
