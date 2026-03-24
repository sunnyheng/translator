# 设计文档

## 概述

文档翻译系统是一个基于Web的应用程序，利用AWS Bedrock的AI模型（Nova、Claude、Haiku）提供文档翻译服务。系统采用现代Web技术栈，包括React前端、Node.js后端，以及AWS SDK集成，为用户提供直观的文档上传、语言选择、模型选择和翻译结果展示功能。

## 架构

### 系统架构图

```mermaid
graph TB
    subgraph "前端层"
        UI[React Web界面]
        FileUpload[文件上传组件]
        LanguageSelector[语言选择器]
        ModelSelector[模型选择器]
        ResultDisplay[结果展示组件]
    end
    
    subgraph "后端层"
        API[Express.js API服务器]
        FileProcessor[文件处理服务]
        TranslationService[翻译服务]
        ConfigService[配置服务]
    end
    
    subgraph "AWS服务层"
        Bedrock[AWS Bedrock]
        Nova[Nova模型]
        Claude[Claude模型]
        Haiku[Haiku模型]
    end
    
    subgraph "存储层"
        TempStorage[临时文件存储]
        Config[配置文件]
    end
    
    UI --> API
    FileUpload --> FileProcessor
    LanguageSelector --> TranslationService
    ModelSelector --> TranslationService
    API --> TranslationService
    TranslationService --> Bedrock
    Bedrock --> Nova
    Bedrock --> Claude
    Bedrock --> Haiku
    FileProcessor --> TempStorage
    ConfigService --> Config
```

### 技术栈

**前端:**
- React 18+ (用户界面框架)
- TypeScript (类型安全)
- Tailwind CSS (样式框架)
- Axios (HTTP客户端)
- React Hook Form (表单管理)

**后端:**
- Node.js 18+ (运行时环境)
- Express.js (Web框架)
- TypeScript (类型安全)
- AWS SDK v3 (AWS服务集成)
- Multer (文件上传处理)
- pdf-parse (PDF解析)
- mammoth (DOCX解析)

**AWS服务:**
- AWS Bedrock (AI模型服务)
- AWS IAM (身份和访问管理)

## 组件和接口

### 前端组件

#### 1. 主应用组件 (App.tsx)
```typescript
interface AppState {
  uploadedFile: File | null;
  sourceLanguage: string;
  targetLanguage: string;
  selectedModel: string;
  translationResult: string;
  isTranslating: boolean;
  error: string | null;
}
```

#### 2. 文件上传组件 (FileUpload.tsx)
```typescript
interface FileUploadProps {
  onFileSelect: (file: File) => void;
  acceptedFormats: string[];
  maxFileSize: number;
}
```

#### 3. 语言选择器 (LanguageSelector.tsx)
```typescript
interface Language {
  code: string;
  name: string;
  nativeName: string;
}

interface LanguageSelectorProps {
  languages: Language[];
  sourceLanguage: string;
  targetLanguage: string;
  onSourceChange: (language: string) => void;
  onTargetChange: (language: string) => void;
}
```

#### 4. 模型选择器 (ModelSelector.tsx)
```typescript
interface Model {
  id: string;
  name: string;
  description: string;
  capabilities: string[];
  estimatedTime: string;
}

interface ModelSelectorProps {
  models: Model[];
  selectedModel: string;
  onModelChange: (modelId: string) => void;
}
```

### 后端API接口

#### 1. 文件上传API
```typescript
POST /api/upload
Content-Type: multipart/form-data

Response: {
  success: boolean;
  fileId: string;
  fileName: string;
  fileSize: number;
  extractedText: string;
}
```

#### 2. 翻译API
```typescript
POST /api/translate
Content-Type: application/json

Request: {
  fileId: string;
  sourceLanguage: string;
  targetLanguage: string;
  modelId: string;
  text: string;
}

Response: {
  success: boolean;
  translatedText: string;
  modelUsed: string;
  processingTime: number;
}
```

#### 3. 配置API
```typescript
GET /api/config
Response: {
  supportedLanguages: Language[];
  availableModels: Model[];
  maxFileSize: number;
  supportedFormats: string[];
}
```

### AWS Bedrock集成

#### 模型配置
```typescript
interface BedrockModelConfig {
  modelId: string;
  region: string;
  maxTokens: number;
  temperature: number;
  topP: number;
}

const MODEL_CONFIGS = {
  'nova-lite': {
    modelId: 'us.amazon.nova-lite-v1:0',
    maxTokens: 4000,
    temperature: 0.3,
    topP: 0.9
  },
  'claude-3-haiku': {
    modelId: 'anthropic.claude-3-haiku-20240307-v1:0',
    maxTokens: 4000,
    temperature: 0.3,
    topP: 0.9
  },
  'claude-3-sonnet': {
    modelId: 'anthropic.claude-3-sonnet-20240229-v1:0',
    maxTokens: 4000,
    temperature: 0.3,
    topP: 0.9
  }
};
```

