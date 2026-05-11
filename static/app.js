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

let ws = null;
let reconnectTimer = null;
let recognition = null;
let listening = false;
let useRecorderFallback = false;
let accumulatedFinal = "";
let currentInterim = "";
let lastSubmitted = "";
let finalDebounce = null;
let sessionCount = 0;
let mediaStream = null;
let mediaRecorder = null;
let audioContext = null;
let analyser = null;
let silenceTimer = null;
let heardSpeech = false;
let lastVoiceAt = 0;
let recorderMimeType = "audio/webm";
const typeTimers = new Map();

function wsUrl() {
  const scheme = location.protocol === "https:" ? "wss" : "ws";
  return `${scheme}://${location.host}/ws`;
}

function connectWs() {
  ws = new WebSocket(wsUrl());
  ws.binaryType = "arraybuffer";

  ws.onopen = () => {
    els.connection.textContent = "WebSocket ulandi";
    sendJson({ type: "language", language: els.language.value });
  };

  ws.onclose = () => {
    els.connection.textContent = "WebSocket qayta ulanmoqda...";
    reconnectTimer = setTimeout(connectWs, 3000);
  };

  ws.onerror = () => {
    els.connection.textContent = "WebSocket xatosi";
  };

  ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    handleMessage(data);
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
    updateQuestion(data.text, false);
  } else if (data.type === "transcribing") {
    setStatus("Holat: audio matnga aylantirilmoqda...");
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
  const cleaned = cleanTechTerms(text);
  if (!cleaned) return;
  els.questionText.textContent = cleaned;
  els.questionText.classList.remove("empty");
  els.questionText.style.color = live ? "var(--accent)" : "var(--text)";
}

function scheduleFinalSubmit() {
  clearTimeout(finalDebounce);
  finalDebounce = setTimeout(() => {
    const finalText = cleanTechTerms(accumulatedFinal);
    if (finalText.split(" ").length >= 2 && finalText !== lastSubmitted) {
      lastSubmitted = finalText;
      sendJson({ type: "final_transcript", text: finalText });
      accumulatedFinal = "";
      currentInterim = "";
    }
  }, 850);
}

function startSpeechRecognition() {
  if (!SpeechRecognition || useRecorderFallback) {
    startRecorderFallback().catch((error) => setStatus(`Mic xatosi: ${error.message}`));
    return;
  }

  recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = els.language.value;
  recognition.maxAlternatives = 3;

  recognition.onstart = () => {
    setListeningUi(true, "Holat: tinglayapman...");
  };

  recognition.onerror = (event) => {
    if (["network", "not-allowed", "service-not-allowed"].includes(event.error)) {
      useRecorderFallback = true;
      stopSpeechRecognition(false);
      startRecorderFallback();
      return;
    }
    setStatus(`STT xatosi: ${event.error}`);
  };

  recognition.onend = () => {
    if (listening && !useRecorderFallback) {
      setTimeout(() => recognition.start(), 300);
    }
  };

  recognition.onresult = (event) => {
    currentInterim = "";
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const result = event.results[i];
      const transcript = result[0].transcript;
      if (result.isFinal) {
        accumulatedFinal = cleanTechTerms(`${accumulatedFinal} ${transcript}`);
        scheduleFinalSubmit();
      } else {
        currentInterim = `${currentInterim} ${transcript}`;
      }
    }

    const display = cleanTechTerms(`${accumulatedFinal} ${currentInterim}`);
    if (display) {
      updateQuestion(display, true);
      sendJson({ type: "partial", text: display });
    }
  };

  try {
    recognition.start();
  } catch (error) {
    setStatus(`STT start xatosi: ${error.message}`);
  }
}

function stopSpeechRecognition(updateUi = true) {
  if (recognition) {
    try {
      recognition.stop();
    } catch (_) {}
  }
  if (updateUi) setListeningUi(false, "Holat: to'xtadi");
}

async function startRecorderFallback() {
  if (!navigator.mediaDevices || !window.MediaRecorder) {
    setStatus("Holat: microphone uchun HTTPS kerak");
    return;
  }

  mediaStream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
  });
  setupAnalyser(mediaStream);
  setListeningUi(true, "Holat: fallback STT yozmoqda...");
  startRecorder();
}

