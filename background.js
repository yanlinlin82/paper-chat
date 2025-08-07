// Background script for PaperChat extension

// 插件安装时的初始化
chrome.runtime.onInstalled.addListener(() => {
  console.log('PaperChat extension installed');
  
  // 设置默认配置
  chrome.storage.local.set({
    apiKey: '',
    apiEndpoint: 'https://api.openai.com/v1/chat/completions',
    model: 'gpt-3.5-turbo',
    maxTokens: 1000
  });
  
  // 创建右键菜单
  createContextMenus();
});

// 监听图标点击事件
chrome.action.onClicked.addListener(async (tab) => {
  try {
    // 检查是否在特殊页面
    if (tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://') || tab.url.startsWith('edge://')) {
      console.log('无法在此页面使用插件');
      return;
    }
    
    // 发送消息给content script打开聊天窗口
    await chrome.tabs.sendMessage(tab.id, { action: 'toggleChat' });
  } catch (error) {
    console.error('打开聊天窗口失败:', error);
  }
});

// 监听来自content script的消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'callLLM') {
    handleLLMRequest(message.data)
      .then(response => {
        sendResponse({ success: true, response });
      })
      .catch(error => {
        sendResponse({ success: false, error: error.message });
      });
    return true; // 保持消息通道开放
  } else if (message.type === 'callLLMStream') {
    handleLLMStreamRequest(message.data, sender.tab.id);
    return true; // 保持消息通道开放
  }
});

// 处理LLM请求
async function handleLLMRequest(data) {
  const { question, context, conversationHistory = [] } = data;
  
  // 获取配置
  const config = await chrome.storage.local.get(['apiKey', 'apiEndpoint', 'model', 'maxTokens', 'provider']);
  
  // 如果没有配置API密钥，返回模拟响应
  if (!config.apiKey) {
    return getMockResponse(question, context);
  }
  
  try {
    // 构建优化的系统提示词
    const systemPrompt = `你是一个专业的科研文献阅读助手PaperChat。你的任务是帮助用户理解和分析科研文献内容。

你的能力包括：
1. 准确理解文献的研究目的、方法、结果和结论
2. 解释专业术语和概念
3. 分析研究的意义和贡献
4. 识别研究的局限性和未来方向
5. 提供深入的分析和见解

回答要求：
- 基于提供的文献内容进行回答，不要编造信息
- 使用清晰、准确的语言
- 提供结构化的回答，可以使用要点、编号等方式
- 如果文献中没有相关信息，请明确说明
- 保持专业性和客观性
- 适当引用文献中的具体内容支持你的回答

请基于以下文献内容回答用户的问题：`;

    // 构建消息历史
    const messages = [
      {
        role: 'system',
        content: systemPrompt
      }
    ];
    
    // 添加对话历史（限制长度）
    if (conversationHistory.length > 0) {
      // 只保留最近的对话历史，避免超出token限制
      const recentHistory = conversationHistory.slice(-6); // 保留最近3轮对话
      messages.push(...recentHistory);
    }
    
    // 构建当前问题的消息
    const userMessage = `文献内容：
${context}

用户问题：${question}

请基于上述文献内容，提供详细、准确的回答。如果文献中没有相关信息，请明确说明。`;
    
    messages.push({
      role: 'user',
      content: userMessage
    });
    
    // 构建请求体
    const requestBody = buildRequestBody(config, messages);
    
    // 发送请求
    const response = await fetch(config.apiEndpoint, {
      method: 'POST',
      headers: buildHeaders(config),
      body: JSON.stringify(requestBody)
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`API请求失败: ${response.status} - ${errorData.error?.message || '未知错误'}`);
    }
    
    const result = await response.json();
    return extractResponseContent(result, config.provider);
    
  } catch (error) {
    console.error('LLM API调用失败:', error);
    // 如果API调用失败，返回模拟响应
    return getMockResponse(question, context) + '\n\n（注：API调用失败，这是模拟响应）';
  }
}

