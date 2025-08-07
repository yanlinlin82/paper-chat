// PaperChat 调试脚本
// 在浏览器控制台中运行此脚本来诊断问题

console.log('=== PaperChat 调试工具 ===');

// 检查插件是否已加载
function checkExtension() {
  console.log('1. 检查插件状态...');
  
  if (typeof chrome !== 'undefined' && chrome.runtime) {
    console.log('✅ Chrome扩展API可用');
    
    // 检查插件ID
    chrome.runtime.getManifest().then(manifest => {
      console.log('✅ 插件清单加载成功:', manifest.name);
    }).catch(error => {
      console.log('❌ 插件清单加载失败:', error);
    });
  } else {
    console.log('❌ Chrome扩展API不可用');
  }
}

// 检查content script是否已注入
function checkContentScript() {
  console.log('2. 检查Content Script状态...');
  
  if (window.paperchatInitialized) {
    console.log('✅ PaperChat Content Script已初始化');
  } else {
    console.log('❌ PaperChat Content Script未初始化');
  }
  
  // 检查聊天窗口元素
  const chatWindow = document.getElementById('paperchat-window');
  if (chatWindow) {
    console.log('✅ 聊天窗口元素存在');
  } else {
    console.log('❌ 聊天窗口元素不存在');
  }
}

// 测试消息传递
function testMessagePassing() {
  console.log('3. 测试消息传递...');
  
  try {
    chrome.runtime.sendMessage({ type: 'test', data: 'Hello from debug script' }, response => {
      if (chrome.runtime.lastError) {
        console.log('❌ 消息传递失败:', chrome.runtime.lastError.message);
      } else {
        console.log('✅ 消息传递成功:', response);
      }
    });
  } catch (error) {
    console.log('❌ 消息传递异常:', error);
  }
}

// 检查页面内容
function checkPageContent() {
  console.log('4. 检查页面内容...');
  
  const bodyText = document.body.textContent || '';
  console.log('页面文本长度:', bodyText.length);
  console.log('页面标题:', document.title);
  console.log('页面URL:', window.location.href);
  
  if (bodyText.length > 100) {
    console.log('✅ 页面有足够的内容');
  } else {
    console.log('❌ 页面内容太少');
  }
}

// 手动触发聊天窗口
function triggerChatWindow() {
  console.log('5. 手动触发聊天窗口...');
  
  try {
    // 创建聊天窗口
    const chatWindow = document.createElement('div');
    chatWindow.id = 'paperchat-window';
    chatWindow.innerHTML = `
      <div class="paperchat-header">
        <div class="paperchat-title">PaperChat - 调试模式</div>
        <div class="paperchat-controls">
          <button class="paperchat-btn paperchat-close" onclick="this.parentElement.parentElement.remove()">×</button>
        </div>
      </div>
      <div class="paperchat-body">
        <div class="paperchat-tabs">
          <button class="paperchat-tab paperchat-tab-active" data-tab="chat">💬 聊天</button>
          <button class="paperchat-tab" data-tab="content">📄 内容</button>
        </div>
        <div class="paperchat-tab-content">
          <div class="paperchat-tab-pane paperchat-tab-pane-active" id="chat-tab">
            <div class="paperchat-messages">
              <div class="paperchat-message paperchat-system">
                <div class="paperchat-message-content">
                  调试模式已启动。如果看到这个消息，说明Content Script正常工作。
                </div>
              </div>
            </div>
          </div>
          <div class="paperchat-tab-pane" id="content-tab">
            <div class="paperchat-content-viewer">
              <div class="paperchat-content-header">
                <h4>提取的页面内容</h4>
                <div class="paperchat-content-stats">
                  <span>调试模式</span>
                </div>
              </div>
              <div class="paperchat-content-text">
                <div class="paperchat-content-placeholder">
                  调试模式下的内容展示区域
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
    
    // 添加样式
    chatWindow.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      width: 300px;
      height: 200px;
      background: white;
      border: 2px solid #007bff;
      border-radius: 8px;
      z-index: 10000;
      font-family: Arial, sans-serif;
    `;
    
    document.body.appendChild(chatWindow);
    console.log('✅ 手动聊天窗口已创建');
  } catch (error) {
    console.log('❌ 创建聊天窗口失败:', error);
  }
}

// 运行所有检查
function runAllChecks() {
  console.log('开始运行所有检查...\n');
  
  checkExtension();
  setTimeout(() => {
    checkContentScript();
    setTimeout(() => {
      testMessagePassing();
      setTimeout(() => {
        checkPageContent();
        setTimeout(() => {
          triggerChatWindow();
          console.log('\n=== 检查完成 ===');
          console.log('如果看到聊天窗口，说明基本功能正常');
          console.log('如果仍有问题，请检查控制台错误信息');
        }, 500);
      }, 500);
    }, 500);
  }, 500);
}

// 导出函数到全局
window.paperchatDebug = {
  checkExtension,
  checkContentScript,
  testMessagePassing,
  checkPageContent,
  triggerChatWindow,
  runAllChecks
};

console.log('调试工具已加载。运行 paperchatDebug.runAllChecks() 开始检查'); 