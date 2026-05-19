<div align="center">

  <!-- Project Logo -->
  <img src="https://via.placeholder.com/150?text=Ron+AI" alt="Project Logo" width="120" height="120">

  <!-- Project Title -->
  # 🤖 Ron AI Agent Frontend

  <!-- Subtitle -->
  **现代化的 AI 智能对话前端应用**

  <!-- Badges -->
  [![Vue Version](https://img.shields.io/badge/Vue-3.5-4FC08D?style=flat-square&logo=vue.js&logoColor=white)](https://vuejs.org/)
  [![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
  [![Vite](https://img.shields.io/badge/Vite-7.1-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
  [![Node Version](https://img.shields.io/badge/Node-%5E20.19.0%20%7C%7C%20%3E%3D22.12.0-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
  [![License](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)

  <!-- Short Description -->
  <p>
    <strong>基于 Vue 3 + TypeScript + Vite 构建的现代化 AI 对话界面</strong><br>
    支持流式响应、语音交互、3D 背景等先进功能
  </p>

  <!-- Navigation Links -->
  [功能特性](#-功能特性) • [快速开始](#-快速开始) • [技术栈](#-技术栈) • [项目结构](#-项目结构) • [使用指南](#-使用指南) • [贡献指南](#-贡献指南)

</div>

---

## 📋 目录

- [项目简介](#-项目简介)
- [功能特性](#-功能特性)
- [技术栈](#-技术栈)
- [快速开始](#-快速开始)
- [开发指南](#-开发指南)
- [项目结构](#-项目结构)
- [架构设计](#-架构设计)
- [API 集成](#-api-集成)
- [浏览器兼容性](#-浏览器兼容性)
- [贡献指南](#-贡献指南)
- [许可证](#-许可证)

---

## 🎯 项目简介

**Ron AI Agent Frontend** 是一个功能丰富的 AI 智能对话前端应用，采用现代化的技术栈构建。该项目支持多种 AI 模型（BookApp、RonManus），提供实时流式对话、语音交互、3D 粒子背景等高级功能，旨在为用户提供流畅、智能的对话体验。

### 核心亮点

- 🚀 **流式响应**: 基于 Server-Sent Events 的实时流式对话
- 🎤 **语音交互**: Web Speech API 支持语音命令和语音合成
- 🎨 **3D 背景**: Three.js 实现的交互式 3D 粒子系统
- 📱 **响应式设计**: 移动优先，完美适配各种设备
- 💾 **会话管理**: 支持对话导出/导入，本地持久化存储

---

## ✨ 功能特性

### 💬 智能对话系统

- ✅ **实时流式响应** - 基于 SSE 的流式传输，逐字显示 AI 回复
- ✅ **多模型支持** - 集成 BookApp 和 RonManus 两大 AI 引擎
- ✅ **对话管理** - 完整的会话历史、上下文保持功能
- ✅ **工具调用追踪** - 实时显示 AI 工具使用过程
- ✅ **本地持久化** - 自动保存对话记录到本地存储

### 🎤 语音集成

- ✅ **语音输入** - Web Speech API 语音转文字
- ✅ **语音输出** - 可自定义的 AI 语音合成
- ✅ **语音命令** - 支持快捷语音指令控制
- ✅ **语音设置** - 可调节语速、音调、音量

### 🎨 视觉效果

- ✅ **3D 粒子背景** - Three.js 实现的交互式 3D 场景
- ✅ **GSAP 动画** - 流畅的过渡动画效果
- ✅ **现代 UI 设计** - 基于 Tailwind CSS 的简洁界面
- ✅ **暗黑模式** - 支持主题切换（规划中）

### 📱 用户体验

- ✅ **移动端优化** - 完美适配手机、平板、桌面
- ✅ **键盘快捷键** - 高效的键盘操作支持
- ✅ **会话导出** - 支持导出对话记录
- ✅ **错误处理** - 友好的错误提示和自动重试

---

## 🛠 技术栈

### 核心框架

| 技术 | 版本 | 说明 |
|------|------|------|
| [Vue](https://vuejs.org/) | 3.5+ | 渐进式 JavaScript 框架 |
| [TypeScript](https://www.typescriptlang.org/) | 5.9+ | JavaScript 的超集 |
| [Vite](https://vitejs.dev/) | 7.1+ | 下一代前端构建工具 |
| [Pinia](https://pinia.vuejs.org/) | 3.0+ | Vue 3 官方状态管理库 |
| [Vue Router](https://router.vuejs.org/) | 4.6+ | Vue.js 官方路由 |

### UI & 样式

| 技术 | 版本 | 说明 |
|------|------|------|
| [Tailwind CSS](https://tailwindcss.com/) | 3.4+ | 原子化 CSS 框架 |
| [GSAP](https://gsap.com/) | 3.13+ | 高性能动画库 |
| [Three.js](https://threejs.org/) | 0.181+ | 3D 图形库 |

### 网络请求

| 技术 | 版本 | 说明 |
|------|------|------|
| [Axios](https://axios-http.com/) | 1.13+ | HTTP 客户端 |
| EventSource API | Native | Server-Sent Events 支持 |

### 开发工具

| 技术 | 版本 | 说明 |
|------|------|------|
| [ESLint](https://eslint.org/) | 9.37+ | 代码质量检查 |
| [Prettier](https://prettier.io/) | 3.6+ | 代码格式化 |
| [Vitest](https://vitest.dev/) | 3.2+ | 单元测试框架 |
| [Playwright](https://playwright.dev/) | 1.57+ | 端到端测试框架 |

---

## 🚀 快速开始

### 环境要求

- **Node.js**: `^20.19.0` 或 `>=22.12.0`
- **包管理器**: npm / yarn / pnpm

### 安装依赖

```bash
# 克隆项目
git clone https://github.com/ReganQing/ron-ai-agent-frontend.git
cd ron-ai-agent-frontend

# 安装依赖
npm install
```

### 启动开发服务器

```bash
# 启动开发服务器（带热重载）
npm run dev
```

访问 [http://localhost:5173](http://localhost:5173) 查看应用

### 构建生产版本

```bash
# 类型检查 + 构建
npm run build

# 仅构建（跳过类型检查）
npm run build-only
```

### 预览生产构建

```bash
npm run preview
```

---

## 👨‍💻 开发指南

### 代码规范

```bash
# 运行 ESLint 检查并自动修复
npm run lint

# 使用 Prettier 格式化代码
npm run format

# TypeScript 类型检查
npm run type-check
```

### 测试

```bash
# 运行单元测试
npm run test

# 运行测试 UI
npm run test:ui

# 生成测试覆盖率报告
npm run test:coverage

# 运行端到端测试
npx playwright test
```

### IDE 配置

**推荐使用 [VS Code](https://code.visualstudio.com/)** + 以下扩展：

- [Vue - Official (Volar)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) - Vue 3 官方扩展
- [TypeScript Vue Plugin (Volar)](https://marketplace.visualstudio.com/items?itemName=Vue.vscode-typescript-vue-plugin) - TypeScript 支持
- [ESLint](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint) - 代码检查
- [Prettier](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode) - 代码格式化

### 浏览器 DevTools

**Chrome/Edge/Brave:**
- [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd)
- [启用自定义对象格式化](http://bit.ly/object-formatters)

**Firefox:**
- [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/)
- [启用自定义对象格式化](https://fxdx.dev/firefox-devtools-custom-object-formatters/)

---

## 📁 项目结构

```
ron-ai-agent-frontend/
├── src/
│   ├── assets/              # 静态资源
│   ├── components/          # Vue 组件
│   │   ├── chat/           # 聊天相关组件
│   │   │   ├── ChatMessages.vue       # 消息列表
│   │   │   ├── MessageInput.vue       # 消息输入框
│   │   │   ├── MessageBubble.vue      # 消息气泡
│   │   │   ├── SessionManager.vue     # 会话管理
│   │   │   ├── VoiceControls.vue      # 语音控制
│   │   │   ├── VoiceSettings.vue      # 语音设置
│   │   │   └── TypewriterMessage.vue  # 打字机效果
│   │   ├── ui/             # 通用 UI 组件
│   │   │   ├── AppHeader.vue          # 顶部导航
│   │   │   ├── AppSidebar.vue         # 侧边栏
│   │   │   ├── BaseButton.vue         # 按钮组件
│   │   │   ├── BaseCard.vue           # 卡片组件
│   │   │   ├── BaseInput.vue          # 输入框组件
│   │   │   ├── BaseModal.vue          # 模态框组件
│   │   │   ├── BaseIcon.vue           # 图标组件
│   │   │   ├── BaseTooltip.vue        # 提示组件
│   │   │   ├── AnimatedBackground.vue # 动画背景
│   │   │   ├── KeyboardShortcuts.vue  # 键盘快捷键
│   │   │   ├── LoadingOverlay.vue     # 加载遮罩
│   │   │   ├── ModalContainer.vue     # 模态框容器
│   │   │   └── NotificationContainer.vue # 通知容器
│   │   └── 3d/             # Three.js 3D 组件
│   │       └── ThreeBackground.vue    # 3D 粒子背景
│   ├── composables/        # 组合式 API (useChat 等)
│   ├── services/           # 服务层
│   │   ├── chat-client.ts            # 统一聊天客户端
│   │   ├── sse-manager.ts            # SSE 管理器
│   │   └── http-client.ts            # HTTP 客户端
│   ├── stores/             # Pinia 状态管理
│   │   ├── chat-store.ts             # 聊天状态
│   │   ├── ui-store.ts               # UI 状态
│   │   ├── settings-store.ts         # 设置状态
│   │   ├── conversation-store.ts     # 对话状态
│   │   ├── message-store.ts          # 消息状态
│   │   ├── streaming-store.ts        # 流式响应状态
│   │   └── persistence-store.ts      # 持久化状态
│   ├── types/              # TypeScript 类型定义
│   ├── utils/              # 工具函数和常量
│   ├── router/             # 路由配置
│   ├── views/              # 页面视图
│   │   ├── HomeView.vue              # 首页
│   │   ├── ChatView.vue              # 聊天页
│   │   ├── SettingsView.vue          # 设置页
│   │   ├── AboutView.vue             # 关于页
│   │   └── NotFoundView.vue          # 404 页面
│   ├── App.vue             # 根组件
│   └── main.ts             # 入口文件
├── public/                 # 公共静态资源
├── md/                     # 项目文档
├── CLAUDE.md              # Claude Code 指导文档
├── DESIGN_SYSTEM.md       # 设计系统文档
├── index.html             # HTML 模板
├── package.json           # 项目配置
├── tsconfig.json          # TypeScript 配置
├── vite.config.ts         # Vite 配置
└── README.md              # 项目说明
```

---

## 🏗 架构设计

### 统一聊天架构 (2026-01-10 重构)

项目采用类似 OpenAI SDK 的分层架构：

```
┌─────────────────────────────────────────────┐
│          Presentation Layer                 │
│  (Vue Components - ChatView, MessageInput)  │
└──────────────────┬──────────────────────────┘
                   │
┌──────────────────▼──────────────────────────┐
│          Application Layer                  │
│  (ChatStore + useChat Composable)           │
└──────────────────┬──────────────────────────┘
                   │
┌──────────────────▼──────────────────────────┐
│            Domain Layer                     │
│  ┌──────────────┐      ┌─────────────────┐ │
│  │ ChatClient   │      │  SSEManager     │ │
│  │ (统一入口)   │──────│ (SSE专用管理)   │ │
│  └──────────────┘      └─────────────────┘ │
└─────────────────────────────────────────────┘
                   │
┌──────────────────▼──────────────────────────┐
│         Infrastructure Layer                │
│  ┌──────────────┐      ┌─────────────────┐ │
│  │ HttpClient   │      │ EventSourceImpl │ │
│  │ (Axios封装)  │      │ (原生SSE封装)   │ │
│  └──────────────┘      └─────────────────┘ │
└─────────────────────────────────────────────┘
```

### 核心组件

**ChatClient** - 统一聊天接口
- 支持 Stream（流式）和 Sync（同步）两种模式
- 自动重试机制
- 请求去重（可选）
- 多模型抽象

**SSEManager** - SSE 专用管理器
- 自动重连（指数退避）
- 连接超时处理
- 标准化 Chunk 解析

**HttpClient** - HTTP 客户端
- 基于 Axios 的封装
- 自动重试（最多 3 次）
- 超时处理（默认 30s）

### 使用示例

```typescript
import { getDefaultChatClient } from '@/services'

const client = getDefaultChatClient()

// 流式对话
for await (const chunk of client.stream({
  message: '你好！',
  model: 'bookApp',
  conversationId: 'conv-123'
})) {
  console.log(chunk.delta)
}

// 同步对话
const response = await client.chat({
  message: '你好！',
  model: 'ronManus'
})
```

---

## 🔌 API 集成

### 支持的 AI 模型

| 模型 | 端点 | 流式支持 | 对话管理 |
|------|------|---------|---------|
| **BookApp** | `/api/ai/book/chat/stream/emitter` | ✅ | ✅ |
| **RonManus** | `/api/ai/RonManus/chat/` | ✅ | ⚠️ 前端模拟 |

### API 配置

API 端点配置位于 `src/utils/constants.ts`：

```typescript
export const API_ENDPOINTS = {
  BOOK_APP: {
    STREAM_CHAT_EMITTER: '/api/ai/book/chat/stream/emitter',
    STREAM_CHAT: '/api/ai/book/chat/stream',
    SYNC_CHAT: '/api/ai/book/chat/sync',
  },
  RON_MANUS: {
    CHAT: '/api/ai/RonManus/chat/',
  },
}
```

### 消息流

```
用户输入 → ChatClient → API 验证 → SSE 流 → 实时更新 → 本地存储
```

---

## 🌐 浏览器兼容性

| 浏览器 | 版本要求 | 支持情况 |
|--------|---------|---------|
| Chrome | 最新版 | ✅ 完全支持 |
| Edge | 最新版 | ✅ 完全支持 |
| Firefox | 最新版 | ✅ 完全支持 |
| Safari | 最新版 | ⚠️ 部分支持 |
| Mobile browsers | iOS Safari 16+, Chrome Android | ✅ 支持 |

### 核心功能依赖

- **ES2022+ 特性** - Async generators, optional chaining
- **Web Speech API** - 语音输入/输出
- **Three.js (WebGL)** - 3D 渲染
- **EventSource** - Server-Sent Events

---

## 🤝 贡献指南

欢迎贡献代码、报告 Bug 或提出新功能建议！

### 如何贡献

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'feat: 添加某个功能'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

### 提交规范

遵循 [Conventional Commits](https://www.conventionalcommits.org/) 规范：

- `feat:` - 新功能
- `fix:` - Bug 修复
- `docs:` - 文档更新
- `style:` - 代码格式（不影响功能）
- `refactor:` - 重构
- `perf:` - 性能优化
- `test:` - 测试相关
- `chore:` - 构建/工具链相关

### 开发规范

- 所有界面文本使用**简体中文**
- 遵循设计系统的间距规范（基于 4px 倍数）
- 使用 TypeScript 进行类型检查
- 遵循 ESLint 和 Prettier 代码规范

---

## 📝 许可证

本项目采用 MIT 许可证 - 详见 [LICENSE](LICENSE) 文件

---

## 📮 联系方式

- **项目主页**: [https://github.com/ReganQing/ron-ai-agent-frontend](https://github.com/ReganQing/ron-ai-agent-frontend)

---

## 🙏 致谢

- [Vue.js](https://vuejs.org/) - 渐进式 JavaScript 框架
- [Vite](https://vitejs.dev/) - 下一代前端构建工具
- [Tailwind CSS](https://tailwindcss.com/) - 原子化 CSS 框架
- [Three.js](https://threejs.org/) - 3D 图形库
- [GSAP](https://gsap.com/) - 高性能动画库
- [OpenAI](https://openai.com/) - 架构设计灵感来源

---

<div align="center">

**⭐ 如果这个项目对你有帮助，请给个 Star！**

Made with ❤️ by Ron567

</div>