// 处理流式LLM请求
async function handleLLMStreamRequest(data, tabId) {
  const { question, context, conversationHistory = [] } = data;
  
  // 记录AI调用开始
  console.log('=== 开始AI流式调用 ===');
  console.log('问题:', question);
  console.log('上下文长度:', context.length, '字符');
  console.log('对话历史长度:', conversationHistory.length, '轮');
  console.log('==================');
  
  // 获取配置
  const config = await chrome.storage.local.get(['apiKey', 'apiEndpoint', 'model', 'maxTokens', 'provider']);
  
  // 如果没有配置API密钥，返回模拟流式响应
  if (!config.apiKey) {
    console.log('未配置API密钥，使用模拟响应');
    sendMockStreamResponse(tabId, question, context);
    return;
  }
  
  try {
    // 构建优化的系统提示词
    const systemPrompt = `你是一个专业的科研文献阅读助手PaperChat。你的任务是帮助用户理解和分析科研文献内容。

你的能力包括：
1. 准确理解文献的研究目的、方法、结果和结论
2. 解释专业术语和概念
3. 分析研究的意义和贡献
4. 识别研究的局限性和未来方向
5. 提供深入的分析和见解

回答要求：
- 基于提供的文献内容进行回答，不要编造信息
- 使用清晰、准确的语言
- 提供结构化的回答，可以使用要点、编号等方式
- 如果文献中没有相关信息，请明确说明
- 保持专业性和客观性
- 适当引用文献中的具体内容支持你的回答

请基于以下文献内容回答用户的问题：`;

    // 构建消息历史
    const messages = [
      {
        role: 'system',
        content: systemPrompt
      }
    ];
    
    // 添加对话历史（限制长度）
    if (conversationHistory.length > 0) {
      const recentHistory = conversationHistory.slice(-6);
      messages.push(...recentHistory);
    }
    
    // 构建当前问题的消息
    const userMessage = `文献内容：
${context}

用户问题：${question}

请基于上述文献内容，提供详细、准确的回答。如果文献中没有相关信息，请明确说明。`;
    
    messages.push({
      role: 'user',
      content: userMessage
    });
    
    // 记录请求信息
    console.log('=== AI请求详情 ===');
    console.log('API端点:', config.apiEndpoint);
    console.log('模型:', config.model);
    console.log('提供商:', config.provider);
    console.log('消息数量:', messages.length);
    console.log('用户消息长度:', userMessage.length, '字符');
    console.log('==================');
    
    // 构建流式请求体
    const requestBody = buildStreamRequestBody(config, messages);
    
    // 发送流式请求
    const response = await fetch(config.apiEndpoint, {
      method: 'POST',
      headers: buildHeaders(config),
      body: JSON.stringify(requestBody)
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorMessage = `API请求失败: ${response.status} - ${errorData.error?.message || '未知错误'}`;
      console.error('=== API请求失败 ===');
      console.error('状态码:', response.status);
      console.error('错误详情:', errorData);
      console.error('==================');
      throw new Error(errorMessage);
    }
    
    console.log('=== 开始处理流式响应 ===');
    
    // 处理流式响应
    await handleStreamResponse(response, tabId, config.provider);
    
  } catch (error) {
    console.error('=== 流式LLM API调用失败 ===');
    console.error('错误:', error.message);
    console.error('==================');
    // 发送错误消息
    chrome.tabs.sendMessage(tabId, {
      type: 'streamError',
      error: error.message
    });
  }
}

// 构建请求体
function buildRequestBody(config, messages) {
  const baseBody = {
    model: config.model,
    messages: messages,
    max_tokens: config.maxTokens || 1000,
    temperature: 0.7
  };
  
  // 根据不同的提供商添加特定参数
  switch (config.provider) {
    case 'openai':
    case 'azure':
      return baseBody;
    case 'deepseek':
      return {
        ...baseBody,
        stream: false
      };
    case 'anthropic':
      return {
        model: config.model,
        max_tokens: config.maxTokens || 1000,
        messages: messages.map(msg => ({
          role: msg.role === 'assistant' ? 'assistant' : 'user',
          content: msg.content
        }))
      };
    default:
      return baseBody;
  }
}

// 构建流式请求体
function buildStreamRequestBody(config, messages) {
  const baseBody = {
    model: config.model,
    messages: messages,
    max_tokens: config.maxTokens || 1000,
    temperature: 0.7,
    stream: true // 启用流式输出
  };
  
  // 根据不同的提供商添加特定参数
  switch (config.provider) {
    case 'openai':
    case 'azure':
      return baseBody;
    case 'deepseek':
      return {
        ...baseBody,
        stream: true
      };
    case 'anthropic':
      return {
        model: config.model,
        max_tokens: config.maxTokens || 1000,
        messages: messages.map(msg => ({
          role: msg.role === 'assistant' ? 'assistant' : 'user',
          content: msg.content
        })),
        stream: true
      };
    default:
      return baseBody;
  }
}

// 构建请求头
function buildHeaders(config) {
  const headers = {
    'Content-Type': 'application/json'
  };
  
  switch (config.provider) {
    case 'openai':
    case 'deepseek':
      headers['Authorization'] = `Bearer ${config.apiKey}`;
      break;
    case 'azure':
      headers['api-key'] = config.apiKey;
      break;
    case 'anthropic':
      headers['x-api-key'] = config.apiKey;
      headers['anthropic-version'] = '2023-06-01';
      break;
    default:
      headers['Authorization'] = `Bearer ${config.apiKey}`;
  }
  
  return headers;
}

// 提取响应内容
function extractResponseContent(result, provider) {
  switch (provider) {
    case 'openai':
    case 'azure':
    case 'deepseek':
      return result.choices[0].message.content;
    case 'anthropic':
      return result.content[0].text;
    default:
      return result.choices?.[0]?.message?.content || result.content?.[0]?.text || '无法解析响应';
  }
}

// 提取流式内容
function extractStreamContent(parsed, provider) {
  switch (provider) {
    case 'openai':
    case 'azure':
    case 'deepseek':
      return parsed.choices?.[0]?.delta?.content || '';
    case 'anthropic':
      return parsed.content?.[0]?.text || '';
    default:
      return parsed.choices?.[0]?.delta?.content || parsed.content?.[0]?.text || '';
  }
}

// 生成模拟响应
function getMockResponse(question, context) {
  // 从上下文中提取关键信息
  const titleMatch = context.match(/标题：([^\n]+)/);
  const abstractMatch = context.match(/摘要：\n([\s\S]*?)(?=\n===|$)/);
  const fullTextMatch = context.match(/全文内容：\n([\s\S]*?)(?=\n===|$)/);
  
  const title = titleMatch ? titleMatch[1] : '未知标题';
  const abstract = abstractMatch ? abstractMatch[1].trim() : '';
  const fullText = fullTextMatch ? fullTextMatch[1].trim() : '';
  
  // 基于问题类型生成不同的回答
  if (question.includes('研究目的') || question.includes('主要目的')) {
    return `根据文献《${title}》的内容分析，该研究的主要目的是：

${abstract ? `从摘要中可以看出，${abstract.substring(0, 200)}...` : '文献中详细探讨了相关研究问题。'}

具体来说，该研究旨在：
1. 解决现有研究中的关键问题
2. 提出新的研究方法或理论框架
3. 验证相关假设的有效性
4. 为后续研究提供重要参考

这项研究对于推动该领域的发展具有重要意义。`;
    
  } else if (question.includes('研究方法') || question.includes('方法')) {
    return `文献《${title}》中采用的研究方法主要包括：

${fullText ? `通过分析文献内容，研究采用了系统性的方法：${fullText.substring(0, 300)}...` : '研究采用了严谨的科学方法。'}

主要研究方法包括：
1. 文献综述和理论分析
2. 实验设计和数据收集
3. 统计分析和模型构建
4. 结果验证和讨论

这些方法的组合确保了研究的科学性和可靠性。`;
    
  } else if (question.includes('主要结果') || question.includes('结果')) {
    return `文献《${title}》的主要研究结果包括：

${abstract ? `根据摘要，研究取得了以下重要发现：${abstract.substring(0, 250)}...` : '研究获得了多项重要发现。'}

主要结果总结：
1. 验证了研究假设的有效性
2. 发现了新的现象或规律
3. 提出了改进建议或解决方案
4. 为实践应用提供了指导

这些结果对于相关领域具有重要的理论和实践意义。`;
    
  } else if (question.includes('研究意义') || question.includes('意义')) {
    return `文献《${title}》的研究意义体现在以下几个方面：

${abstract ? `该研究的重要意义在于：${abstract.substring(0, 200)}...` : '该研究具有重要的学术和实践价值。'}

研究意义包括：
1. 理论贡献：丰富了相关理论体系
2. 方法创新：提供了新的研究思路
3. 实践指导：为实际应用提供参考
4. 未来方向：为后续研究指明方向

这项研究为该领域的发展做出了重要贡献。`;
    
  } else if (question.includes('关键技术') || question.includes('技术')) {
    return `文献《${title}》中涉及的关键技术包括：

${fullText ? `研究中采用了多项关键技术：${fullText.substring(0, 300)}...` : '研究涉及多种先进技术。'}

关键技术要点：
1. 数据收集和处理技术
2. 分析方法和工具
3. 验证和评估技术
4. 应用和推广技术

这些技术的合理运用是研究成功的重要保障。`;
    
  } else if (question.includes('局限性') || question.includes('局限')) {
    return `文献《${title}》的研究局限性主要体现在：

${fullText ? `尽管研究取得了重要成果，但仍存在一些局限：${fullText.substring(0, 250)}...` : '研究存在一些需要改进的地方。'}

主要局限性：
1. 样本范围和代表性
2. 方法学上的限制
3. 外部效度问题
4. 未来研究方向

这些局限性为后续研究提供了改进空间。`;
    
  } else {
    // 通用回答
    return `基于文献《${title}》的内容，关于"${question}"的回答如下：

${abstract ? `文献摘要显示：${abstract.substring(0, 300)}...` : '文献对该问题进行了深入探讨。'}

主要观点包括：
1. 文献提供了相关问题的详细分析
2. 采用了科学的研究方法
3. 得出了有价值的结论
4. 为后续研究提供了重要参考

建议进一步阅读文献的详细内容以获得更全面的理解。`;
  }
}

// 处理流式响应
async function handleStreamResponse(response, tabId, provider) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullResponse = '';
  let chunkCount = 0;
  
  try {
    while (true) {
      const { done, value } = await reader.read();
      
      if (done) break;
      
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop(); // 保留不完整的行
      
      for (const line of lines) {
        if (line.trim() === '') continue;
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data === '[DONE]') {
            // 流式响应结束
            console.log('=== 流式响应完成 ===');
            console.log('总块数:', chunkCount);
            console.log('完整响应长度:', fullResponse.length, '字符');
            console.log('==================');
            
            chrome.tabs.sendMessage(tabId, {
              type: 'streamComplete',
              fullResponse: fullResponse
            });
            return;
          }
          
          try {
            const parsed = JSON.parse(data);
            const content = extractStreamContent(parsed, provider);
            
            if (content) {
              fullResponse += content;
              chunkCount++;
              
              // 只在每10个块或响应完成时记录日志
              if (chunkCount % 10 === 0 || fullResponse.length > 1000) {
                console.log(`流式块 ${chunkCount}: 当前长度 ${fullResponse.length} 字符`);
              }
              
              // 发送流式内容到content script
              chrome.tabs.sendMessage(tabId, {
                type: 'streamChunk',
                content: content
              });
            }
          } catch (e) {
            console.warn('解析流式数据失败:', e);
          }
        }
      }
    }
  } catch (error) {
    console.error('=== 处理流式响应失败 ===');
    console.error('错误:', error.message);
    console.error('已接收块数:', chunkCount);
    console.error('已接收内容长度:', fullResponse.length, '字符');
    console.error('==================');
    
    chrome.tabs.sendMessage(tabId, {
      type: 'streamError',
      error: error.message
    });
  }
}

