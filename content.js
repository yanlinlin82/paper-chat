// 全局变量
let chatWindow = null;
let contentWindow = null;
let isChatVisible = false;
let isContentVisible = false;
let pageContent = null;
let conversationHistory = [];

// 检查是否已经初始化
if (window.paperchatInitialized) {
  console.log('PaperChat已经初始化，跳过重复初始化');
} else {
  window.paperchatInitialized = true;
  console.log('PaperChat content script 开始初始化');
}

// 创建聊天窗口
function createChatWindow() {
  if (chatWindow) return;

  // 创建聊天窗口容器
  chatWindow = document.createElement('div');
  chatWindow.id = 'paperchat-window';
  chatWindow.innerHTML = `
    <div class="paperchat-header">
      <div class="paperchat-title">PaperChat</div>
      <div class="paperchat-controls">
        <button class="paperchat-btn paperchat-clear" title="清除对话">🗑️</button>
        <button class="paperchat-btn paperchat-layout" title="切换布局">⊞</button>
        <button class="paperchat-btn paperchat-minimize" title="最小化">−</button>
        <button class="paperchat-btn paperchat-close" title="关闭">×</button>
      </div>
    </div>
    <div class="paperchat-body">
      <div class="paperchat-messages" id="paperchat-messages">
        <div class="paperchat-message paperchat-system">
          <div class="paperchat-message-content">
            你好！我是PaperChat，可以帮助你理解当前页面的科研文献内容。请告诉我你想了解什么？
          </div>
        </div>
      </div>
      <div class="paperchat-quick-questions">
        <div class="paperchat-quick-title">💡 常用问题：</div>
        <div class="paperchat-quick-buttons">
          <button class="paperchat-quick-btn" data-question="这篇文献的主要研究目的是什么？">研究目的</button>
          <button class="paperchat-quick-btn" data-question="文献中使用了什么研究方法？">研究方法</button>
          <button class="paperchat-quick-btn" data-question="实验的主要结果和发现是什么？">主要结果</button>
          <button class="paperchat-quick-btn" data-question="这项研究的意义和贡献是什么？">研究意义</button>
          <button class="paperchat-quick-btn" data-question="文献中提到了哪些关键技术或概念？">关键技术</button>
          <button class="paperchat-quick-btn" data-question="研究的局限性和未来工作方向是什么？">局限性</button>
        </div>
      </div>
      <div class="paperchat-input-area">
        <textarea 
          id="paperchat-input" 
          placeholder="输入你的问题..."
          rows="3"
        ></textarea>
        <button id="paperchat-send" class="paperchat-send-btn">发送</button>
      </div>
    </div>
  `;

  // 添加到页面
  document.body.appendChild(chatWindow);

  // 绑定事件
  bindChatEvents();
}

