const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

const captionEl = document.getElementById("caption");
const uzbekEl = document.getElementById("uzbek");
const answerEl = document.getElementById("answer");
const answerUzbekEl = document.getElementById("answerUzbek");
const statusEl = document.getElementById("status");
const sttModeEl = document.getElementById("sttMode");
const startBtn = document.getElementById("startBtn");
const micToggleBtn = document.getElementById("micToggleBtn");
const clearBtn = document.getElementById("clearBtn");
const copyBtn = document.getElementById("copyBtn");
const nowBtn = document.getElementById("nowBtn");
const langSelect = document.getElementById("langSelect");

let recognition = null;
let listening = false;
let paused = false;
let micEnabled = false;
let finalTranscript = "";
let latestCaption = "";
let lastSent = "";
let silenceTimer = null;
let requestInFlight = false;
let sttMode = "browser";
let mediaStream = null;
let mediaRecorder = null;
let audioChunks = [];
let audioContext = null;
let analyser = null;
let silenceCheckTimer = null;
let segmentStartedAt = 0;
let lastVoiceAt = 0;
let heardSpeech = false;
let recorderStopping = false;

const CONFIG = window.INTERVIEW_CONFIG || {};
const INTERIM_SILENCE_MS = Number(CONFIG.interimSilenceMs || 450);
const FINAL_SILENCE_MS = Number(CONFIG.finalSilenceMs || 180);
const RESTART_DELAY_MS = Number(CONFIG.restartDelayMs || 80);
const RECORDER_SILENCE_MS = 700;
const RECORDER_MAX_MS = 12000;
const MIN_AUDIO_BYTES = 1400;
const IS_MOBILE = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

function setStatus(text, mode = "ready") {
  statusEl.textContent = text;
  statusEl.dataset.mode = mode;
}

function setSttMode(text) {
  if (sttModeEl) {
    sttModeEl.textContent = text;
  }
}

function setText(el, text, emptyText) {
  el.textContent = text || emptyText;
  el.classList.toggle("empty", !text);
}

function resetSilenceTimer(delayMs = INTERIM_SILENCE_MS) {
  window.clearTimeout(silenceTimer);
  silenceTimer = window.setTimeout(sendQuestion, delayMs);
}

function normalize(text) {
  return text.replace(/\s+/g, " ").trim();
}

function boostTechTerms(text) {
  return normalize(text)
    .replace(/\br\s*a\s*g\b/gi, "RAG")
    .replace(/\brag\b/gi, "RAG")
    .replace(/\blang\s*chain\b/gi, "LangChain")
    .replace(/\bn\s*8\s*n\b/gi, "n8n")
    .replace(/\bn\s*eight\s*n\b/gi, "n8n")
    .replace(/\bmake dot com\b/gi, "Make")
    .replace(/\bcommon\s*voice\b/gi, "Common Voice")
    .replace(/\bwhisper\s*medium\b/gi, "Whisper Medium")
    .replace(/\bwer\b/gi, "WER")
    .replace(/\bstt\b/gi, "STT")
    .replace(/\btts\b/gi, "TTS")
    .replace(/\blo\s*ra\b/gi, "LoRA")
    .replace(/\bq\s*lo\s*ra\b/gi, "QLoRA")
    .replace(/\bopen\s*ai\b/gi, "OpenAI")
    .replace(/\bfast\s*api\b/gi, "FastAPI")
    .replace(/\btensor\s*flow\b/gi, "TensorFlow")
    .replace(/\bpie\s*line\b/gi, "pipeline")
    .replace(/\b\u0440\u0430\u0433\b/gi, "RAG")
    .replace(/\b\u043b\u0430\u043d\u0433\s*\u0447\u0435\u0439\u043d\b/gi, "LangChain")
    .replace(/\b\u0434\u043e\u043a\u0435\u0440\b/gi, "Docker")
    .replace(/\b\u043e\u043f\u0435\u043d\s*\u0430\u0438\b/gi, "OpenAI");
}

function bestAlternative(result) {
  let best = result[0];
  for (let i = 1; i < result.length; i += 1) {
    if ((result[i].confidence || 0) > (best.confidence || 0)) {
      best = result[i];
    }
  }
  return best.transcript;
}

function canUseBrowserSpeech() {
  return Boolean(SpeechRecognition) && !IS_MOBILE;
}

