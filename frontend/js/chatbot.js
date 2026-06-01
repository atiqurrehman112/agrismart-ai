document.addEventListener('DOMContentLoaded', async () => {
  await requireAuth();
  const chatForm = document.getElementById('chatForm');
  const input = document.getElementById('messageInput');
  const windowEl = document.getElementById('chatWindow');
  const micButton = document.getElementById('micButton');
  const sendButton = document.getElementById('sendButton');
  const clearChatButton = document.getElementById('clearChatButton');
  const stopVoiceButton = document.getElementById('stopVoiceButton');
  const voiceToggle = document.getElementById('voiceToggle');
  const listeningStatus = document.getElementById('listeningStatus');
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null;
  let isListening = false;
  let isWaiting = false;
  let pendingTranscript = '';
  let localMessages = JSON.parse(localStorage.getItem('latestChat') || '[]');

  const history = await apiRequest('/ai/history').catch(() => ({ messages: [] }));
  const messages = history.messages.length ? history.messages : localMessages;
  messages.forEach(addMessage);

  chatForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    sendMessage(input.value.trim());
  });

  micButton.addEventListener('click', () => {
    if (!SpeechRecognition) {
      showAlert('chatAlert', 'Voice input is supported mainly in Chrome/Edge.', 'warning');
      return;
    }
    if (isListening && recognition) {
      recognition.stop();
      return;
    }
    recognition = new SpeechRecognition();
    recognition.lang = 'en-PK';
    recognition.interimResults = false;
    recognition.continuous = false;
    pendingTranscript = '';
    setListening(true);
    recognition.onresult = (event) => {
      pendingTranscript = event.results[0][0].transcript.trim();
      input.value = pendingTranscript;
    };
    recognition.onerror = () => {
      showAlert('chatAlert', 'Voice input could not start. Check microphone permission and use Chrome/Edge if needed.', 'warning');
      setListening(false);
    };
    recognition.onend = () => {
      setListening(false);
      if (pendingTranscript) {
        const transcript = pendingTranscript;
        pendingTranscript = '';
        sendMessage(transcript);
      }
    };
    recognition.start();
  });

  clearChatButton.addEventListener('click', async () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    windowEl.innerHTML = '';
    localMessages = [];
    localStorage.removeItem('latestChat');
    await apiRequest('/ai/history', { method: 'DELETE' }).catch(() => {
      showAlert('chatAlert', 'Local chat was cleared, but backend history could not be cleared right now.', 'warning');
    });
  });

  stopVoiceButton.addEventListener('click', () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  });

  voiceToggle.addEventListener('change', () => {
    localStorage.setItem('voiceReplies', voiceToggle.checked ? 'on' : 'off');
    if (!voiceToggle.checked && 'speechSynthesis' in window) window.speechSynthesis.cancel();
  });

  voiceToggle.checked = localStorage.getItem('voiceReplies') !== 'off';

  async function sendMessage(message) {
    if (!message || isWaiting) return;
    input.value = '';
    addMessage({ role: 'user', content: message, createdAt: new Date().toISOString() });
    setWaiting(true);
    const typing = addTypingIndicator();
    try {
      const { reply } = await apiRequest('/ai/chat', { method: 'POST', body: JSON.stringify({ message }) });
      typing.remove();
      addMessage({ role: 'assistant', content: reply, createdAt: new Date().toISOString() });
      speakReply(reply);
    } catch (error) {
      typing.remove();
      addMessage({ role: 'assistant', content: `Sorry, I could not get a response. ${error.message}`, createdAt: new Date().toISOString() });
    } finally {
      setWaiting(false);
    }
  }

  function addMessage(message) {
    const div = document.createElement('div');
    div.className = `message ${message.role === 'user' ? 'user' : 'assistant'}`;
    const time = message.createdAt ? new Date(message.createdAt) : new Date();
    div.innerHTML = `<div>${escapeHtml(message.content)}</div><time>${time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time>`;
    windowEl.appendChild(div);
    windowEl.scrollTop = windowEl.scrollHeight;
    rememberMessage(message);
  }

  function addTypingIndicator() {
    const div = document.createElement('div');
    div.className = 'message assistant typing';
    div.innerHTML = '<span></span><span></span><span></span>';
    windowEl.appendChild(div);
    windowEl.scrollTop = windowEl.scrollHeight;
    return div;
  }

  function setWaiting(value) {
    isWaiting = value;
    sendButton.disabled = value;
    input.disabled = value;
  }

  function setListening(value) {
    isListening = value;
    micButton.classList.toggle('recording', value);
    micButton.innerHTML = value ? '<i class="bi bi-stop-fill"></i>' : '<i class="bi bi-mic"></i>';
    listeningStatus.textContent = value ? 'Listening...' : '';
  }

  function speakReply(reply) {
    if (!voiceToggle.checked || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(reply);
    utterance.rate = 0.82;
    utterance.pitch = 1;
    utterance.volume = 0.95;
    window.speechSynthesis.speak(utterance);
  }

  function rememberMessage(message) {
    localMessages.push({ role: message.role, content: message.content, createdAt: message.createdAt || new Date().toISOString() });
    localMessages = localMessages.slice(-20);
    localStorage.setItem('latestChat', JSON.stringify(localMessages));
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    }[char]));
  }
});
