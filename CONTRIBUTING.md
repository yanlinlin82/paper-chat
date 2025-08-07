# 贡献指南

感谢你考虑为PaperChat项目做出贡献！我们欢迎各种形式的贡献，包括但不限于：

- 🐛 报告Bug
- 💡 提出新功能建议
- 📝 改进文档
- 🔧 提交代码修复
- 🎨 改进用户界面

## 开发环境设置

### 前置要求

- Chrome浏览器
- 基本的JavaScript/HTML/CSS知识
- Git版本控制

### 本地开发

1. **克隆项目**
   ```bash
   git clone https://github.com/your-username/PaperChat.git
   cd PaperChat
   ```

2. **在Chrome中加载插件**
   - 打开Chrome浏览器
   - 访问 `chrome://extensions/`
   - 开启"开发者模式"
   - 点击"加载已解压的扩展程序"
   - 选择项目文件夹

3. **开发调试**
   - 修改代码后，在扩展管理页面点击"重新加载"
   - 刷新目标网页以重新加载content script
   - 使用Chrome开发者工具查看console输出

## 代码规范

### 文件结构

```
PaperChat/
├── manifest.json          # 插件配置文件
├── popup.html            # 弹出窗口界面
├── popup.js              # 弹出窗口逻辑
├── content.js            # 内容脚本
├── content.css           # 样式文件
├── background.js         # 后台脚本
├── options.html          # 设置页面
├── options.js            # 设置页面逻辑
├── icons/                # 图标文件
├── README.md             # 项目说明
├── LICENSE               # 许可证
└── CONTRIBUTING.md       # 贡献指南
```

### 代码风格

- **缩进**: 使用2个空格
- **分号**: JavaScript语句末尾使用分号
- **引号**: 使用单引号
- **命名**: 使用camelCase命名变量和函数
- **注释**: 为复杂逻辑添加注释

### 示例

```javascript
// 好的代码风格
function handleUserInput(input) {
  const processedInput = input.trim();
  
  if (processedInput.length === 0) {
    return false;
  }
  
  return processInput(processedInput);
}

// 避免的代码风格
function handleUserInput(input){
const processedInput=input.trim()
if(processedInput.length==0){
return false
}
return processInput(processedInput)
}
```

## 提交规范

### 提交信息格式

```
<type>(<scope>): <subject>

<body>

<footer>
```

### 类型说明

- `feat`: 新功能
- `fix`: 修复Bug
- `docs`: 文档更新
- `style`: 代码格式调整
- `refactor`: 代码重构
- `test`: 测试相关
- `chore`: 构建过程或辅助工具的变动

### 示例

```
feat(api): 添加DeepSeek API支持

- 在设置页面添加DeepSeek选项
- 更新API端点配置
- 添加DeepSeek模型选择

Closes #123
```

## 功能开发指南

### 添加新的API提供商

1. **更新options.html**
   - 在API提供商选择区域添加新选项
   - 更新模型选择下拉菜单

2. **更新options.js**
   - 在`updateEndpointByProvider`函数中添加新端点
   - 更新默认配置

3. **更新background.js**
   - 确保API调用兼容新提供商
   - 添加必要的错误处理

### 添加新的UI功能

1. **HTML结构**
   - 在相应页面添加HTML元素
   - 使用语义化的标签

2. **CSS样式**
   - 遵循现有的设计风格
   - 确保响应式设计
   - 添加必要的动画效果

3. **JavaScript逻辑**
   - 添加事件监听器
   - 实现功能逻辑
   - 添加错误处理

## 测试指南

### 功能测试

1. **基本功能测试**
   - 插件安装和加载
   - 聊天窗口显示和隐藏
   - 内容提取功能
   - API配置和测试

2. **兼容性测试**
   - 不同Chrome版本
   - 不同操作系统
   - 不同屏幕尺寸

3. **错误处理测试**
   - 网络连接失败
   - API密钥无效
   - 页面内容为空

### 测试页面

使用项目中的`test.html`文件进行功能测试：

1. 打开`test.html`文件
2. 测试各种功能
3. 检查控制台输出
4. 验证UI响应

## 文档更新

### 更新README.md

- 添加新功能说明
- 更新安装步骤
- 添加故障排除信息
- 更新项目结构

### 更新INSTALL.md

- 添加新的配置选项
- 更新故障排除步骤
- 添加常见问题解答

## 提交Pull Request

1. **创建分支**
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **提交更改**
   ```bash
   git add .
   git commit -m "feat: 添加新功能描述"
   ```

3. **推送到远程**
   ```bash
   git push origin feature/your-feature-name
   ```

4. **创建Pull Request**
   - 在GitHub上创建Pull Request
   - 填写详细的描述
   - 添加相关的Issue链接

## 问题报告

### Bug报告

请包含以下信息：

- **环境信息**: Chrome版本、操作系统
- **重现步骤**: 详细的操作步骤
- **预期行为**: 期望的结果
- **实际行为**: 实际发生的结果
- **错误信息**: 控制台错误信息
- **截图**: 如果适用

### 功能请求

请包含以下信息：

- **功能描述**: 详细的功能说明
- **使用场景**: 具体的使用场景
- **实现建议**: 如果有的话
- **优先级**: 高/中/低

## 联系方式

- 项目主页: [GitHub Repository]
- 问题反馈: [GitHub Issues]
- 讨论交流: [GitHub Discussions]

感谢你的贡献！