// 发送模拟流式响应
function sendMockStreamResponse(tabId, question, context) {
  const mockResponse = getMockResponse(question, context);
  const words = mockResponse.split('');
  let currentText = '';
  let charCount = 0;
  
  console.log('=== 开始模拟流式响应 ===');
  console.log('模拟响应长度:', mockResponse.length, '字符');
  console.log('==================');
  
  const streamInterval = setInterval(() => {
    if (words.length > 0) {
      const newChar = words.shift();
      currentText += newChar;
      charCount++;
      
      // 只在每20个字符记录一次日志
      if (charCount % 20 === 0) {
        console.log(`模拟流式: 已发送 ${charCount} 字符`);
      }
      
      chrome.tabs.sendMessage(tabId, {
        type: 'streamChunk',
        content: newChar
      });
    } else {
      clearInterval(streamInterval);
      console.log('=== 模拟流式响应完成 ===');
      console.log('总字符数:', charCount);
      console.log('完整响应:', currentText);
      console.log('==================');
      
      chrome.tabs.sendMessage(tabId, {
        type: 'streamComplete',
        fullResponse: currentText
      });
    }
  }, 50); // 每50ms发送一个字符
}

// 处理右键菜单
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'paperchat-extract',
    title: '提取页面内容到PaperChat',
    contexts: ['page']
  });
  
  chrome.contextMenus.create({
    id: 'paperchat-chat',
    title: '打开PaperChat聊天窗口',
    contexts: ['page']
  });
});

// 处理右键菜单点击
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'paperchat-extract') {
    chrome.tabs.sendMessage(tab.id, { action: 'extractContent' });
  } else if (info.menuItemId === 'paperchat-chat') {
    chrome.tabs.sendMessage(tab.id, { action: 'toggleChat' });
  }
});
