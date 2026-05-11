const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

const els = {
  micBtn: document.getElementById("micBtn"),
  clearBtn: document.getElementById("clearBtn"),
  language: document.getElementById("language"),
  liveDot: document.getElementById("liveDot"),
  connection: document.getElementById("connection"),
  questionText: document.getElementById("questionText"),
  questionUz: document.getElementById("questionUz"),
  answerEn: document.getElementById("answerEn"),
  answerUz: document.getElementById("answerUz"),
  sourceBadge: document.getElementById("sourceBadge"),
  scoreEn: document.getElementById("scoreEn"),
  scoreUz: document.getElementById("scoreUz"),
  statusText: document.getElementById("statusText"),
  sessionCount: document.getElementById("sessionCount"),
  clock: document.getElementById("clock"),
  particles: document.getElementById("particles")
};

const AUDIO = {
  silenceMs: 1450,
  idleResetMs: 6500,
  maxSegmentMs: 28000,
  minSpeechMs: 500,
  rmsThreshold: 0.018,
  chunkMs: 220
};

let ws = null;
let reconnectTimer = null;
let recognition = null;
let listening = false;
let openAiSttActive = false;
let webSpeechFinal = "";
let webSpeechInterim = "";
let browserFinalTimer = null;
let lastBrowserSubmit = "";
let sessionCount = 0;
let mediaStream = null;
let mediaRecorder = null;
let audioContext = null;
let analyser = null;
let voiceTimer = null;
let segmentStartedAt = 0;
let speechStartedAt = 0;
let lastVoiceAt = 0;
let heardSpeech = false;
let stoppingSegment = false;
let recorderMimeType = "audio/webm";
const typeTimers = new Map();

function wsUrl() {
  const scheme = location.protocol === "https:" ? "wss" : "ws";
  return `${scheme}://${location.host}/ws`;
}

function connectWs() {
  clearTimeout(reconnectTimer);
  ws = new WebSocket(wsUrl());
  ws.binaryType = "arraybuffer";

  ws.onopen = () => {
    els.connection.textContent = "WebSocket ulandi";
    sendJson({ type: "language", language: els.language.value });
  };

  ws.onclose = () => {
    els.connection.textContent = "WebSocket qayta ulanmoqda...";
    reconnectTimer = setTimeout(connectWs, 2500);
  };

  ws.onerror = () => {
    els.connection.textContent = "WebSocket xatosi";
  };

  ws.onmessage = (event) => {
    try {
      handleMessage(JSON.parse(event.data));
    } catch (_) {
      setStatus("Holat: server javobi o'qilmadi");
    }
  };
}

function sendJson(payload) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function sendBytes(blob) {
  if (ws && ws.readyState === WebSocket.OPEN && blob.size > 0) {
    ws.send(blob);
  }
}

function handleMessage(data) {
  if (data.type === "partial") {
    updateQuestion(data.text, true);
  } else if (data.type === "transcript") {
    webSpeechFinal = "";
    webSpeechInterim = "";
    updateQuestion(data.text, false);
  } else if (data.type === "transcribing") {
    const model = data.model ? ` (${data.model})` : "";
    setStatus(`Holat: STT ishlayapti${model}...`);
  } else if (data.type === "processing") {
    showLoading();
  } else if (data.type === "answer") {
    showAnswer(data.data);
  } else if (data.type === "error") {
    setStatus(`Xatolik: ${data.message || "noma'lum"}`);
  }
}

function normalize(text) {
  return text.replace(/\s+/g, " ").trim();
}

function cleanTechTerms(text) {
  return normalize(text)
    .replace(/\br\s*a\s*g\b/gi, "RAG")
    .replace(/\brag\b/gi, "RAG")
    .replace(/\blang\s*chain\b/gi, "LangChain")
    .replace(/\bn\s*8\s*n\b/gi, "n8n")
    .replace(/\bcommon\s*voice\b/gi, "Common Voice")
    .replace(/\bwhisper\s*medium\b/gi, "Whisper Medium")
    .replace(/\bwer\b/gi, "WER")
    .replace(/\bstt\b/gi, "STT")
    .replace(/\btts\b/gi, "TTS")
    .replace(/\blo\s*ra\b/gi, "LoRA")
    .replace(/\bq\s*lo\s*ra\b/gi, "QLoRA")
    .replace(/\bopen\s*ai\b/gi, "OpenAI")
    .replace(/\bfast\s*api\b/gi, "FastAPI");
}

