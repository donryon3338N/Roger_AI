// Global Application Controller
document.addEventListener('DOMContentLoaded', () => {
  // Initialise Lucide icons
  lucide.createIcons();

  // State Management
  const state = {
    conversations: [],
    activeConversationId: null,
    settings: {
      apiKey: localStorage.getItem('roger_api_key') || '',
      model: localStorage.getItem('roger_model') || 'llama-3.3-70b-versatile'
    },
    hasServerKey: false
  };

  // DOM Elements
  const spaceCanvas = document.getElementById('space-canvas');
  const chatViewport = document.getElementById('chat-viewport');
  const welcomeContainer = document.getElementById('welcome-container');
  const messagesContainer = document.getElementById('messages-container');
  const chatForm = document.getElementById('chat-form');
  const chatInput = document.getElementById('chat-input');
  const sendButton = document.getElementById('send-button');
  const thinkingIndicator = document.getElementById('thinking-indicator');
  
  const historyList = document.getElementById('history-list');
  const historyEmpty = document.getElementById('history-empty');
  const newChatBtn = document.getElementById('new-chat');
  const activeChatTitle = document.getElementById('active-chat-title');
  const deleteCurrentChatBtn = document.getElementById('delete-current-chat');

  // Settings elements
  const settingsModal = document.getElementById('settings-modal');
  const settingsTrigger = document.getElementById('settings-trigger');
  const desktopSettingsTrigger = document.getElementById('desktop-settings-trigger');
  const mobileSettingsTrigger = document.getElementById('mobile-settings-toggle');
  const settingsClose = document.getElementById('settings-close');
  const apiKeyInput = document.getElementById('api-key-input');
  const modelSelect = document.getElementById('model-select');
  const settingsSave = document.getElementById('settings-save');
  const settingsClearKey = document.getElementById('settings-clear-key');
  const keyOriginIndicator = document.getElementById('key-origin-indicator');
  const savedChatsCount = document.getElementById('saved-chats-count');

  // Mobile elements
  const mobileToggle = document.getElementById('mobile-toggle');
  const sidebar = document.getElementById('sidebar');
  const closeSidebarBtn = document.getElementById('close-sidebar');

  // Interactive suggestions
  const suggestionCards = document.querySelectorAll('.suggestion-card');

  // ==========================================
  // 1. SPACE BACKGROUND SIMULATOR (CANVAS)
  // ==========================================
  const canvasCtx = spaceCanvas.getContext('2d');
  let stars = [];
  let glowOrbs = [];
  let mouse = { x: null, y: null, radius: 150 };

  function initSpaceCanvas() {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('mousemove', (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    });
    window.addEventListener('mouseleave', () => {
      mouse.x = null;
      mouse.y = null;
    });

    // Create stars
    const starCount = Math.floor((spaceCanvas.width * spaceCanvas.height) / 8000);
    stars = [];
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: Math.random() * spaceCanvas.width,
        y: Math.random() * spaceCanvas.height,
        size: Math.random() * 1.5 + 0.2,
        speedX: (Math.random() - 0.5) * 0.05,
        speedY: (Math.random() - 0.5) * 0.05,
        brightness: Math.random(),
        pulseSpeed: 0.005 + Math.random() * 0.015
      });
    }

    // Create glowing space dust / orbs
    const orbCount = 12;
    glowOrbs = [];
    for (let i = 0; i < orbCount; i++) {
      glowOrbs.push({
        x: Math.random() * spaceCanvas.width,
        y: Math.random() * spaceCanvas.height,
        radius: Math.random() * 80 + 40,
        color: getRandomCosmicColor(),
        speedX: (Math.random() - 0.5) * 0.15,
        speedY: (Math.random() - 0.5) * 0.15,
        pulseSpeed: 0.001 + Math.random() * 0.003,
        pulseScale: 0.2,
        baseRadius: Math.random() * 80 + 40,
        angle: Math.random() * Math.PI * 2
      });
    }
  }

  function resizeCanvas() {
    spaceCanvas.width = window.innerWidth;
    spaceCanvas.height = window.innerHeight;
  }

  function getRandomCosmicColor() {
    const colors = [
      'rgba(0, 242, 254, 0.06)',  // Cyan
      'rgba(79, 172, 254, 0.06)',  // Electric Blue
      'rgba(189, 0, 255, 0.05)',  // Purple
      'rgba(255, 226, 89, 0.04)'   // Soft Gold
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  function animateSpace() {
    canvasCtx.clearRect(0, 0, spaceCanvas.width, spaceCanvas.height);

    // Draw Glowing Nebula Orbs
    glowOrbs.forEach(orb => {
      orb.angle += orb.pulseSpeed;
      orb.radius = orb.baseRadius + Math.sin(orb.angle) * (orb.baseRadius * orb.pulseScale);

      // Orbital movement
      orb.x += orb.speedX;
      orb.y += orb.speedY;

      // Wrap boundaries
      if (orb.x - orb.radius > spaceCanvas.width) orb.x = -orb.radius;
      if (orb.x + orb.radius < 0) orb.x = spaceCanvas.width + orb.radius;
      if (orb.y - orb.radius > spaceCanvas.height) orb.y = -orb.radius;
      if (orb.y + orb.radius < 0) orb.y = spaceCanvas.height + orb.radius;

      // Create radial gradient for soft dust cloud
      const grad = canvasCtx.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, orb.radius);
      grad.addColorStop(0, orb.color);
      grad.addColorStop(1, 'rgba(2, 2, 8, 0)');
      
      canvasCtx.fillStyle = grad;
      canvasCtx.beginPath();
      canvasCtx.arc(orb.x, orb.y, orb.radius, 0, Math.PI * 2);
      canvasCtx.fill();
    });

    // Draw drifting stars
    canvasCtx.fillStyle = '#ffffff';
    stars.forEach(star => {
      star.brightness += star.pulseSpeed;
      if (star.brightness > 1 || star.brightness < 0.1) {
        star.pulseSpeed = -star.pulseSpeed;
      }

      // Physics: Repulsion from cursor (anti-gravity force fields)
      let dx = 0;
      let dy = 0;
      let dist = Infinity;

      if (mouse.x !== null && mouse.y !== null) {
        dx = star.x - mouse.x;
        dy = star.y - mouse.y;
        dist = Math.sqrt(dx * dx + dy * dy);
      }

      let forceX = 0;
      let forceY = 0;

      if (dist < mouse.radius) {
        // Push stars away as mouse floats past
        const force = (mouse.radius - dist) / mouse.radius;
        const angle = Math.atan2(dy, dx);
        forceX = Math.cos(angle) * force * 0.8;
        forceY = Math.sin(angle) * force * 0.8;
      }

      // Base drift + repulsion forces
      star.x += star.speedX + forceX;
      star.y += star.speedY + forceY;

      // Keep inside bounds
      if (star.x > spaceCanvas.width) star.x = 0;
      if (star.x < 0) star.x = spaceCanvas.width;
      if (star.y > spaceCanvas.height) star.y = 0;
      if (star.y < 0) star.y = spaceCanvas.height;

      // Draw star with pulse brightness
      canvasCtx.globalAlpha = star.brightness;
      canvasCtx.beginPath();
      canvasCtx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      canvasCtx.fill();
    });
    canvasCtx.globalAlpha = 1.0;

    requestAnimationFrame(animateSpace);
  }

  // Start Canvas Engine
  initSpaceCanvas();
  animateSpace();

  // ==========================================
  // 2. MARKDOWN RENDER ENGINE (VANILLA)
  // ==========================================
  function escapeHtml(str) {
    return str.replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')
              .replace(/"/g, '&quot;')
              .replace(/'/g, '&#039;');
  }

  function renderMarkdown(md) {
    let escaped = escapeHtml(md);

    // 1. Separate code blocks to avoid compiling markdown syntax inside code blocks
    const codeBlocks = [];
    escaped = escaped.replace(/```(\w*)\r?\n([\s\S]*?)```/g, (match, lang, code) => {
      const blockId = `__CODE_BLOCK_TOKEN_${codeBlocks.length}__`;
      codeBlocks.push({
        id: blockId,
        lang: lang || 'code',
        code: code.trim()
      });
      return blockId;
    });

    // 2. Process block level structures (headings, lists, paragraphs)
    const lines = escaped.split(/\r?\n/);
    const htmlLines = [];
    let inList = false;
    let listType = null; // 'ul' | 'ol'

    function closeList() {
      if (inList) {
        htmlLines.push(`</${listType}>`);
        inList = false;
        listType = null;
      }
    }

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();

      // Heading 1
      if (trimmed.startsWith('# ')) {
        closeList();
        htmlLines.push(`<h1>${trimmed.substring(2)}</h1>`);
      }
      // Heading 2
      else if (trimmed.startsWith('## ')) {
        closeList();
        htmlLines.push(`<h2>${trimmed.substring(3)}</h2>`);
      }
      // Heading 3
      else if (trimmed.startsWith('### ')) {
        closeList();
        htmlLines.push(`<h3>${trimmed.substring(4)}</h3>`);
      }
      // Bullet list items
      else if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
        if (!inList || listType !== 'ul') {
          closeList();
          htmlLines.push('<ul>');
          inList = true;
          listType = 'ul';
        }
        htmlLines.push(`<li>${trimmed.substring(2)}</li>`);
      }
      // Numbered list items
      else if (/^\d+\.\s/.test(trimmed)) {
        const itemContent = trimmed.replace(/^\d+\.\s/, '');
        if (!inList || listType !== 'ol') {
          closeList();
          htmlLines.push('<ol>');
          inList = true;
          listType = 'ol';
        }
        htmlLines.push(`<li>${itemContent}</li>`);
      }
      // Code block token
      else if (trimmed.startsWith('__CODE_BLOCK_TOKEN_') && trimmed.endsWith('__')) {
        closeList();
        htmlLines.push(trimmed);
      }
      // Empty line breaks blocks
      else if (trimmed === '') {
        closeList();
      }
      // Normal text lines (Paragraphs)
      else {
        if (inList) {
          // If in list, append to the last <li> instead of starting a paragraph (handles multi-line list items)
          const lastIdx = htmlLines.length - 1;
          htmlLines[lastIdx] = htmlLines[lastIdx].replace(/<\/li>$/, ` ${trimmed}</li>`);
        } else {
          htmlLines.push(`<p>${trimmed}</p>`);
        }
      }
    }
    closeList();

    let result = htmlLines.join('\n');

    // 3. Compile inline modifiers (Bold, Italic, Inline Code)
    // Inline code: `code`
    result = result.replace(/`([^`]+)`/g, '<code>$1</code>');
    
    // Bold: **text**
    result = result.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    
    // Italic: *text*
    result = result.replace(/\*([^*]+)\*/g, '<em>$1</em>');

    // 4. Place code blocks back with styled container and copy button
    codeBlocks.forEach(block => {
      const blockHtml = `
        <div class="code-block-container">
          <div class="code-block-header">
            <span class="code-block-lang">${block.lang}</span>
            <button type="button" class="code-block-copy-btn" onclick="copyCodeBlock(this)">
              <i data-lucide="copy" style="width:12px; height:12px;"></i>
              Copy Code
            </button>
          </div>
          <pre class="code-block-pre"><code>${block.code}</code></pre>
        </div>
      `;
      result = result.replace(block.id, blockHtml);
    });

    return result;
  }

  // Exposed globally so the onclick handler works
  window.copyCodeBlock = function(btn) {
    const code = btn.closest('.code-block-container').querySelector('code').innerText;
    navigator.clipboard.writeText(code).then(() => {
      btn.innerHTML = `<i data-lucide="check" style="width:12px; height:12px;"></i> Copied!`;
      lucide.createIcons();
      setTimeout(() => {
        btn.innerHTML = `<i data-lucide="copy" style="width:12px; height:12px;"></i> Copy Code`;
        lucide.createIcons();
      }, 2000);
    });
  };

  // ==========================================
  // 3. DATA AND CONVERSATION STATE (LOCALSTORAGE)
  // ==========================================
  function loadLocalState() {
    try {
      const stored = localStorage.getItem('roger_conversations');
      state.conversations = stored ? JSON.parse(stored) : [];
      
      // Load last active conversation or create clean slate
      const lastActive = localStorage.getItem('roger_active_id');
      if (lastActive && state.conversations.some(c => c.id === lastActive)) {
        activateConversation(lastActive);
      } else {
        createNewSlate();
      }
    } catch (e) {
      console.error('Error loading history:', e);
      createNewSlate();
    }
  }

  function saveLocalState() {
    localStorage.setItem('roger_conversations', JSON.stringify(state.conversations));
    localStorage.setItem('roger_active_id', state.activeConversationId || '');
    renderHistoryUI();
  }

  function createNewSlate() {
    state.activeConversationId = null;
    welcomeContainer.style.display = 'flex';
    messagesContainer.innerHTML = '';
    activeChatTitle.textContent = 'Zero-Gravity Orbit';
    deleteCurrentChatBtn.style.opacity = '0.3';
    deleteCurrentChatBtn.style.pointerEvents = 'none';
    renderHistoryUI();
  }

  function activateConversation(id) {
    const conv = state.conversations.find(c => c.id === id);
    if (!conv) return;

    state.activeConversationId = id;
    welcomeContainer.style.display = 'none';
    deleteCurrentChatBtn.style.opacity = '1.0';
    deleteCurrentChatBtn.style.pointerEvents = 'all';
    
    activeChatTitle.textContent = conv.title || 'Conversation Log';
    
    // Render messages
    messagesContainer.innerHTML = '';
    conv.messages.forEach(msg => {
      appendMessageToContainer(msg.role, msg.content);
    });

    scrollToBottom();
    renderHistoryUI();
  }

  function appendMessageToContainer(role, content) {
    const wrapper = document.createElement('div');
    wrapper.className = `message-wrapper ${role}`;

    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';
    bubble.innerHTML = renderMarkdown(content);

    wrapper.appendChild(bubble);
    messagesContainer.appendChild(wrapper);
    lucide.createIcons(); // Initialize icons in code block headers
  }

  function deleteConversation(id, event) {
    if (event) event.stopPropagation();
    
    state.conversations = state.conversations.filter(c => c.id !== id);
    
    if (state.activeConversationId === id) {
      // If we deleted the active chat, reset to clean slate
      createNewSlate();
    } else {
      saveLocalState();
    }
  }

  function renderHistoryUI() {
    historyList.innerHTML = '';
    
    if (state.conversations.length === 0) {
      historyEmpty.style.display = 'flex';
      return;
    }

    historyEmpty.style.display = 'none';

    state.conversations.forEach((conv, idx) => {
      const card = document.createElement('div');
      card.className = `history-card ${conv.id === state.activeConversationId ? 'active' : ''}`;
      // Set individual drift offsets for floating visuals
      card.style.setProperty('--drift-delay', idx % 4);
      card.setAttribute('data-id', conv.id);

      const content = document.createElement('div');
      content.className = 'history-card-content';
      content.innerHTML = `
        <i data-lucide="message-square" style="width:16px; height:16px;"></i>
        <div class="history-card-title">${escapeHtml(conv.title || 'Untitled Log')}</div>
      `;

      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'delete-chat-btn';
      deleteBtn.setAttribute('title', 'Delete Active Log');
      deleteBtn.innerHTML = `<i data-lucide="trash" style="width:14px; height:14px;"></i>`;
      deleteBtn.addEventListener('click', (e) => deleteConversation(conv.id, e));

      card.appendChild(content);
      card.appendChild(deleteBtn);
      
      card.addEventListener('click', () => {
        activateConversation(conv.id);
        // On mobile, close sidebar automatically on selection
        sidebar.classList.remove('active');
      });

      historyList.appendChild(card);
    });

    lucide.createIcons();
    savedChatsCount.textContent = `${state.conversations.length} active orbit${state.conversations.length === 1 ? '' : 's'}`;
  }

  // ==========================================
  // 4. API COMMUNICATOR (NODE BACKEND PROXY)
  // ==========================================
  async function checkServerKeyTelemetry() {
    try {
      // Query settings / check status
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [{ role: 'user', content: 'ping' }] })
      });
      const data = await response.json();
      
      // If unauthorized key config missing error, hasServerKey is false
      if (response.status === 401) {
        state.hasServerKey = false;
      } else {
        state.hasServerKey = true;
      }
    } catch (e) {
      state.hasServerKey = false;
    }
    updateTelemetryTelemetry();
  }

  function updateTelemetryTelemetry() {
    if (state.settings.apiKey) {
      keyOriginIndicator.textContent = 'Browser Override';
      keyOriginIndicator.style.color = '#00f2fe';
    } else if (state.hasServerKey) {
      keyOriginIndicator.textContent = 'Server Environment';
      keyOriginIndicator.style.color = '#ffe259';
    } else {
      keyOriginIndicator.textContent = 'Key Required';
      keyOriginIndicator.style.color = '#ff4a4a';
    }
  }

  async function sendMessageToRoger(text) {
    // 1. Prepare message payload
    const userMsg = {
      role: 'user',
      content: text,
      timestamp: Date.now()
    };

    let activeConv = state.conversations.find(c => c.id === state.activeConversationId);
    
    // Create new conversation log if none is active
    if (!activeConv) {
      const cleanTitle = text.length > 25 ? text.substring(0, 25) + '...' : text;
      activeConv = {
        id: 'conv_' + Date.now(),
        title: cleanTitle,
        messages: [],
        model: state.settings.model
      };
      state.conversations.unshift(activeConv);
      state.activeConversationId = activeConv.id;
      
      // Update UI panels
      welcomeContainer.style.display = 'none';
      deleteCurrentChatBtn.style.opacity = '1.0';
      deleteCurrentChatBtn.style.pointerEvents = 'all';
      activeChatTitle.textContent = activeConv.title;
    }

    // Append and save locally
    activeConv.messages.push(userMsg);
    appendMessageToContainer('user', text);
    scrollToBottom();
    saveLocalState();

    // 2. Set thinking visual state
    thinkingIndicator.style.display = 'flex';
    scrollToBottom();
    setFormLoading(true);

    try {
      const headers = {
        'Content-Type': 'application/json'
      };
      
      // Include client key override if input by user
      if (state.settings.apiKey) {
        headers['x-user-api-key'] = state.settings.apiKey;
      }

      // Convert messages list to Anthropic API requirement
      const apiMessages = activeConv.messages.map(m => ({
        role: m.role,
        content: m.content
      }));

      // Call local backend proxy
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({
          model: state.settings.model,
          messages: apiMessages
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || `Proxy server returned code ${response.status}`);
      }

      const responseText = data.content?.[0]?.text;
      if (!responseText) {
        throw new Error('Invalid telemetry content response payload.');
      }

      // Store assistant message
      const assistantMsg = {
        role: 'assistant',
        content: responseText,
        timestamp: Date.now()
      };
      activeConv.messages.push(assistantMsg);
      
      // Update visual bubble
      appendMessageToContainer('assistant', responseText);
      saveLocalState();

    } catch (err) {
      console.error(err);
      appendMessageToContainer('assistant', `⚠️ **Telemetry Signal Interrupted**\n\nUnable to establish link to Groq engine. \n\n*Error Detail:* ${err.message}\n\nPlease check your internet connection or update your Groq API Key in the settings panel.`);
    } finally {
      thinkingIndicator.style.display = 'none';
      scrollToBottom();
      setFormLoading(false);
    }
  }

  function setFormLoading(isLoading) {
    chatInput.disabled = isLoading;
    sendButton.disabled = isLoading;
    if (isLoading) {
      sendButton.style.opacity = '0.4';
      sendButton.style.pointerEvents = 'none';
    } else {
      sendButton.style.opacity = '1.0';
      sendButton.style.pointerEvents = 'all';
      chatInput.focus();
    }
  }

  function scrollToBottom() {
    chatViewport.scrollTo({
      top: chatViewport.scrollHeight,
      behavior: 'smooth'
    });
  }

  // ==========================================
  // 5. INPUT & FORM CONTROLLERS
  // ==========================================
  // Handle auto resize textarea
  chatInput.addEventListener('input', () => {
    chatInput.style.height = 'auto';
    chatInput.style.height = (chatInput.scrollHeight) + 'px';
  });

  // Submit trigger
  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (!text) return;

    chatInput.value = '';
    chatInput.style.height = 'auto';
    sendMessageToRoger(text);
  });

  // Enter to send (Shift + Enter for new lines)
  chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      chatForm.dispatchEvent(new Event('submit'));
    }
  });

  // New Chat ripple launch logic
  newChatBtn.addEventListener('click', () => {
    newChatBtn.style.transform = 'scale(0.98)';
    setTimeout(() => {
      newChatBtn.style.transform = '';
      createNewSlate();
    }, 150);
  });

  // Delete active conversation log
  deleteCurrentChatBtn.addEventListener('click', () => {
    if (state.activeConversationId) {
      deleteConversation(state.activeConversationId);
    }
  });

  // Click suggestions to trigger send
  suggestionCards.forEach(card => {
    card.addEventListener('click', () => {
      const prompt = card.getAttribute('data-prompt');
      sendMessageToRoger(prompt);
    });
    
    // Cool mouse radial glow coordinate hover tracker
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.querySelector('.card-glow').style.setProperty('--x', `${x}px`);
      card.querySelector('.card-glow').style.setProperty('--y', `${y}px`);
    });
  });

  // ==========================================
  // 6. SETTINGS MODAL INTERACTIONS
  // ==========================================
  function openSettings() {
    apiKeyInput.value = state.settings.apiKey;
    modelSelect.value = state.settings.model;
    updateTelemetryTelemetry();
    settingsModal.classList.add('active');
  }

  function closeSettings() {
    settingsModal.classList.remove('active');
  }

  settingsTrigger.addEventListener('click', openSettings);
  desktopSettingsTrigger.addEventListener('click', openSettings);
  mobileSettingsTrigger.addEventListener('click', openSettings);
  settingsClose.addEventListener('click', closeSettings);

  // Close modal when clicking outside card
  settingsModal.addEventListener('click', (e) => {
    if (e.target === settingsModal) closeSettings();
  });

  // Save Settings configuration
  settingsSave.addEventListener('click', () => {
    const key = apiKeyInput.value.trim();
    const model = modelSelect.value;

    state.settings.apiKey = key;
    state.settings.model = model;

    localStorage.setItem('roger_api_key', key);
    localStorage.setItem('roger_model', model);

    // Save active settings if conversation exists
    if (state.activeConversationId) {
      const activeConv = state.conversations.find(c => c.id === state.activeConversationId);
      if (activeConv) activeConv.model = model;
    }

    saveLocalState();
    closeSettings();
  });

  // Clear API key
  settingsClearKey.addEventListener('click', () => {
    apiKeyInput.value = '';
    state.settings.apiKey = '';
    localStorage.removeItem('roger_api_key');
    updateTelemetryTelemetry();
  });

  // ==========================================
  // 7. RESPONSIVE SIDEBAR NAVIGATION
  // ==========================================
  mobileToggle.addEventListener('click', () => {
    sidebar.classList.toggle('active');
  });

  closeSidebarBtn.addEventListener('click', () => {
    sidebar.classList.remove('active');
  });

  // Close sidebar clicking main content areas
  chatViewport.addEventListener('click', () => {
    sidebar.classList.remove('active');
  });

  // ==========================================
  // 8. INITIAL TELEMETRY LOAD RUNS
  // ==========================================
  loadLocalState();
  checkServerKeyTelemetry(); // Verify if server has API Key configured
});
