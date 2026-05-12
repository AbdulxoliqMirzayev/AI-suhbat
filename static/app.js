const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

const els = {
  micBtn: document.getElementById("micBtn"),
  clearBtn: document.getElementById("clearBtn"),
  copyBtn: document.getElementById("copyBtn"),
  liveDot: document.getElementById("liveDot"),
  connection: document.getElementById("connection"),
  statusText: document.getElementById("statusText"),
  questionText: document.getElementById("questionText"),
  questionUz: document.getElementById("questionUz"),
  answerEn: document.getElementById("answerEn")
};

let ws = null;
let recognition = null;
let listening = false;
let finalText = "";
let interimText = "";
let silenceTimer = null;
let lastSent = "";
const SILENCE_MS = 1400;

function setStatus(text) {
  els.statusText.textContent = text;
}

function setText(element, text, muted = false) {
  element.textContent = text;
  element.classList.toggle("muted", muted);
}

function cleanText(text) {
  return text
    .replace(/\s+/g, " ")
    .replace(/\br\s*a\s*g\b/gi, "RAG")
    .replace(/\brag\b/gi, "RAG")
    .replace(/\blang\s*chain\b/gi, "LangChain")
    .replace(/\bn\s*8\s*n\b/gi, "n8n")
    .replace(/\bcommon\s*voice\b/gi, "Common Voice")
    .replace(/\bwhisper\s*medium\b/gi, "Whisper medium")
    .replace(/\bwer\b/gi, "WER")
    .replace(/\bstt\b/gi, "STT")
    .replace(/\btts\b/gi, "TTS")
    .replace(/\bopen\s*ai\b/gi, "OpenAI")
    .trim();
}

function connectWs() {
  const scheme = location.protocol === "https:" ? "wss" : "ws";
  ws = new WebSocket(`${scheme}://${location.host}/ws`);

  ws.onopen = () => {
    els.connection.textContent = "Connected";
    sendJson({ type: "language", language: "en-US" });
  };

  ws.onclose = () => {
    els.connection.textContent = "Reconnecting...";
    setTimeout(connectWs, 2000);
  };

  ws.onerror = () => {
    els.connection.textContent = "Connection error";
  };

  ws.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.type === "partial") {
      showCaption(message.text, true);
    } else if (message.type === "transcript") {
      showCaption(message.text, false);
    } else if (message.type === "processing") {
      setStatus("GPT-5.5 is writing the answer...");
      setText(els.answerEn, "Writing answer...", true);
    } else if (message.type === "answer") {
      showAnswer(message.data);
    } else if (message.type === "error") {
      setStatus(`Error: ${message.message || "unknown"}`);
    }
  };
}

function sendJson(payload) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function showCaption(text, live) {
  const cleaned = cleanText(text || "");
  if (!cleaned) return;
  setText(els.questionText, cleaned, false);
  els.questionText.style.color = live ? "var(--accent)" : "var(--text)";
}

function scheduleFinalSend() {
  clearTimeout(silenceTimer);
  silenceTimer = setTimeout(() => {
    const question = cleanText(`${finalText} ${interimText}`);
    if (question.split(" ").length < 2 || question === lastSent) return;

    lastSent = question;
    finalText = "";
    interimText = "";
    sendJson({ type: "final_transcript", text: question });
    setStatus("Question sent. Waiting for GPT-5.5...");
  }, SILENCE_MS);
}

function startMic() {
  if (!SpeechRecognition) {
    setStatus("Browser live speech recognition is not supported. Use Chrome or Edge.");
    return;
  }

  recognition = new SpeechRecognition();
  recognition.lang = "en-US";
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    listening = true;
    els.micBtn.textContent = "MIC OFF";
    els.micBtn.classList.add("listening");
    els.liveDot.classList.add("live");
    setStatus("Listening...");
  };

  recognition.onresult = (event) => {
    interimText = "";

    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const transcript = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalText = cleanText(`${finalText} ${transcript}`);
      } else {
        interimText = `${interimText} ${transcript}`;
      }
    }

    const displayText = cleanText(`${finalText} ${interimText}`);
    showCaption(displayText, true);
    sendJson({ type: "partial", text: displayText });
    scheduleFinalSend();
  };

  recognition.onerror = (event) => {
    setStatus(`Speech error: ${event.error}. Try Chrome/Edge and allow microphone.`);
  };

  recognition.onend = () => {
    if (listening) {
      try {
        recognition.start();
      } catch (_) {}
    }
  };

  recognition.start();
}

function stopMic() {
  listening = false;
  clearTimeout(silenceTimer);
  if (recognition) {
    recognition.onend = null;
    recognition.stop();
  }
  recognition = null;
  els.micBtn.textContent = "MIC ON";
  els.micBtn.classList.remove("listening");
  els.liveDot.classList.remove("live");
  setStatus("Stopped.");
}

function toggleMic() {
  if (listening) {
    stopMic();
  } else {
    startMic();
  }
}

function showAnswer(data) {
  setText(els.questionUz, data.uzbek_question || "Tarjima topilmadi.", !data.uzbek_question);
  setText(els.answerEn, data.answer_en || "No answer returned.", !data.answer_en);
  setStatus(listening ? "Listening for next question..." : "Ready.");
}

function clearAll() {
  finalText = "";
  interimText = "";
  lastSent = "";
  clearTimeout(silenceTimer);
  setText(els.questionText, "HR question appears here while speaking.", true);
  els.questionText.style.color = "";
  setText(els.questionUz, "Savolning o'zbekcha tarjimasi shu yerda chiqadi.", true);
  setText(els.answerEn, "Short professional answer appears here.", true);
}

async function copyAnswer() {
  const text = els.answerEn.textContent.trim();
  if (!text || els.answerEn.classList.contains("muted")) return;
  await navigator.clipboard.writeText(text);
  els.copyBtn.textContent = "COPIED";
  setTimeout(() => {
    els.copyBtn.textContent = "COPY";
  }, 1200);
}

els.micBtn.addEventListener("click", toggleMic);
els.clearBtn.addEventListener("click", clearAll);
els.copyBtn.addEventListener("click", copyAnswer);

document.addEventListener("keydown", (event) => {
  if (event.code === "Space") {
    event.preventDefault();
    toggleMic();
  } else if (event.key === "Escape" && listening) {
    stopMic();
  } else if (event.key.toLowerCase() === "c") {
    clearAll();
  }
});

connectWs();