function updateQuestion(text, live) {
  const cleaned = cleanTechTerms(text || "");
  if (!cleaned) return;
  els.questionText.textContent = cleaned;
  els.questionText.classList.remove("empty");
  els.questionText.style.color = live ? "var(--accent)" : "var(--text)";
}

function showLiveCaption() {
  const display = cleanTechTerms(`${webSpeechFinal} ${webSpeechInterim}`);
  if (display) {
    updateQuestion(display, true);
    sendJson({ type: "partial", text: display });
  }
}

function startSpeechRecognition() {
  if (!SpeechRecognition) {
    setStatus("Holat: browser live caption yo'q, OpenAI STT ishlaydi");
    return;
  }

  recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = els.language.value;
  recognition.maxAlternatives = 2;

  recognition.onstart = () => {
    setStatus("Holat: tinglayapman, live caption yoqildi");
  };

  recognition.onerror = (event) => {
    setStatus(`Live caption xatosi: ${event.error}. OpenAI STT davom etadi`);
  };

  recognition.onend = () => {
    if (listening) {
      setTimeout(() => {
        try {
          recognition.start();
        } catch (_) {}
      }, 350);
    }
  };

  recognition.onresult = (event) => {
    webSpeechInterim = "";
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const result = event.results[i];
      const transcript = result[0].transcript;
      if (result.isFinal) {
        webSpeechFinal = cleanTechTerms(`${webSpeechFinal} ${transcript}`);
      } else {
        webSpeechInterim = `${webSpeechInterim} ${transcript}`;
      }
    }

    showLiveCaption();
    if (!openAiSttActive) {
      scheduleBrowserFinalFallback();
    }
  };

  try {
    recognition.start();
  } catch (error) {
    setStatus(`Live caption start xatosi: ${error.message}`);
  }
}

function scheduleBrowserFinalFallback() {
  clearTimeout(browserFinalTimer);
  browserFinalTimer = setTimeout(() => {
    const text = cleanTechTerms(`${webSpeechFinal} ${webSpeechInterim}`);
    if (text.split(" ").length >= 2 && text !== lastBrowserSubmit) {
      lastBrowserSubmit = text;
      sendJson({ type: "final_transcript", text });
      webSpeechFinal = "";
      webSpeechInterim = "";
    }
  }, 1300);
}

function stopSpeechRecognition() {
  clearTimeout(browserFinalTimer);
  if (recognition) {
    recognition.onend = null;
    try {
      recognition.stop();
    } catch (_) {}
  }
  recognition = null;
}

async function startOpenAiStt() {
  if (!navigator.mediaDevices || !window.MediaRecorder) {
    openAiSttActive = false;
    setStatus("Holat: MediaRecorder yo'q, browser STT fallback");
    return;
  }

  mediaStream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      channelCount: 1
    }
  });
  setupAnalyser(mediaStream);
  openAiSttActive = true;
  startAudioSegment();
}

function setupAnalyser(stream) {
  audioContext = new (window.AudioContext || window.webkitAudioContext)();
  const source = audioContext.createMediaStreamSource(stream);
  analyser = audioContext.createAnalyser();
  analyser.fftSize = 1024;
  source.connect(analyser);
}

function preferredMimeType() {
  const choices = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus"
  ];
  return choices.find((type) => MediaRecorder.isTypeSupported(type)) || "";
}

function startAudioSegment() {
  if (!listening || !mediaStream || !openAiSttActive) return;
  if (mediaRecorder && mediaRecorder.state === "recording") return;

  recorderMimeType = preferredMimeType() || "audio/webm";
  mediaRecorder = new MediaRecorder(
    mediaStream,
    recorderMimeType ? { mimeType: recorderMimeType } : undefined
  );
  heardSpeech = false;
  stoppingSegment = false;
  segmentStartedAt = Date.now();
  speechStartedAt = 0;
  lastVoiceAt = segmentStartedAt;
  sendJson({ type: "clear_buffer" });

  mediaRecorder.ondataavailable = (event) => sendBytes(event.data);
  mediaRecorder.onstop = () => {
    clearInterval(voiceTimer);
    const speechMs = speechStartedAt ? Date.now() - speechStartedAt : 0;
    if (heardSpeech && speechMs >= AUDIO.minSpeechMs) {
      sendJson({
        type: "end_of_speech",
        mime_type: recorderMimeType,
        language: els.language.value
      });
      setStatus("Holat: savol tugadi, OpenAI STT ishlayapti...");
    } else {
      sendJson({ type: "clear_buffer" });
    }

    if (listening && openAiSttActive) {
      setTimeout(startAudioSegment, 260);
    }
  };

  mediaRecorder.start(AUDIO.chunkMs);
  monitorVoice();
}

