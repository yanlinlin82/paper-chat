document.addEventListener('DOMContentLoaded', function() {
  const toggleChatBtn = document.getElementById('toggleChat');
  const extractContentBtn = document.getElementById('extractContent');
  const openSettingsBtn = document.getElementById('openSettings');
  const statusDiv = document.getElementById('status');

  // 切换聊天窗口
  toggleChatBtn.addEventListener('click', async () => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      // 检查是否在特殊页面
      if (tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://') || tab.url.startsWith('edge://')) {
        statusDiv.textContent = '错误: 无法在此页面使用插件';
        return;
      }
      
      // 尝试注入content script
      try {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ['content.js']
        });
      } catch (injectError) {
        console.log('Content script可能已经存在:', injectError.message);
      }
      
      // 发送消息给content script
      const response = await chrome.tabs.sendMessage(tab.id, { action: 'toggleChat' });
      if (response && response.success) {
        statusDiv.textContent = '聊天窗口已切换';
      } else {
        statusDiv.textContent = '操作失败: ' + (response?.error || '未知错误');
      }
    } catch (error) {
      console.error('切换聊天窗口失败:', error);
      statusDiv.textContent = '操作失败: ' + error.message;
    }
  });

  // 提取页面内容
  extractContentBtn.addEventListener('click', async () => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      // 检查是否在特殊页面
      if (tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://') || tab.url.startsWith('edge://')) {
        statusDiv.textContent = '错误: 无法在此页面使用插件';
        return;
      }
      
      // 尝试注入content script
      try {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ['content.js']
        });
      } catch (injectError) {
        console.log('Content script可能已经存在:', injectError.message);
      }
      
      const response = await chrome.tabs.sendMessage(tab.id, { action: 'extractContent' });
      if (response && response.success) {
        statusDiv.textContent = '页面内容已提取';
      } else {
        statusDiv.textContent = '操作失败: ' + (response?.error || '未知错误');
      }
    } catch (error) {
      console.error('提取页面内容失败:', error);
      statusDiv.textContent = '操作失败: ' + error.message;
    }
  });

  // 打开设置页面
  openSettingsBtn.addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  // 监听来自content script的消息
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'status') {
      statusDiv.textContent = message.text;
    }
  });
});
