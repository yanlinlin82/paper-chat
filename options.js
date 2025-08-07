// 设置页面逻辑
document.addEventListener('DOMContentLoaded', function() {
  const form = document.getElementById('settingsForm');
  const apiKeyInput = document.getElementById('apiKey');
  const apiEndpointInput = document.getElementById('apiEndpoint');
  const modelSelect = document.getElementById('model');
  const maxTokensInput = document.getElementById('maxTokens');
  const testApiBtn = document.getElementById('testApi');
  const resetBtn = document.getElementById('resetSettings');
  const statusDiv = document.getElementById('status');
  const providerCards = document.querySelectorAll('.provider-card');

  let selectedProvider = 'openai';

  // 加载保存的设置
  loadSettings();

  // 提供商选择
  providerCards.forEach(card => {
    card.addEventListener('click', () => {
      // 移除其他选中状态
      providerCards.forEach(c => c.classList.remove('selected'));
      // 添加当前选中状态
      card.classList.add('selected');
      
      selectedProvider = card.dataset.provider;
      updateEndpointByProvider(selectedProvider);
    });
  });

  // 根据提供商更新端点
  function updateEndpointByProvider(provider) {
    const endpoints = {
      openai: 'https://api.openai.com/v1/chat/completions',
      deepseek: 'https://api.deepseek.com/v1/chat/completions',
      anthropic: 'https://api.anthropic.com/v1/messages',
      azure: 'https://your-resource.openai.azure.com/openai/deployments/your-deployment/chat/completions?api-version=2023-05-15',
      custom: ''
    };
    
    apiEndpointInput.value = endpoints[provider] || '';
  }

  // 加载设置
  async function loadSettings() {
    try {
      const settings = await chrome.storage.local.get([
        'apiKey', 'apiEndpoint', 'model', 'maxTokens', 'provider'
      ]);
      
      if (settings.apiKey) apiKeyInput.value = settings.apiKey;
      if (settings.apiEndpoint) apiEndpointInput.value = settings.apiEndpoint;
      if (settings.model) modelSelect.value = settings.model;
      if (settings.maxTokens) maxTokensInput.value = settings.maxTokens;
      if (settings.provider) {
        selectedProvider = settings.provider;
        providerCards.forEach(card => {
          if (card.dataset.provider === selectedProvider) {
            card.classList.add('selected');
          }
        });
      }
    } catch (error) {
      showStatus('加载设置失败: ' + error.message, 'error');
    }
  }

  // 保存设置
  async function saveSettings() {
    const settings = {
      apiKey: apiKeyInput.value.trim(),
      apiEndpoint: apiEndpointInput.value.trim(),
      model: modelSelect.value,
      maxTokens: parseInt(maxTokensInput.value) || 1000,
      provider: selectedProvider
    };

    try {
      await chrome.storage.local.set(settings);
      showStatus('设置已保存', 'success');
    } catch (error) {
      showStatus('保存设置失败: ' + error.message, 'error');
    }
  }

  // 测试API连接
  async function testApiConnection() {
    const apiKey = apiKeyInput.value.trim();
    const apiEndpoint = apiEndpointInput.value.trim();
    const model = modelSelect.value;

    if (!apiKey || !apiEndpoint) {
      showStatus('请先填写API密钥和端点', 'error');
      return;
    }

    testApiBtn.disabled = true;
    testApiBtn.textContent = '测试中...';

    try {
      const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: model,
          messages: [
            {
              role: 'user',
              content: 'Hello, this is a test message.'
            }
          ],
          max_tokens: 10
        })
      });

      if (response.ok) {
        showStatus('API连接测试成功！', 'success');
      } else {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`HTTP ${response.status}: ${errorData.error?.message || '未知错误'}`);
      }
    } catch (error) {
      showStatus('API连接测试失败: ' + error.message, 'error');
    } finally {
      testApiBtn.disabled = false;
      testApiBtn.textContent = '测试连接';
    }
  }

  // 重置设置
  async function resetSettings() {
    if (confirm('确定要重置所有设置吗？')) {
      try {
        await chrome.storage.local.clear();
        apiKeyInput.value = '';
        apiEndpointInput.value = 'https://api.openai.com/v1/chat/completions';
        modelSelect.value = 'gpt-3.5-turbo';
        maxTokensInput.value = '1000';
        
        // 重置提供商选择
        providerCards.forEach(card => card.classList.remove('selected'));
        providerCards[0].classList.add('selected');
        selectedProvider = 'openai';
        
        showStatus('设置已重置', 'success');
      } catch (error) {
        showStatus('重置设置失败: ' + error.message, 'error');
      }
    }
  }

  // 显示状态消息
  function showStatus(message, type) {
    statusDiv.textContent = message;
    statusDiv.className = `status ${type}`;
    statusDiv.style.display = 'block';
    
    // 3秒后自动隐藏
    setTimeout(() => {
      statusDiv.style.display = 'none';
    }, 3000);
  }

  // 表单提交
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    saveSettings();
  });

  // 测试API按钮
  testApiBtn.addEventListener('click', testApiConnection);

  // 重置按钮
  resetBtn.addEventListener('click', resetSettings);

  // 初始化默认选择
  providerCards[0].classList.add('selected');
}); 