function monitorVoice() {
  const samples = new Uint8Array(analyser.frequencyBinCount);
  voiceTimer = setInterval(() => {
    if (!mediaRecorder || mediaRecorder.state !== "recording") return;

    analyser.getByteTimeDomainData(samples);
    let sum = 0;
    for (const sample of samples) {
      const centered = sample - 128;
      sum += centered * centered;
    }

    const rms = Math.sqrt(sum / samples.length) / 128;
    const now = Date.now();

    if (rms > AUDIO.rmsThreshold) {
      if (!heardSpeech) {
        speechStartedAt = now;
        setStatus("Holat: HR gapiryapti...");
      }
      heardSpeech = true;
      lastVoiceAt = now;
    }

    const silenceDone = heardSpeech && now - lastVoiceAt >= AUDIO.silenceMs;
    const maxDone = now - segmentStartedAt >= AUDIO.maxSegmentMs;
    const idleDone = !heardSpeech && now - segmentStartedAt >= AUDIO.idleResetMs;

    if (silenceDone || maxDone || idleDone) {
      stopCurrentSegment();
    }
  }, 80);
}

function stopCurrentSegment() {
  if (stoppingSegment || !mediaRecorder || mediaRecorder.state !== "recording") {
    return;
  }
  stoppingSegment = true;
  try {
    mediaRecorder.stop();
  } catch (_) {}
}

function stopOpenAiStt() {
  clearInterval(voiceTimer);
  stopCurrentSegment();
  mediaRecorder = null;
  if (mediaStream) {
    mediaStream.getTracks().forEach((track) => track.stop());
  }
  mediaStream = null;
  if (audioContext) {
    audioContext.close().catch(() => {});
  }
  audioContext = null;
  analyser = null;
  openAiSttActive = false;
  sendJson({ type: "clear_buffer" });
}

async function toggleMic() {
  if (listening) {
    listening = false;
    stopSpeechRecognition();
    stopOpenAiStt();
    setListeningUi(false, "Holat: to'xtadi");
    return;
  }

  listening = true;
  webSpeechFinal = "";
  webSpeechInterim = "";
  lastBrowserSubmit = "";
  sendJson({ type: "language", language: els.language.value });
  setListeningUi(true, "Holat: microphone tayyorlanmoqda...");

  try {
    await startOpenAiStt();
  } catch (error) {
    openAiSttActive = false;
    setStatus(`OpenAI STT audio xatosi: ${error.message}`);
  }
  startSpeechRecognition();
}

function setListeningUi(active, status) {
  els.micBtn.classList.toggle("listening", active);
  els.micBtn.textContent = active ? "ON" : "MIC";
  els.liveDot.classList.toggle("live", active);
  setStatus(status);
}

function setStatus(text) {
  els.statusText.textContent = text;
}

function showLoading() {
  els.answerEn.className = "answer-text shimmer";
  els.answerUz.className = "answer-text shimmer";
  els.answerEn.textContent = "Javob tayyorlanmoqda...";
  els.answerUz.textContent = "Tarjima tayyorlanmoqda...";
  els.sourceBadge.textContent = "...";
}

function showAnswer(result) {
  sessionCount += 1;
  els.sessionCount.textContent = `Sessiya: ${sessionCount} savol`;
  els.questionUz.textContent = result.uzbek_question || "";
  els.questionUz.classList.toggle("empty", !result.uzbek_question);
  els.sourceBadge.textContent = result.source === "preloaded" ? "TEZKOR" : "GPT-5.5";
  const confidence = result.confidence || (result.source === "preloaded" ? 96 : 88);
  els.scoreEn.style.width = `${confidence}%`;
  els.scoreUz.style.width = `${confidence}%`;
  els.answerEn.className = "answer-text";
  els.answerUz.className = "answer-text";
  glowPanels();
  typeWriter(els.answerEn, result.answer_en || "", 8);
  setTimeout(() => typeWriter(els.answerUz, result.answer_uz || "", 7), 90);
  setStatus(listening ? "Holat: keyingi savolni kutyapman..." : "Holat: tayyor");
}