function setupAnalyser(stream) {
  audioContext = new (window.AudioContext || window.webkitAudioContext)();
  const source = audioContext.createMediaStreamSource(stream);
  analyser = audioContext.createAnalyser();
  analyser.fftSize = 1024;
  source.connect(analyser);
}

function preferredMimeType() {
  const choices = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];
  return choices.find((type) => MediaRecorder.isTypeSupported(type)) || "";
}

function startRecorder() {
  recorderMimeType = preferredMimeType() || "audio/webm";
  mediaRecorder = new MediaRecorder(
    mediaStream,
    recorderMimeType ? { mimeType: recorderMimeType } : undefined
  );
  heardSpeech = false;
  lastVoiceAt = Date.now();

  mediaRecorder.ondataavailable = (event) => sendBytes(event.data);
  mediaRecorder.onstop = () => {
    clearInterval(silenceTimer);
    if (heardSpeech) {
      sendJson({
        type: "end_of_speech",
        mime_type: recorderMimeType,
        language: els.language.value
      });
    } else {
      sendJson({ type: "clear_buffer" });
    }
    if (listening && useRecorderFallback) {
      setTimeout(startRecorder, 220);
    }
  };

  mediaRecorder.start(250);
  monitorSilence();
}

function monitorSilence() {
  const samples = new Uint8Array(analyser.frequencyBinCount);
  const startedAt = Date.now();
  silenceTimer = setInterval(() => {
    if (!mediaRecorder || mediaRecorder.state !== "recording") return;
    analyser.getByteTimeDomainData(samples);
    let sum = 0;
    for (const sample of samples) {
      const centered = sample - 128;
      sum += centered * centered;
    }
    const rms = Math.sqrt(sum / samples.length) / 128;
    const now = Date.now();
    if (rms > 0.025) {
      heardSpeech = true;
      lastVoiceAt = now;
    }
    if ((heardSpeech && now - lastVoiceAt > 900) || now - startedAt > 12000) {
      mediaRecorder.stop();
    }
  }, 90);
}

function stopRecorderFallback() {
  clearInterval(silenceTimer);
  if (mediaRecorder && mediaRecorder.state === "recording") {
    mediaRecorder.stop();
  }
  mediaRecorder = null;
  if (mediaStream) {
    mediaStream.getTracks().forEach((track) => track.stop());
  }
  mediaStream = null;
  if (audioContext) {
    audioContext.close().catch(() => {});
  }
  audioContext = null;
}

function toggleMic() {
  if (listening) {
    listening = false;
    clearTimeout(finalDebounce);
    stopSpeechRecognition(false);
    stopRecorderFallback();
    setListeningUi(false, "Holat: to'xtadi");
  } else {
    listening = true;
    useRecorderFallback = false;
    sendJson({ type: "language", language: els.language.value });
    startSpeechRecognition();
  }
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
  els.sourceBadge.textContent = result.source === "preloaded" ? "TEZKOR" : "AI";
  const confidence = result.confidence || (result.source === "preloaded" ? 96 : 88);
  els.scoreEn.style.width = `${confidence}%`;
  els.scoreUz.style.width = `${confidence}%`;
  els.answerEn.className = "answer-text";
  els.answerUz.className = "answer-text";
  glowPanels();
  typeWriter(els.answerEn, result.answer_en || "", 12);
  setTimeout(() => typeWriter(els.answerUz, result.answer_uz || "", 10), 120);
  setStatus("Holat: tinglayapman...");
}

function typeWriter(element, text, speed = 12) {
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
  accumulatedFinal = "";
  currentInterim = "";
  lastSubmitted = "";
  clearTimeout(finalDebounce);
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
  setTimeout(() => { button.textContent = "NUSXA"; }, 1600);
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

els.micBtn.addEventListener("click", toggleMic);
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
    toggleMic();
  } else if (event.key.toLowerCase() === "c") {
    clearAll();
  } else if (event.key === "Escape" && listening) {
    toggleMic();
  }
});

connectWs();
initParticles();
updateClock();
setInterval(updateClock, 1000);