function ensureRecognition() {
  if (!SpeechRecognition) {
    return null;
  }

  if (recognition) {
    return recognition;
  }

  recognition = new SpeechRecognition();
  recognition.lang = langSelect ? langSelect.value : "en-US";
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 3;

  recognition.onstart = () => {
    listening = true;
    micEnabled = true;
    paused = false;
    startBtn.textContent = "LISTENING";
    startBtn.disabled = true;
    micToggleBtn.disabled = false;
    micToggleBtn.textContent = "MIC OFF";
    setSttMode("STT: browser live captions");
    setStatus("LISTENING", "live");
  };

  recognition.onerror = (event) => {
    setStatus(event.error.toUpperCase(), "error");
    if (["network", "service-not-allowed", "language-not-supported"].includes(event.error)) {
      listening = false;
      try {
        recognition.stop();
      } catch (_error) {
        // Ignore browser-specific duplicate stop errors.
      }
      if (micEnabled) {
        startRecorderMic();
      }
    }
  };

  recognition.onend = () => {
    if (micEnabled && listening && !paused) {
      window.setTimeout(() => recognition.start(), RESTART_DELAY_MS);
      return;
    }
    startBtn.textContent = "START MIC";
    startBtn.disabled = false;
    micToggleBtn.disabled = !recognition;
    micToggleBtn.textContent = "MIC ON";
    setStatus(micEnabled ? "READY" : "MIC OFF", micEnabled ? "ready" : "muted");
  };

  recognition.onresult = (event) => {
    let interim = "";
    let hasFinal = false;
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const text = bestAlternative(event.results[i]);
      if (event.results[i].isFinal) {
        finalTranscript = boostTechTerms(`${finalTranscript} ${text}`);
        hasFinal = true;
      } else {
        interim = `${interim} ${text}`;
      }
    }

    latestCaption = boostTechTerms(`${finalTranscript} ${interim}`);
    if (latestCaption) {
      setText(captionEl, latestCaption, "");
      setStatus("CAPTIONING", "live");
      resetSilenceTimer(hasFinal ? FINAL_SILENCE_MS : INTERIM_SILENCE_MS);
    }
  };

  return recognition;
}

async function sendQuestion() {
  const question = boostTechTerms(latestCaption || finalTranscript);
  if (!question || question.split(" ").length < 2 || question === lastSent || requestInFlight) {
    return;
  }

  lastSent = question;
  requestInFlight = true;
  finalTranscript = "";
  latestCaption = "";
  setStatus("GPT WRITING", "thinking");
  setText(uzbekEl, "Tarjima yozilmoqda...", "");
  setText(answerEl, "Professional javob tayyorlanmoqda...", "");
  setText(answerUzbekEl, "Javob tarjimasi tayyorlanmoqda...", "");

  try {
    await streamAnswer(question);
    setStatus("LISTENING", "live");
  } catch (error) {
    setText(answerEl, `Network error: ${error.message}`, "");
    setStatus("ERROR", "error");
  } finally {
    requestInFlight = false;
  }
}

async function streamAnswer(question) {
  const response = await fetch("/api/answer-stream", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question })
  });

  if (!response.ok || !response.body) {
    const data = await response.json();
    setText(answerEl, data.answer || "Backend xatolik berdi.", "");
    setStatus("ERROR", "error");
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  setText(captionEl, question, "");

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    buffer += decoder.decode(value, { stream: true });
    renderStreamBuffer(buffer);
  }

  buffer += decoder.decode();
  renderStreamBuffer(buffer);
}

function renderStreamBuffer(buffer) {
  const normalized = buffer.replace(/\r/g, "");
  const answerMatch = normalized.match(/ANSWER:\s*([\s\S]*?)(?:\n\s*ANSWER_UZBEK:|\n\s*QUESTION_UZBEK:|$)/i);
  const answerUzbekMatch = normalized.match(/ANSWER_UZBEK:\s*([\s\S]*?)(?:\n\s*QUESTION_UZBEK:|$)/i);
  const uzbekMatch = normalized.match(/QUESTION_UZBEK:\s*([\s\S]*?)$/i);

  if (answerMatch) {
    setText(answerEl, answerMatch[1].trimStart(), "Javob kerak emas deb topildi.");
  } else {
    setText(answerEl, "Javob yozilmoqda...", "");
  }

  if (uzbekMatch) {
    setText(uzbekEl, normalize(uzbekMatch[1]), "Bu matn savol emas yoki aniq eshitilmadi.");
  }

  if (answerUzbekMatch) {
    setText(answerUzbekEl, answerUzbekMatch[1].trimStart(), "Javob tarjimasi kerak emas deb topildi.");
  }
}