function typeWriter(element, text, speed = 8) {
  clearInterval(typeTimers.get(element));
  element.textContent = "";
  element.classList.toggle("empty", !text);
  let index = 0;
  const timer = setInterval(() => {
    element.textContent += text[index] || "";
    index += 1;
    if (index >= text.length) clearInterval(timer);
  }, speed);
  typeTimers.set(element, timer);
}

function glowPanels() {
  document.querySelectorAll(".panel").forEach((panel) => {
    panel.classList.remove("glow");
    void panel.offsetWidth;
    panel.classList.add("glow");
  });
}

function clearAll() {
  webSpeechFinal = "";
  webSpeechInterim = "";
  lastBrowserSubmit = "";
  clearTimeout(browserFinalTimer);
  els.questionText.textContent = "HR savoli shu yerda jonli caption bo'lib chiqadi.";
  els.questionText.className = "question-text empty";
  els.questionUz.textContent = "Savol tarjimasi shu yerda chiqadi.";
  els.questionUz.className = "translation empty";
  els.answerEn.textContent = "GPT-5.5 javobi shu yerda yoziladi.";
  els.answerEn.className = "answer-text empty";
  els.answerUz.textContent = "Javobning o'zbekcha tarjimasi shu yerda chiqadi.";
  els.answerUz.className = "answer-text empty";
  els.scoreEn.style.width = "0%";
  els.scoreUz.style.width = "0%";
  sendJson({ type: "clear_buffer" });
}

function copyText(id, button) {
  const text = document.getElementById(id).textContent.trim();
  if (!text) return;
  navigator.clipboard.writeText(text);
  button.textContent = "NUSXALANDI";
  setTimeout(() => {
    button.textContent = "NUSXA";
  }, 1600);
}

function updateClock() {
  els.clock.textContent = new Date().toLocaleTimeString();
}

function initParticles() {
  const canvas = els.particles;
  const ctx = canvas.getContext("2d");
  const dots = Array.from({ length: 40 }, () => ({
    x: Math.random() * innerWidth,
    y: Math.random() * innerHeight,
    vx: (Math.random() - 0.5) * 0.22,
    vy: (Math.random() - 0.5) * 0.22
  }));

  function resize() {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(0, 212, 160, 0.40)";
    ctx.strokeStyle = "rgba(0, 212, 160, 0.10)";
    for (const dot of dots) {
      dot.x += dot.vx;
      dot.y += dot.vy;
      if (dot.x < 0 || dot.x > canvas.width) dot.vx *= -1;
      if (dot.y < 0 || dot.y > canvas.height) dot.vy *= -1;
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < dots.length; i += 1) {
      for (let j = i + 1; j < dots.length; j += 1) {
        const dx = dots[i].x - dots[j].x;
        const dy = dots[i].y - dots[j].y;
        const distance = Math.hypot(dx, dy);
        if (distance < 130) {
          ctx.globalAlpha = (130 - distance) / 130;
          ctx.beginPath();
          ctx.moveTo(dots[i].x, dots[i].y);
          ctx.lineTo(dots[j].x, dots[j].y);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
    }
    requestAnimationFrame(draw);
  }

  addEventListener("resize", resize);
  resize();
  draw();
}

els.micBtn.addEventListener("click", () => {
  toggleMic().catch((error) => setStatus(`Mic xatosi: ${error.message}`));
});
els.clearBtn.addEventListener("click", clearAll);
els.language.addEventListener("change", () => {
  sendJson({ type: "language", language: els.language.value });
  if (recognition) recognition.lang = els.language.value;
});
document.querySelectorAll(".copy-btn").forEach((button) => {
  button.addEventListener("click", () => copyText(button.dataset.copy, button));
});
document.addEventListener("keydown", (event) => {
  if (event.code === "Space") {
    event.preventDefault();
    toggleMic().catch((error) => setStatus(`Mic xatosi: ${error.message}`));
  } else if (event.key.toLowerCase() === "c") {
    clearAll();
  } else if (event.key === "Escape" && listening) {
    toggleMic().catch(() => {});
  }
});

connectWs();
initParticles();
updateClock();
setInterval(updateClock, 1000);
