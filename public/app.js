const form = document.querySelector('#promptForm');
const input = document.querySelector('#promptInput');
const button = document.querySelector('#sendButton');
const conversation = document.querySelector('#conversation');
const streamBadge = document.querySelector('#streamBadge');
const statusText = document.querySelector('#statusText');

let eventSource;
let typingTimer;
let textQueue = [];
let activeResponseElement;

form.addEventListener('submit', (event) => {
  event.preventDefault();

  const prompt = input.value.trim();

  if (!prompt) {
    setStatus('error', 'Enter a prompt');
    return;
  }

  startStreaming(prompt);
});

function startStreaming(prompt) {
  closeExistingStream();
  resetTypingState();

  addMessage('user', prompt);
  activeResponseElement = addMessage('assistant', '🤖 AI is thinking...', true);

  input.value = '';
  button.disabled = true;
  setStatus('active', 'AI is thinking...');

  const url = `/ai/stream?prompt=${encodeURIComponent(prompt)}`;
  eventSource = new EventSource(url);

  eventSource.addEventListener('status', (event) => {
    const { message } = JSON.parse(event.data);
    activeResponseElement.textContent = `🤖 ${message}`;
    setStatus('active', message);
  });

  eventSource.addEventListener('token', (event) => {
    const { token } = JSON.parse(event.data);

    if (activeResponseElement.textContent.startsWith('🤖')) {
      activeResponseElement.textContent = '';
    }

    textQueue.push(...Array.from(token));
    startTypingLoop();
  });

  eventSource.addEventListener('complete', () => {
    finishWhenQueueIsEmpty();
  });

  eventSource.addEventListener('error', (event) => {
    if (event.data) {
      const { message } = JSON.parse(event.data);
      activeResponseElement.textContent = `Error: ${message}`;
      setStatus('error', 'Streaming error');
    }

    closeExistingStream();
    button.disabled = false;
  });

  eventSource.onerror = () => {
    setStatus('error', 'Connection closed');
    closeExistingStream();
    button.disabled = false;
  };
}

function startTypingLoop() {
  if (typingTimer) {
    return;
  }

  activeResponseElement.classList.add('typing-cursor');

  typingTimer = window.setInterval(() => {
    const nextCharacter = textQueue.shift();

    if (nextCharacter) {
      activeResponseElement.textContent += nextCharacter;
      scrollToBottom();
      return;
    }

    window.clearInterval(typingTimer);
    typingTimer = undefined;
  }, 18);
}

function finishWhenQueueIsEmpty() {
  const finishTimer = window.setInterval(() => {
    if (textQueue.length > 0 || typingTimer) {
      return;
    }

    window.clearInterval(finishTimer);
    activeResponseElement.classList.remove('typing-cursor');
    setStatus('complete', '✅ Response Complete');
    closeExistingStream();
    button.disabled = false;
    input.focus();
  }, 40);
}

function addMessage(role, text, streaming = false) {
  const message = document.createElement('article');
  message.className = `message ${role}`;

  const avatar = document.createElement('div');
  avatar.className = 'avatar';
  avatar.textContent = role === 'user' ? 'YOU' : 'AI';

  const bubble = document.createElement('div');
  bubble.className = 'bubble';

  if (streaming) {
    bubble.classList.add('typing-cursor');
  }

  bubble.textContent = text;

  message.append(avatar, bubble);
  conversation.append(message);
  scrollToBottom();

  return bubble;
}

function setStatus(state, text) {
  streamBadge.className = `stream-badge ${state}`;
  statusText.textContent = text;
}

function scrollToBottom() {
  conversation.scrollTop = conversation.scrollHeight;
}

function closeExistingStream() {
  if (eventSource) {
    eventSource.close();
    eventSource = undefined;
  }
}

function resetTypingState() {
  textQueue = [];

  if (typingTimer) {
    window.clearInterval(typingTimer);
    typingTimer = undefined;
  }
}