function startMic() {
  if (canUseBrowserSpeech()) {
    startBrowserSpeechMic();
    return;
  }

  startRecorderMic();
}

function startBrowserSpeechMic() {
  const rec = ensureRecognition();
  if (!rec) {
    startRecorderMic();
    return;
  }
  sttMode = "browser";
  micEnabled = true;
  listening = true;
  paused = false;
  try {
    rec.start();
  } catch (_error) {
    setStatus("LISTENING", "live");
  }
}

function stopMic() {
  micEnabled = false;
  listening = false;
  paused = true;
  window.clearTimeout(silenceTimer);
  stopBrowserSpeechMic();
  stopRecorderMic();
  startBtn.textContent = "START MIC";
  startBtn.disabled = false;
  micToggleBtn.disabled = false;
  micToggleBtn.textContent = "MIC ON";
  setStatus("MIC OFF", "muted");
}

function stopBrowserSpeechMic() {
  if (recognition) {
    try {
      recognition.stop();
    } catch (_error) {
      // Ignore duplicate stop calls from mobile browsers.
    }
  }
}

async function startRecorderMic() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
    setStatus("HTTPS KERAK", "error");
    setText(
      captionEl,
      "Telefonda microphone uchun HTTPS kerak. Railway deploy URL yoki HTTPS tunnel orqali oching.",
      ""
    );
    return;
  }

  sttMode = "recorder";
  micEnabled = true;
  paused = false;
  startBtn.textContent = "RECORDING";
  startBtn.disabled = true;
  micToggleBtn.disabled = false;
  micToggleBtn.textContent = "MIC OFF";
  setSttMode("STT: OpenAI transcription fallback");
  setStatus("MOBILE MIC", "live");

  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
      }
    });
    setupAudioAnalyser(mediaStream);
    startRecorderSegment();
    startSilenceMonitor();
  } catch (error) {
    setStatus("MIC ERROR", "error");
    setText(captionEl, `Mikrofon ochilmadi: ${error.message}`, "");
    stopMic();
  }
}

function preferredMimeType() {
  const types = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/mpeg"
  ];
  return types.find((type) => MediaRecorder.isTypeSupported(type)) || "";
}

function extensionForMime(type) {
  if (type.includes("mp4")) {
    return "mp4";
  }
  if (type.includes("mpeg")) {
    return "mp3";
  }
  return "webm";
}

function setupAudioAnalyser(stream) {
  audioContext = new (window.AudioContext || window.webkitAudioContext)();
  const source = audioContext.createMediaStreamSource(stream);
  analyser = audioContext.createAnalyser();
  analyser.fftSize = 1024;
  source.connect(analyser);
}

function startRecorderSegment() {
  if (!micEnabled || !mediaStream) {
    return;
  }

  audioChunks = [];
  heardSpeech = false;
  recorderStopping = false;
  segmentStartedAt = Date.now();
  lastVoiceAt = segmentStartedAt;

  const mimeType = preferredMimeType();
  mediaRecorder = new MediaRecorder(
    mediaStream,
    mimeType ? { mimeType } : undefined
  );

  mediaRecorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) {
      audioChunks.push(event.data);
    }
  };

  mediaRecorder.onstop = () => {
    const chunks = audioChunks;
    const type = mediaRecorder?.mimeType || mimeType || "audio/webm";
    mediaRecorder = null;
    handleRecordedSegment(chunks, type);
  };

  mediaRecorder.start();
}

function startSilenceMonitor() {
  window.clearInterval(silenceCheckTimer);
  const samples = new Uint8Array(analyser.frequencyBinCount);

  silenceCheckTimer = window.setInterval(() => {
    if (!micEnabled || !analyser || !mediaRecorder || mediaRecorder.state !== "recording") {
      return;
    }

    analyser.getByteTimeDomainData(samples);
    let sum = 0;
    for (let i = 0; i < samples.length; i += 1) {
      const centered = samples[i] - 128;
      sum += centered * centered;
    }

    const rms = Math.sqrt(sum / samples.length) / 128;
    const now = Date.now();
    if (rms > 0.025) {
      heardSpeech = true;
      lastVoiceAt = now;
      setStatus("RECORDING", "live");
    }

    const silentEnough = heardSpeech && now - lastVoiceAt > RECORDER_SILENCE_MS;
    const tooLong = now - segmentStartedAt > RECORDER_MAX_MS;
    if ((silentEnough || tooLong) && !recorderStopping) {
      recorderStopping = true;
      mediaRecorder.stop();
    }
  }, 80);
}