// 创建内容提取窗口
function createContentWindow() {
  if (contentWindow) return;

  contentWindow = document.createElement('div');
  contentWindow.id = 'paperchat-content-window';
  contentWindow.innerHTML = `
    <div class="paperchat-header">
      <div class="paperchat-title">📄 页面内容提取</div>
      <div class="paperchat-controls">
        <button class="paperchat-btn paperchat-layout" title="切换布局">⊞</button>
        <button class="paperchat-btn paperchat-refresh" title="重新提取">🔄</button>
        <button class="paperchat-btn paperchat-minimize" title="最小化">−</button>
        <button class="paperchat-btn paperchat-close" title="关闭">×</button>
      </div>
    </div>
    <div class="paperchat-body">
      <div class="paperchat-content-viewer">
        <div class="paperchat-content-header">
          <h4>提取的页面内容</h4>
          <div class="paperchat-content-stats">
            <span id="content-stats">未提取</span>
          </div>
        </div>
        <div class="paperchat-content-text" id="paperchat-content-text">
          <div class="paperchat-content-placeholder">
            点击"重新提取"按钮来获取当前页面的文本内容
          </div>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(contentWindow);
  bindContentEvents();
}

// 绑定聊天窗口事件
function bindChatEvents() {
  const minimizeBtn = chatWindow.querySelector('.paperchat-minimize');
  const closeBtn = chatWindow.querySelector('.paperchat-close');
  const layoutBtn = chatWindow.querySelector('.paperchat-layout');
  const clearBtn = chatWindow.querySelector('.paperchat-clear');
  const sendBtn = chatWindow.querySelector('#paperchat-send');
  const input = chatWindow.querySelector('#paperchat-input');
  const quickBtns = chatWindow.querySelectorAll('.paperchat-quick-btn');

  // 最小化按钮
  minimizeBtn.addEventListener('click', () => {
    chatWindow.classList.toggle('paperchat-minimized');
  });

  // 关闭按钮
  closeBtn.addEventListener('click', () => {
    hideChatWindow();
  });

  // 布局切换按钮
  layoutBtn.addEventListener('click', () => {
    toggleLayout();
  });

  // 清除对话按钮
  clearBtn.addEventListener('click', () => {
    clearConversation();
  });

  // 发送按钮
  sendBtn.addEventListener('click', () => {
    sendMessage();
  });

  // 回车发送
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });

  // 快捷问题按钮
  quickBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const question = btn.getAttribute('data-question');
      input.value = question;
      input.focus();
    });
  });

  // 拖拽功能
  makeDraggable(chatWindow);
  
  // 添加宽度调整功能
  addResizeHandle();
}

// 绑定内容窗口事件
function bindContentEvents() {
  const minimizeBtn = contentWindow.querySelector('.paperchat-minimize');
  const closeBtn = contentWindow.querySelector('.paperchat-close');
  const refreshBtn = contentWindow.querySelector('.paperchat-refresh');

  // 最小化按钮
  minimizeBtn.addEventListener('click', () => {
    contentWindow.classList.toggle('paperchat-minimized');
  });

  // 关闭按钮
  closeBtn.addEventListener('click', () => {
    hideContentWindow();
  });

  // 重新提取按钮
  refreshBtn.addEventListener('click', () => {
    extractPageContent();
  });

  // 拖拽功能
  makeDraggable(contentWindow);
}

// 使窗口可拖拽
function makeDraggable(element) {
  const header = element.querySelector('.paperchat-header');
  let isDragging = false;
  let currentX;
  let currentY;
  let initialX;
  let initialY;
  let xOffset = 0;
  let yOffset = 0;

  header.addEventListener('mousedown', dragStart);
  document.addEventListener('mousemove', drag);
  document.addEventListener('mouseup', dragEnd);

  function dragStart(e) {
    initialX = e.clientX - xOffset;
    initialY = e.clientY - yOffset;

    if (e.target === header) {
      isDragging = true;
    }
  }

  function drag(e) {
    if (isDragging) {
      e.preventDefault();
      currentX = e.clientX - initialX;
      currentY = e.clientY - initialY;

      xOffset = currentX;
      yOffset = currentY;

      setTranslate(currentX, currentY, element);
    }
  }

  function dragEnd() {
    initialX = currentX;
    initialY = currentY;
    isDragging = false;
  }

  function setTranslate(xPos, yPos, el) {
    el.style.transform = `translate3d(${xPos}px, ${yPos}px, 0)`;
  }
}

// 显示聊天窗口
function showChatWindow() {
  if (!chatWindow) {
    createChatWindow();
  }
  chatWindow.style.display = 'block';
  isChatVisible = true;
}

// 隐藏聊天窗口
function hideChatWindow() {
  if (chatWindow) {
    chatWindow.style.display = 'none';
    isChatVisible = false;
  }
}

// 显示内容窗口
function showContentWindow() {
  if (!contentWindow) {
    createContentWindow();
  }
  contentWindow.style.display = 'block';
  isContentVisible = true;
}

// 隐藏内容窗口
function hideContentWindow() {
  if (contentWindow) {
    contentWindow.style.display = 'none';
    isContentVisible = false;
  }
}

// 切换内容窗口显示状态
function toggleContentWindow() {
  if (isContentVisible) {
    hideContentWindow();
  } else {
    showContentWindow();
  }
}

// 切换布局模式
function toggleLayout() {
  const isSidebar = chatWindow.classList.contains('paperchat-sidebar');
  
  if (isSidebar) {
    // 切换到窗口模式
    chatWindow.classList.remove('paperchat-sidebar');
    chatWindow.style.width = '500px';
    chatWindow.style.height = '600px';
    chatWindow.style.bottom = '20px';
    chatWindow.style.right = '20px';
    chatWindow.style.top = 'auto';
    chatWindow.style.left = 'auto';
  } else {
    // 切换到sidebar模式
    chatWindow.classList.add('paperchat-sidebar');
    chatWindow.style.width = '350px';
    chatWindow.style.height = '100vh';
    chatWindow.style.top = '0';
    chatWindow.style.right = '0';
    chatWindow.style.bottom = 'auto';
    chatWindow.style.left = 'auto';
  }
  
  // 更新布局按钮图标
  const layoutBtn = chatWindow.querySelector('.paperchat-layout');
  if (layoutBtn) {
    layoutBtn.textContent = isSidebar ? '⊞' : '⊟';
    layoutBtn.title = isSidebar ? '切换为窗口模式' : '切换为侧边栏模式';
  }
}

// 添加宽度调整手柄
function addResizeHandle() {
  const resizeHandle = document.createElement('div');
  resizeHandle.className = 'paperchat-resize-handle';
  resizeHandle.innerHTML = '⋮';
  chatWindow.appendChild(resizeHandle);
  
  let isResizing = false;
  let startX, startWidth;
  
  resizeHandle.addEventListener('mousedown', (e) => {
    if (!chatWindow.classList.contains('paperchat-sidebar')) return;
    
    isResizing = true;
    startX = e.clientX;
    startWidth = parseInt(chatWindow.style.width) || 350;
    
    document.addEventListener('mousemove', handleResize);
    document.addEventListener('mouseup', stopResize);
    e.preventDefault();
  });
  
  function handleResize(e) {
    if (!isResizing) return;
    
    const deltaX = startX - e.clientX;
    const newWidth = Math.max(250, Math.min(600, startWidth + deltaX));
    chatWindow.style.width = newWidth + 'px';
  }
  
  function stopResize() {
    isResizing = false;
    document.removeEventListener('mousemove', handleResize);
    document.removeEventListener('mouseup', stopResize);
  }
}

// 清除对话历史
function clearConversation() {
  if (confirm('确定要清除所有对话历史吗？')) {
    // 清除对话历史数组
    conversationHistory = [];
    
    // 清除消息显示区域，只保留欢迎消息
    const messagesContainer = document.getElementById('paperchat-messages');
    messagesContainer.innerHTML = `
      <div class="paperchat-message paperchat-system">
        <div class="paperchat-message-content">
          你好！我是PaperChat，可以帮助你理解当前页面的科研文献内容。请告诉我你想了解什么？
        </div>
      </div>
    `;
    
    // 显示清除成功消息
    addMessage('系统', '对话历史已清除', 'system');
  }
}

// 切换聊天窗口显示状态
function toggleChatWindow() {
  if (isChatVisible) {
    hideChatWindow();
  } else {
    showChatWindow();
  }
}

// 提取页面内容
function extractPageContent() {
  console.log('=== 开始提取页面内容 ===');
  console.log('页面URL:', window.location.href);
  console.log('页面标题:', document.title);
  console.log('==================');
  
  // 移除不需要的元素
  const elementsToRemove = [
    'script', 'style', 'nav', 'header', 'footer', 
    '.advertisement', '.ads', '.sidebar', '.menu',
    '.navigation', '.header', '.footer', '.comment',
    '.social-share', '.related-articles', '.recommendations'
  ];

  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = document.body.innerHTML;

  // 移除不需要的元素
  elementsToRemove.forEach(selector => {
    const elements = tempDiv.querySelectorAll(selector);
    elements.forEach(el => el.remove());
  });

  // 提取结构化内容
  const extractedContent = {
    title: extractTitle(tempDiv),
    authors: extractAuthors(tempDiv),
    abstract: extractAbstract(tempDiv),
    keywords: extractKeywords(tempDiv),
    fullText: extractFullText(tempDiv),
    url: window.location.href,
    domain: window.location.hostname
  };

  // 记录提取结果
  console.log('=== 内容提取结果 ===');
  console.log('标题:', extractedContent.title);
  console.log('作者:', extractedContent.authors);
  console.log('摘要长度:', extractedContent.abstract.length, '字符');
  console.log('关键词:', extractedContent.keywords);
  console.log('全文长度:', extractedContent.fullText.length, '字符');
  console.log('==================');

  // 构建结构化的内容字符串
  const structuredContent = buildStructuredContent(extractedContent);
  
  // 限制长度（避免超出API限制）
  pageContent = structuredContent.substring(0, 12000);

  console.log('=== 最终内容 ===');
  console.log('总长度:', pageContent.length, '字符');
  console.log('==================');

  // 显示提取状态
  addMessage('系统', `已提取页面内容，共 ${pageContent.length} 个字符。`, 'system');
  
  // 更新内容展示区域
  updateContentDisplay();
  
  return pageContent;
}

// 提取文章标题
function extractTitle(container) {
  // 常见的标题选择器
  const titleSelectors = [
    'h1', 'h2', '.title', '.article-title', '.paper-title',
    '[class*="title"]', '[id*="title"]', '.headline',
    'title', '.main-title', '.document-title'
  ];
  
  for (const selector of titleSelectors) {
    const element = container.querySelector(selector);
    if (element) {
      const text = element.textContent.trim();
      if (text.length > 10 && text.length < 200) {
        return text;
      }
    }
  }
  
  // 如果没有找到合适的标题，使用页面title
  return document.title || '未知标题';
}

// 提取作者信息
function extractAuthors(container) {
  const authorSelectors = [
    '.author', '.authors', '.author-list', '.byline',
    '[class*="author"]', '[class*="byline"]', '.contributors'
  ];
  
  for (const selector of authorSelectors) {
    const element = container.querySelector(selector);
    if (element) {
      const text = element.textContent.trim();
      if (text.length > 0 && text.length < 500) {
        return text;
      }
    }
  }
  
  return '作者信息未找到';
}

// 提取摘要
function extractAbstract(container) {
  const abstractSelectors = [
    '.abstract', '.summary', '.synopsis', '.description',
    '[class*="abstract"]', '[id*="abstract"]', '.article-abstract',
    '.paper-abstract', '.document-abstract'
  ];
  
  for (const selector of abstractSelectors) {
    const element = container.querySelector(selector);
    if (element) {
      const text = element.textContent.trim();
      if (text.length > 50 && text.length < 2000) {
        return text;
      }
    }
  }
  
  return '摘要未找到';
}

// 提取关键词
function extractKeywords(container) {
  const keywordSelectors = [
    '.keywords', '.key-words', '.tags', '.subject',
    '[class*="keyword"]', '[class*="tag"]', '.article-keywords'
  ];
  
  for (const selector of keywordSelectors) {
    const element = container.querySelector(selector);
    if (element) {
      const text = element.textContent.trim();
      if (text.length > 0 && text.length < 500) {
        return text;
      }
    }
  }
  
  return '关键词未找到';
}

// 提取全文内容
function extractFullText(container) {
  // 优先选择主要内容区域
  const mainContentSelectors = [
    '.content', '.main-content', '.article-content', '.paper-content',
    '.document-content', '.text-content', '.body-content',
    '[class*="content"]', '[class*="body"]', '.main', '.article'
  ];
  
  let mainContent = null;
  
  // 查找主要内容区域
  for (const selector of mainContentSelectors) {
    const element = container.querySelector(selector);
    if (element) {
      const text = element.textContent.trim();
      if (text.length > 500) {
        mainContent = element;
        break;
      }
    }
  }
  
  // 如果没有找到主要内容区域，使用整个body
  if (!mainContent) {
    mainContent = container;
  }
  
  // 提取文本内容
  let textContent = mainContent.textContent || mainContent.innerText || '';
  
  // 清理文本
  textContent = textContent
    .replace(/\s+/g, ' ')
    .replace(/\n+/g, '\n')
    .replace(/[^\w\s\u4e00-\u9fff\u3000-\u303f\uff00-\uffef.,;:!?()[\]{}"'\-–—…]/g, ' ')
    .trim();
  
  // 限制长度
  return textContent.substring(0, 8000);
}

// 构建结构化的内容字符串
function buildStructuredContent(content) {
  return `=== 文献信息 ===
标题：${content.title}
作者：${content.authors}
来源：${content.domain}
URL：${content.url}

=== 摘要 ===
${content.abstract}

=== 关键词 ===
${content.keywords}

=== 全文内容 ===
${content.fullText}

=== 提取信息 ===
本文档是从网页中自动提取的科研文献内容。请基于以上信息回答用户的问题。`;
}

// 更新内容展示
function updateContentDisplay() {
  const contentStats = document.getElementById('content-stats');
  const contentText = document.getElementById('paperchat-content-text');
  
  // 检查元素是否存在
  if (!contentStats || !contentText) {
    console.warn('内容展示元素未找到，跳过更新');
    return;
  }
  
  if (pageContent) {
    contentStats.textContent = `${pageContent.length} 个字符`;
    contentText.innerHTML = `
      <div class="paperchat-content-display">
        <pre>${pageContent}</pre>
      </div>
    `;
  } else {
    contentStats.textContent = '未提取';
    contentText.innerHTML = `
      <div class="paperchat-content-placeholder">
        点击"重新提取"按钮来获取当前页面的文本内容
      </div>
    `;
  }
}

// 切换标签页
function switchToTab(tabName) {
  const tabs = document.querySelectorAll('.paperchat-tab');
  const tabPanes = document.querySelectorAll('.paperchat-tab-pane');
  
  // 移除所有活动状态
  tabs.forEach(tab => tab.classList.remove('paperchat-tab-active'));
  tabPanes.forEach(pane => pane.classList.remove('paperchat-tab-pane-active'));
  
  // 激活选中的标签页
  const activeTab = document.querySelector(`[data-tab="${tabName}"]`);
  const activePane = document.getElementById(`${tabName}-tab`);
  
  if (activeTab && activePane) {
    activeTab.classList.add('paperchat-tab-active');
    activePane.classList.add('paperchat-tab-pane-active');
  }
}

// 添加消息到聊天窗口
function addMessage(sender, content, type = 'user') {
  const messagesContainer = document.getElementById('paperchat-messages');
  
  // 检查元素是否存在
  if (!messagesContainer) {
    console.warn('消息容器未找到，跳过添加消息');
    return;
  }
  
  const messageDiv = document.createElement('div');
  messageDiv.className = `paperchat-message paperchat-${type}`;
  
  messageDiv.innerHTML = `
    <div class="paperchat-message-content">
      <strong>${sender}:</strong> ${content}
    </div>
  `;
  
  messagesContainer.appendChild(messageDiv);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// 发送消息
async function sendMessage() {
  const input = document.getElementById('paperchat-input');
  const message = input.value.trim();
  
  if (!message) return;
  
  // 添加用户消息
  addMessage('你', message, 'user');
  input.value = '';
  
  // 如果没有页面内容，先提取
  if (!pageContent) {
    addMessage('系统', '正在提取页面内容...', 'system');
    extractPageContent();
  }
  
  // 显示加载状态
  const messagesContainer = document.getElementById('paperchat-messages');
  if (!messagesContainer) {
    console.error('消息容器未找到，无法发送消息');
    return;
  }
  
  const loadingDiv = document.createElement('div');
  loadingDiv.className = 'paperchat-message paperchat-assistant';
  loadingDiv.innerHTML = '<div class="paperchat-message-content">🤔 正在分析文献内容，请稍候...</div>';
  messagesContainer.appendChild(loadingDiv);
  
  try {
    // 准备发送给LLM的内容
    const contextToSend = prepareContextForLLM(pageContent, message);
    
    // 调用流式LLM API
    await callLLMStream(message, contextToSend, loadingDiv);
    
  } catch (error) {
    loadingDiv.remove();
    console.error('发送消息失败:', error);
    addMessage('系统', '抱歉，处理请求时出现错误: ' + error.message, 'error');
  }
}

// 调用流式LLM API
async function callLLMStream(question, context, loadingDiv) {
  try {
    // 发送流式请求给background script
    chrome.runtime.sendMessage({
      type: 'callLLMStream',
      data: {
        question: question,
        context: context.substring(0, 10000), // 限制上下文长度
        conversationHistory: conversationHistory
      }
    });
    
    // 获取消息容器
    const messagesContainer = document.getElementById('paperchat-messages');
    if (!messagesContainer) {
      console.error('消息容器未找到，无法创建流式消息');
      return;
    }
    
    // 创建流式消息容器
    const streamMessageDiv = document.createElement('div');
    streamMessageDiv.className = 'paperchat-message paperchat-assistant streaming';
    streamMessageDiv.innerHTML = '<div class="paperchat-message-content"><span class="stream-content"></span><span class="stream-cursor">|</span></div>';
    
    // 移除加载状态，添加流式消息
    loadingDiv.remove();
    messagesContainer.appendChild(streamMessageDiv);
    
    const contentSpan = streamMessageDiv.querySelector('.stream-content');
    const cursorSpan = streamMessageDiv.querySelector('.stream-cursor');
    let fullResponse = '';
    let isStreaming = true;
    let scrollTimeout = null;
    
    // 防抖滚动函数
    const debouncedScroll = () => {
      if (scrollTimeout) clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        if (messagesContainer && isStreaming) {
          messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }
      }, 100);
    };
    
    // 设置流式消息监听器
    const messageListener = (message) => {
      if (message.type === 'streamChunk' && isStreaming) {
        // 批量更新内容，减少DOM操作
        contentSpan.textContent += message.content;
        fullResponse += message.content;
        
        // 使用防抖滚动，减少频繁滚动
        if (fullResponse.length % 30 === 0) {
          debouncedScroll();
        }
        
        // 减少打字机效果的频率
        if (fullResponse.length % 15 === 0) {
          contentSpan.classList.add('typing');
          setTimeout(() => {
            contentSpan.classList.remove('typing');
          }, 30);
        }
        
      } else if (message.type === 'streamComplete' && isStreaming) {
        // 流式响应完成
        isStreaming = false;
        cursorSpan.style.display = 'none';
        contentSpan.textContent = message.fullResponse;
        streamMessageDiv.classList.remove('streaming');
        streamMessageDiv.classList.add('completed');
        
        // 最终滚动到底部
        if (messagesContainer) {
          messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }
        
        // 清除滚动定时器
        if (scrollTimeout) {
          clearTimeout(scrollTimeout);
        }
        
        // 记录完整的AI响应
        console.log('=== AI完整响应 ===');
        console.log('问题:', question);
        console.log('完整回答:', message.fullResponse);
        console.log('回答长度:', message.fullResponse.length, '字符');
        console.log('==================');
        
        // 更新对话历史
        updateConversationHistory(question, message.fullResponse);
        
        // 移除消息监听器
        chrome.runtime.onMessage.removeListener(messageListener);
        
        // 清除光标闪烁定时器
        if (window.cursorInterval) {
          clearInterval(window.cursorInterval);
        }
        
      } else if (message.type === 'streamError' && isStreaming) {
        // 流式响应错误
        isStreaming = false;
        contentSpan.textContent = '抱歉，处理请求时出现错误: ' + message.error;
        cursorSpan.style.display = 'none';
        streamMessageDiv.classList.remove('streaming');
        streamMessageDiv.classList.add('error');
        
        // 清除滚动定时器
        if (scrollTimeout) {
          clearTimeout(scrollTimeout);
        }
        
        // 记录错误信息
        console.error('=== 流式响应错误 ===');
        console.error('问题:', question);
        console.error('错误:', message.error);
        console.error('==================');
        
        // 移除消息监听器
        chrome.runtime.onMessage.removeListener(messageListener);
        
        // 清除光标闪烁定时器
        if (window.cursorInterval) {
          clearInterval(window.cursorInterval);
        }
      }
    };
    
    // 添加消息监听器
    chrome.runtime.onMessage.addListener(messageListener);
    
    // 设置光标闪烁效果
    window.cursorInterval = setInterval(() => {
      if (isStreaming && cursorSpan.style.display !== 'none') {
        cursorSpan.style.opacity = cursorSpan.style.opacity === '0' ? '1' : '0';
      } else {
        clearInterval(window.cursorInterval);
      }
    }, 500);
    
    // 添加流式开始的视觉反馈
    setTimeout(() => {
      if (isStreaming) {
        contentSpan.textContent = '正在分析文献内容...';
      }
    }, 100);
    
  } catch (error) {
    console.error('流式LLM API调用失败:', error);
    throw error;
  }
}

// 准备发送给LLM的上下文内容
function prepareContextForLLM(content, question) {
  console.log('=== 准备AI上下文 ===');
  console.log('原始内容长度:', content.length, '字符');
  console.log('用户问题:', question);
  
  // 如果内容太长，进行智能截取
  const maxContextLength = 10000; // 限制上下文长度
  
  if (content.length <= maxContextLength) {
    console.log('内容长度在限制内，直接使用');
    console.log('最终上下文长度:', content.length, '字符');
    console.log('==================');
    return content;
  }
  
  console.log('内容过长，进行智能截取');
  
  // 智能截取：优先保留标题、摘要、关键词等关键信息
  const sections = content.split('===');
  let importantContent = '';
  
  // 保留文献信息、摘要、关键词部分
  for (let i = 0; i < sections.length; i++) {
    const section = sections[i].trim();
    if (section.includes('文献信息') || 
        section.includes('摘要') || 
        section.includes('关键词')) {
      importantContent += '===' + section + '\n';
    }
  }
  
  console.log('关键信息部分长度:', importantContent.length, '字符');
  
  // 从全文内容中截取相关部分
  const fullTextMatch = content.match(/=== 全文内容 ===\n([\s\S]*?)(?=\n===|$)/);
  if (fullTextMatch) {
    let fullText = fullTextMatch[1];
    
    // 如果问题包含特定关键词，尝试找到相关内容
    const keywords = extractKeywordsFromQuestion(question);
    if (keywords.length > 0) {
      console.log('提取的关键词:', keywords);
      const relevantText = findRelevantText(fullText, keywords);
      if (relevantText) {
        importantContent += '=== 相关全文内容 ===\n' + relevantText + '\n';
        console.log('找到相关内容，长度:', relevantText.length, '字符');
      }
    }
    
    // 如果还没有足够的内容，添加全文的开头和结尾部分
    if (importantContent.length < maxContextLength * 0.7) {
      const remainingLength = maxContextLength - importantContent.length;
      const halfLength = Math.floor(remainingLength / 2);
      
      const startText = fullText.substring(0, halfLength);
      const endText = fullText.substring(fullText.length - halfLength);
      
      importantContent += '=== 全文开头 ===\n' + startText + '\n';
      importantContent += '=== 全文结尾 ===\n' + endText + '\n';
      
      console.log('添加开头和结尾部分，各', halfLength, '字符');
    }
  }
  
  importantContent += '=== 提取信息 ===\n本文档是从网页中自动提取的科研文献内容。由于内容较长，已进行智能截取，优先保留了关键信息。请基于以上信息回答用户的问题。';
  
  console.log('最终上下文长度:', importantContent.length, '字符');
  console.log('==================');
  
  return importantContent;
}

// 从问题中提取关键词
function extractKeywordsFromQuestion(question) {
  // 简单的关键词提取逻辑
  const stopWords = ['什么', '如何', '为什么', '哪些', '这个', '那个', '研究', '方法', '结果', '结论', '意义', '贡献'];
  const words = question.replace(/[^\u4e00-\u9fff\w]/g, ' ').split(/\s+/);
  
  return words.filter(word => 
    word.length > 1 && 
    !stopWords.includes(word) &&
    !/^[0-9]+$/.test(word)
  );
}

// 在文本中查找相关内容
function findRelevantText(text, keywords) {
  const sentences = text.split(/[。！？.!?]/);
  const relevantSentences = [];
  
  for (const sentence of sentences) {
    for (const keyword of keywords) {
      if (sentence.includes(keyword)) {
        relevantSentences.push(sentence);
        break;
      }
    }
  }
  
  if (relevantSentences.length > 0) {
    return relevantSentences.slice(0, 10).join('。') + '。'; // 限制句子数量
  }
  
  return null;
}

// 更新对话历史
function updateConversationHistory(userMessage, assistantResponse) {
  // 添加用户消息到历史
  conversationHistory.push({
    role: 'user',
    content: userMessage
  });
  
  // 添加助手回复到历史
  conversationHistory.push({
    role: 'assistant',
    content: assistantResponse
  });
  
  // 限制历史长度（保留最近10轮对话）
  if (conversationHistory.length > 20) {
    conversationHistory = conversationHistory.slice(-20);
  }
}

// 调用LLM API
async function callLLM(question, context) {
  try {
    // 发送消息给background script
    const response = await chrome.runtime.sendMessage({
      type: 'callLLM',
      data: {
        question: question,
        context: context.substring(0, 6000), // 限制上下文长度
        conversationHistory: conversationHistory
      }
    });
    
    if (response.success) {
      return response.response;
    } else {
      throw new Error(response.error || 'API调用失败');
    }
  } catch (error) {
    console.error('LLM API调用失败:', error);
    // 如果API调用失败，返回模拟响应
    return getMockResponse(question, context);
  }
}

// 生成模拟响应（备用）
function getMockResponse(question, context) {
  const responses = [
    `根据文献内容分析，${question}可以从以下几个方面来理解：\n\n1. 概念定义：文献中对相关概念有明确的定义...\n2. 研究方法：采用了...\n3. 主要发现：研究结果表明...\n\n这些发现对于理解该领域具有重要意义。`,
    
    `文献中关于${question}的讨论主要集中在以下几个方面：\n\n• 理论基础：基于...理论\n• 实验设计：通过...方法\n• 结果分析：数据显示...\n• 结论：研究证实了...`,
    
    `基于文献内容，${question}的答案是：\n\n文献通过系统性的研究，发现...。这一发现与现有理论相符，同时也提出了新的见解。研究方法的创新之处在于...，这为后续研究提供了重要参考。`,
    
    `文献中对${question}的处理体现了以下特点：\n\n1. 严谨性：采用了严格的实验设计\n2. 创新性：提出了新的分析框架\n3. 实用性：结果具有实际应用价值\n\n这些特点使得该研究在相关领域具有重要地位。`
  ];
  
  return responses[Math.floor(Math.random() * responses.length)] + 
         "\n\n（注：这是模拟响应，请配置真实的LLM API以获得更好的体验）";
}

// 监听来自popup的消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // 只记录重要的消息类型，跳过streamChunk的日志
  if (message.type !== 'streamChunk') {
    console.log('Content script收到消息:', message);
  }
  
  try {
    switch (message.action) {
      case 'toggleChat':
        toggleChatWindow();
        sendResponse({ success: true });
        break;
      case 'extractContent':
        const content = extractPageContent();
        sendResponse({ success: true, content: content });
        break;
      default:
        console.warn('未知的消息类型:', message.action);
        sendResponse({ success: false, error: '未知的消息类型' });
    }
  } catch (error) {
    console.error('处理消息时出错:', error);
    sendResponse({ success: false, error: error.message });
  }
  
  return true; // 保持消息通道开放
});

// 添加快捷键支持
document.addEventListener('keydown', (e) => {
  // Ctrl+Shift+C 切换聊天窗口
  if (e.ctrlKey && e.shiftKey && e.key === 'C') {
    e.preventDefault();
    toggleChatWindow();
  }
});

// 初始化
console.log('PaperChat content script loaded'); 