## 数据模型

### 文件模型
```typescript
interface UploadedFile {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  uploadedAt: Date;
  extractedText: string;
  status: 'uploaded' | 'processing' | 'ready' | 'error';
}
```

### 翻译请求模型
```typescript
interface TranslationRequest {
  id: string;
  fileId: string;
  sourceLanguage: string;
  targetLanguage: string;
  modelId: string;
  text: string;
  createdAt: Date;
  status: 'pending' | 'processing' | 'completed' | 'failed';
}
```

### 翻译结果模型
```typescript
interface TranslationResult {
  id: string;
  requestId: string;
  translatedText: string;
  modelUsed: string;
  processingTime: number;
  completedAt: Date;
  confidence?: number;
}
```

### 语言模型
```typescript
interface Language {
  code: string; // ISO 639-1 代码
  name: string; // 英文名称
  nativeName: string; // 本地名称
  rtl: boolean; // 是否从右到左书写
}
```

## 正确性属性

*属性是应该在系统的所有有效执行中保持为真的特征或行为——本质上是关于系统应该做什么的正式陈述。属性作为人类可读规范和机器可验证正确性保证之间的桥梁。*

基于需求分析，以下是系统必须满足的正确性属性：

### 属性反思

在生成最终属性之前，我识别了以下可能的冗余：
- 属性1.1和1.4可以合并为一个综合的文件上传属性
- 属性4.2和4.3可以合并为翻译过程状态管理属性
- 多个错误处理属性（5.1-5.5）可以合并为通用错误处理属性

### 文件处理属性

**属性 1: 文件上传验证**
*对于任何*文件，当用户尝试上传时，系统应该根据文件格式和大小正确接受或拒绝，并提供适当的反馈
**验证需求: 1.1, 1.2, 1.3, 1.4**

**属性 2: 支持的文件格式处理**
*对于任何*支持的文档格式（PDF、DOCX、TXT、RTF），系统应该能够成功解析并提取文本内容
**验证需求: 1.5**

### 语言选择属性

**属性 3: 语言选择互斥性**
*对于任何*语言选择，当用户选择源语言时，目标语言选项应该排除该源语言，防止相同语言的选择
**验证需求: 2.2, 2.3**

**属性 4: 语言支持完整性**
*对于任何*系统配置，支持的语言列表应该包含至少20种主要世界语言
**验证需求: 2.4**

**属性 5: 语言选择持久性**
*对于任何*语言选择操作，一旦设置的语言选择应该保持不变，直到用户明确更改
**验证需求: 2.5**

### 模型选择属性

**属性 6: 模型信息显示**
*对于任何*模型选择，系统应该显示该模型的特定信息，包括功能和处理时间估计
**验证需求: 3.2**

**属性 7: 模型界面更新**
*对于任何*模型选择更改，用户界面应该立即更新以反映新的选择状态
**验证需求: 3.4**

**属性 8: 模型可用性验证**
*对于任何*模型和AWS区域组合，系统应该在允许翻译之前验证模型在该区域的可用性
**验证需求: 3.5**

### 翻译处理属性

**属性 9: 翻译请求处理**
*对于任何*有效的翻译输入（文档、源语言、目标语言、模型），系统应该成功将请求发送到AWS Bedrock并处理响应
**验证需求: 4.1**

**属性 10: 翻译状态管理**
*对于任何*翻译过程，系统应该正确管理UI状态：处理期间显示进度指示器并禁用控件，完成后显示结果并恢复控件
**验证需求: 4.2, 4.3**

**属性 11: 翻译结果操作**
*对于任何*完成的翻译，系统应该提供下载和复制到剪贴板的功能选项
**验证需求: 4.5**

### 错误处理属性

**属性 12: 综合错误处理**
*对于任何*系统错误（API不可用、身份验证失败、文档解析失败、速率限制、网络问题），系统应该检测错误类型并显示适当的错误消息和恢复建议
**验证需求: 4.4, 5.1, 5.2, 5.3, 5.4, 5.5**

### 配置和安全属性

**属性 13: AWS配置验证**
*对于任何*AWS配置状态，系统应该在允许翻译操作之前验证必需的凭证和区域配置
**验证需求: 6.1, 6.2**

**属性 14: 凭证安全存储**
*对于任何*AWS凭证，系统应该使用安全方法（环境变量或加密配置文件）存储，而不是明文存储
**验证需求: 6.3**

**属性 15: 区域支持验证**
*对于任何*AWS区域配置，系统应该验证该区域是否支持Bedrock服务，并在不支持时提供替代建议
**验证需求: 6.4**

**属性 16: 启动连接测试**
*对于任何*应用程序启动，系统应该测试AWS连接并报告任何配置问题
**验证需求: 6.5**

### 用户界面属性

**属性 17: 响应式布局适应**
*对于任何*屏幕尺寸，系统应该调整布局以适应不同设备，保持功能可用性
**验证需求: 7.2**