async function handleRecordedSegment(chunks, mimeType) {
  if (!micEnabled) {
    return;
  }

  if (!heardSpeech) {
    window.setTimeout(startRecorderSegment, 120);
    return;
  }

  const blob = new Blob(chunks, { type: mimeType });
  if (blob.size < MIN_AUDIO_BYTES) {
    window.setTimeout(startRecorderSegment, 120);
    return;
  }

  setStatus("TRANSCRIBING", "thinking");
  try {
    const transcript = await transcribeAudio(blob, mimeType);
    const text = boostTechTerms(transcript);
    if (text && text.split(" ").length >= 2) {
      latestCaption = text;
      finalTranscript = text;
      setText(captionEl, text, "");
      await sendQuestion();
    }
  } catch (error) {
    setStatus("STT ERROR", "error");
    setText(captionEl, `STT xatosi: ${error.message}`, "");
  } finally {
    if (micEnabled) {
      window.setTimeout(startRecorderSegment, 160);
    }
  }
}

async function transcribeAudio(blob, mimeType) {
  const formData = new FormData();
  formData.append("audio", blob, `speech.${extensionForMime(mimeType)}`);
  formData.append("language", langSelect ? langSelect.value : "en-US");

  const response = await fetch("/api/transcribe", {
    method: "POST",
    body: formData
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Transcription failed");
  }

  return data.text || "";
}

function stopRecorderMic() {
  window.clearInterval(silenceCheckTimer);
  silenceCheckTimer = null;

  if (mediaRecorder && mediaRecorder.state === "recording") {
    try {
      mediaRecorder.stop();
    } catch (_error) {
      // Ignore duplicate stop calls.
    }
  }
  mediaRecorder = null;

  if (mediaStream) {
    mediaStream.getTracks().forEach((track) => track.stop());
    mediaStream = null;
  }

  if (audioContext) {
    audioContext.close().catch(() => {});
    audioContext = null;
  }
  analyser = null;
}

startBtn.addEventListener("click", startMic);

micToggleBtn.addEventListener("click", () => {
  if (micEnabled) {
    stopMic();
  } else {
    startMic();
  }
});

clearBtn.addEventListener("click", () => {
  finalTranscript = "";
  latestCaption = "";
  lastSent = "";
  window.clearTimeout(silenceTimer);
  setText(captionEl, "", "START MIC bosilgandan keyin HR gaplari shu yerda jonli chiqadi.");
  setText(uzbekEl, "", "Savol tugagandan keyin tarjima chiqadi.");
  setText(answerEl, "", "GPT javobi shu oynada chiqadi.");
  setText(answerUzbekEl, "", "Inglizcha javobning o'zbekcha tarjimasi shu yerda chiqadi.");
});

nowBtn.addEventListener("click", () => {
  window.clearTimeout(silenceTimer);
  sendQuestion();
});

if (langSelect) {
  langSelect.addEventListener("change", () => {
    if (!recognition) {
      return;
    }
    recognition.lang = langSelect.value;
    if (listening && !paused) {
      recognition.stop();
    }
  });
}

copyBtn.addEventListener("click", async () => {
  const text = answerEl.textContent.trim();
  if (!text || answerEl.classList.contains("empty")) {
    return;
  }
  await navigator.clipboard.writeText(text);
  copyBtn.textContent = "COPIED";
  window.setTimeout(() => {
    copyBtn.textContent = "COPY ANSWER";
  }, 1500);
});

fetch("/api/health")
  .then((response) => response.json())
  .then((data) => {
    setSttMode(`STT: ${IS_MOBILE ? data.transcribe_model : data.stt_model}`);
    if (!data.openai_key_configured) {
      setStatus("API KEY KERAK", "error");
    }
  })
  .catch(() => setStatus("BACKEND?", "error"));
