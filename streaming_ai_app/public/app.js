const form = document.querySelector('#promptForm');
const promptInput = document.querySelector('#promptInput');
const conversation = document.querySelector('#conversation');
const sendButton = document.querySelector('#sendButton');
const statusBadge = document.querySelector('#statusBadge');
const statusText = document.querySelector('#statusText');

let activeStream = null;
let activeResponseText = null;
let thinkingMessage = null;

form.addEventListener('submit', (event) => {
  event.preventDefault();

  const prompt = promptInput.value.trim();

  if (!prompt) {
    setStatus('error', 'Enter a prompt');
    return;
  }

  closeActiveStream();
  addUserMessage(prompt);
  thinkingMessage = addThinkingMessage();
  promptInput.value = '';
  sendButton.disabled = true;
  setStatus('thinking', '🤖 AI is thinking...');

  const endpoint = `/ai/stream?prompt=${encodeURIComponent(prompt)}`;
  activeStream = new EventSource(endpoint);

  activeStream.addEventListener('status', (event) => {
    const payload = readPayload(event);
    setStatus('thinking', `🤖 ${payload.message ?? 'AI is thinking...'}`);
  });

  activeStream.addEventListener('chunk', (event) => {
    const payload = readPayload(event);

    if (!activeResponseText) {
      replaceThinkingWithResponse();
    }

    activeResponseText.textContent += payload.text ?? '';
    setStatus('streaming', 'Streaming response...');
    scrollToBottom();
  });

  activeStream.addEventListener('done', () => {
    finishStream('complete', '✅ Response Complete');
  });

  activeStream.addEventListener('error', (event) => {
    if (event.data) {
      const payload = readPayload(event);
      showError(payload.message ?? 'Streaming failed.');
    } else if (activeStream?.readyState === EventSource.CLOSED) {
      finishStream('complete', '✅ Response Complete');
    } else {
      showError('The streaming connection failed.');
    }
  });
});

function addUserMessage(text) {
  const message = document.createElement('div');
  message.className = 'message user';
  message.innerHTML = `
    <div class="avatar" aria-hidden="true">You</div>
    <div class="bubble"><p></p></div>
  `;
  message.querySelector('p').textContent = text;
  conversation.appendChild(message);
  scrollToBottom();
}

function addThinkingMessage() {
  const message = document.createElement('div');
  message.className = 'message assistant';
  message.innerHTML = `
    <div class="avatar" aria-hidden="true">AI</div>
    <div class="bubble">
      <div class="thinking-row">
        <span>🤖 AI is thinking...</span>
        <span class="loader" aria-hidden="true">
          <span></span><span></span><span></span>
        </span>
      </div>
    </div>
  `;
  conversation.appendChild(message);
  scrollToBottom();
  return message;
}

function replaceThinkingWithResponse() {
  const bubble = thinkingMessage.querySelector('.bubble');
  bubble.innerHTML = '<p class="response-text typing-cursor"></p>';
  activeResponseText = bubble.querySelector('.response-text');
}

function showError(message) {
  if (thinkingMessage && !activeResponseText) {
    const bubble = thinkingMessage.querySelector('.bubble');
    bubble.innerHTML = '<p class="response-text"></p>';
    bubble.querySelector('p').textContent = message;
  }

  finishStream('error', message);
}

function finishStream(status, message) {
  if (activeResponseText) {
    activeResponseText.classList.remove('typing-cursor');
  }

  closeActiveStream();
  sendButton.disabled = false;
  setStatus(status, message);
  scrollToBottom();
}

function closeActiveStream() {
  if (activeStream) {
    activeStream.close();
    activeStream = null;
  }

  activeResponseText = null;
  thinkingMessage = null;
}

function readPayload(event) {
  try {
    return JSON.parse(event.data);
  } catch {
    return {};
  }
}

function setStatus(state, text) {
  statusBadge.className = `stream-badge ${state}`;
  statusText.textContent = text;
}

function scrollToBottom() {
  conversation.scrollTo({
    top: conversation.scrollHeight,
    behavior: 'smooth',
  });
}