**属性 18: 交互反馈**
*对于任何*用户与表单元素的交互，系统应该提供即时的视觉反馈
**验证需求: 7.3**

**属性 19: 结果格式化**
*对于任何*翻译结果显示，内容应该保持可读性和正确的格式
**验证需求: 7.5**

## 错误处理

### 错误分类和处理策略

#### 1. 用户输入错误
- **文件格式错误**: 显示支持格式列表，建议转换工具
- **文件大小超限**: 显示当前限制，建议文件压缩或分割
- **语言选择错误**: 自动纠正或提示用户重新选择
- **空文档**: 提示用户检查文档内容

#### 2. AWS服务错误
- **身份验证失败**: 显示配置指南，检查凭证有效性
- **API限流**: 显示等待时间，提供重试机制
- **模型不可用**: 建议替代模型或区域
- **网络超时**: 自动重试机制，显示网络状态

#### 3. 系统错误
- **文档解析失败**: 提供文档修复建议
- **内存不足**: 建议减小文件大小
- **服务器错误**: 记录错误日志，显示通用错误消息

### 错误恢复机制

```typescript
interface ErrorRecovery {
  retryable: boolean;
  maxRetries: number;
  backoffStrategy: 'linear' | 'exponential';
  userAction?: string;
  alternativeOptions?: string[];
}

const ERROR_RECOVERY_STRATEGIES = {
  'NETWORK_ERROR': {
    retryable: true,
    maxRetries: 3,
    backoffStrategy: 'exponential',
    userAction: '检查网络连接'
  },
  'RATE_LIMIT': {
    retryable: true,
    maxRetries: 1,
    backoffStrategy: 'linear',
    userAction: '请稍后重试'
  },
  'INVALID_CREDENTIALS': {
    retryable: false,
    maxRetries: 0,
    backoffStrategy: 'linear',
    userAction: '请检查AWS凭证配置'
  }
};
```

## 测试策略

### 双重测试方法

系统将采用单元测试和基于属性的测试相结合的综合测试策略：

#### 单元测试
- **具体示例验证**: 测试特定的输入输出场景
- **边界条件**: 测试文件大小限制、语言数量等边界值
- **集成点**: 测试组件间的接口和数据流
- **错误条件**: 测试各种错误情况的处理

#### 基于属性的测试
- **使用库**: 选择fast-check作为JavaScript/TypeScript的属性测试库
- **测试配置**: 每个属性测试运行最少100次迭代
- **属性标记**: 每个属性测试必须使用注释明确引用设计文档中的正确性属性
- **标记格式**: `**Feature: document-translator, Property {number}: {property_text}**`

#### 测试覆盖范围
- **文件处理**: 测试各种文件格式、大小和内容
- **语言处理**: 测试所有支持的语言组合
- **模型集成**: 测试所有AWS Bedrock模型的调用
- **错误场景**: 测试所有错误类型和恢复机制
- **UI交互**: 测试所有用户界面交互和状态变化

### 测试环境配置

#### 开发环境
- **Mock AWS服务**: 使用AWS SDK的mock功能进行本地测试
- **测试数据**: 准备各种格式和语言的测试文档
- **错误模拟**: 模拟各种AWS服务错误情况

#### 集成测试环境
- **真实AWS服务**: 使用测试AWS账户进行集成测试
- **性能测试**: 测试大文件和高并发场景
- **安全测试**: 验证凭证处理和数据安全

## 性能考虑

### 响应时间目标
- **文件上传**: < 5秒（10MB文件）
- **文档解析**: < 10秒（复杂PDF）
- **翻译请求**: < 30秒（标准文档）
- **UI响应**: < 200ms（用户交互）

### 优化策略
- **文件处理**: 流式处理大文件，避免内存溢出
- **缓存机制**: 缓存语言配置和模型信息
- **并发控制**: 限制同时处理的翻译请求数量
- **资源管理**: 及时清理临时文件和内存

### 可扩展性设计
- **水平扩展**: 支持多实例部署
- **负载均衡**: 分发翻译请求到多个实例
- **队列机制**: 使用消息队列处理高峰期请求
- **监控告警**: 实时监控系统性能和资源使用

## 安全考虑

### 数据保护
- **传输加密**: 所有API通信使用HTTPS
- **存储加密**: 临时文件和配置数据加密存储
- **数据清理**: 定期清理临时文件和敏感数据
- **访问控制**: 限制文件访问权限

### AWS安全
- **IAM角色**: 使用最小权限原则配置IAM
- **凭证管理**: 安全存储和轮换AWS凭证
- **网络安全**: 配置VPC和安全组规则
- **审计日志**: 记录所有AWS API调用

### 应用安全
- **输入验证**: 严格验证所有用户输入
- **文件扫描**: 检查上传文件的安全性
- **错误处理**: 避免泄露敏感信息
- **会话管理**: 安全的用户会话处理