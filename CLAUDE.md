# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

### Essential Commands
- `npm install` - Install dependencies
- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production (includes type checking)
- `npm run type-check` - Run TypeScript type checking
- `npm run lint` - Run ESLint with auto-fix
- `npm run format` - Format code with Prettier
- `npm run preview` - Preview production build

### Node Version Requirements
- Requires Node.js ^20.19.0 or >=22.12.0

## Architecture Overview

This is a Vue 3 + TypeScript + Vite application for an AI chat agent interface with two supported models:

### Core Architecture

**Frontend Framework**: Vue 3 with Composition API, TypeScript, and Pinia for state management
**Styling**: Tailwind CSS with custom component library
**Animations**: GSAP for complex animations, Three.js for 3D backgrounds
**Build Tool**: Vite with Vue plugin and devtools integration

### Key Architectural Patterns

**Store Pattern**: Centralized state management using Pinia with three main stores:
- `chat-store.ts` - Manages conversations, messages, streaming, and API interactions
- `ui-store.ts` - Handles UI state, responsive design, modals, and global UI interactions
- `settings-store.ts` - Manages user preferences, themes, and feature toggles

**Service Layer**: New unified chat architecture (OpenAI-inspired):
- `ChatClient` - Unified chat client supporting multiple AI models with stream and sync modes
- `SSEManager` - Dedicated Server-Sent Events manager for streaming responses
- `HttpClient` - Simplified HTTP client with retry logic and error handling
- `ConversationManager` - Frontend conversation ID management (simulates conversationId for RonManus)
- `ClientIdGenerator` - Client ID generation and persistence for rate limiting

**Legacy Services** (being deprecated):
- `BaseApiService` - Legacy common HTTP functionality
- `RonManusApiService` - Legacy RonManus service
- `BookAppApiService` - Legacy BookApp service

**Component Architecture**: Organized by feature and type:
- `components/ui/` - Reusable UI components with consistent design system
- `components/chat/` - Chat-specific components including voice controls and session management
- `components/3d/` - Three.js 3D background components
- `views/` - Page-level components for routing

### Key Features

**Chat System**: Real-time chat with Server-Sent Events streaming, tool call tracking, conversation management, and local storage persistence

**Voice Integration**: Web Speech API for voice commands and synthesis, with customizable settings

**3D Backgrounds**: Interactive Three.js particle systems with configurable intensity and shapes

**Responsive Design**: Mobile-first approach with breakpoint-aware components and touch interactions

**Session Management**: Conversation export/import, local storage optimization, and conversation history

### API Integration

**Supported Models**:
- `bookApp` - BookApp AI agent with conversation context support
- `ronManus` - RonManus AI agent (conversationId simulated on frontend)

**Endpoints**:
- BookApp Stream: `/api/ai/book/chat/stream/emitter`
- BookApp Sync: `/api/ai/book/chat/sync`
- RonManus Chat: `/api/ai/RonManus/chat/`

**New ChatClient Usage**:
```typescript
import { getDefaultChatClient } from '@/services'

const client = getDefaultChatClient()

// Streaming chat
const stream = client.stream({
  message: 'Hello!',
  model: 'bookApp',
  conversationId: 'conv-123',
})

for await (const chunk of stream) {
  console.log(chunk.delta)
}

// Sync chat
const response = await client.chat({
  message: 'Hello!',
  model: 'ronManus',
})
```

**Message Flow**: User message → ChatClient → API validation → SSE stream → Real-time updates → Local storage persistence

### State Management Strategy

**Store Initialization**: Delayed initialization pattern in main.ts to ensure proper setup order

**Persistence**: Automatic localStorage sync with quota management and data optimization

**Reactive Updates**: Vue reactivity throughout with computed properties for derived state

### Development Patterns

**Type Safety**: Comprehensive TypeScript usage with strict type checking and custom type definitions

**Error Handling**: Centralized error handling in stores with user-friendly error messages

**Performance**: Lazy loading routes, code splitting, and optimized rendering with v-memo

**Accessibility**: ARIA labels, keyboard navigation, screen reader support, and focus management

**⚠️ CRITICAL REQUIREMENTS**:

1. **界面语言要求**：
   - 所有用户界面文本必须使用**简体中文**
   - 包括按钮、标签、提示信息、错误消息、占位符等
   - 代码注释和变量名可以使用英文
   - API接口名称和技术术语保持英文

2. **组件间距规范**：
   - 严格遵循设计系统的间距规范（基于4px倍数）
   - 组件之间使用合适的间距（通常16px-24px）
   - 卡片内部使用统一的padding（16px-24px）
   - 留出充足的"留白"空间，避免拥挤
   - 参考DESIGN_SYSTEM.md中的间距规范

3. **设计一致性**：
   - 遵循简洁现代化的设计原则
   - 使用统一的颜色系统（gray + primary）
   - 保持视觉层次清晰
   - 确保整体风格协调一致

### File Structure Highlights

- `src/types/` - Centralized TypeScript definitions for API, common types, and Three.js
- `src/utils/` - Utility functions, constants, helpers, and Three.js utilities
- `src/composables/` - Reusable composition functions for animations and responsive design
- `src/services/` - API service layer with base class and specialized implementations
- `src/stores/` - Pinia stores with composition API pattern

### Environment Configuration

**No Build-time Env Variables**: The application doesn't rely on build-time environment variables, making it portable across environments

**API Endpoints**: Defined in `utils/constants.ts` with configurable base URLs

### Browser Compatibility

**Modern Browser Features**: Uses ES2022+ features, Web Speech API, Three.js (WebGL), and EventSource

**Progressive Enhancement**: Graceful degradation for unsupported features with fallback behaviors

---

## New Chat Architecture (2026-01-10 Refactor)

### Overview
The chat system has been refactored following OpenAI SDK architecture patterns to provide a unified, type-safe, and maintainable interface for multiple AI models.

### Architecture Layers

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

### Key Components

#### 1. ChatClient (`src/services/chat-client.ts`)
**Purpose**: Unified chat interface supporting multiple AI models

**Key Features**:
- Stream mode: Returns `AsyncIterable<ChatChunk>` for real-time responses
- Sync mode: Returns complete `ChatResponse`
- Request deduplication (optional, 30s window)
- Automatic retry with exponential backoff
- Model abstraction (bookApp, ronManus)

**Usage**:
```typescript
const client = getDefaultChatClient()

// Streaming
for await (const chunk of client.stream(params)) {
  updateUI(chunk.delta)
}

// Sync
const response = await client.chat(params)
```

#### 2. SSEManager (`src/services/sse-manager.ts`)
**Purpose**: Dedicated Server-Sent Events management

**Key Features**:
- Automatic reconnection with exponential backoff
- Connection timeout handling
- Standardized chunk parsing
- Global connection management

#### 3. HttpClient (`src/services/http-client.ts`)
**Purpose**: Simplified HTTP client with retry logic

**Key Features**:
- Axios-based with interceptors
- Automatic retry (up to 3 attempts)
- Timeout handling (default 30s)
- Type-safe responses

#### 4. ConversationManager (`src/utils/conversation-manager.ts`)
**Purpose**: Frontend conversation ID management

**Key Features**:
- Auto-generates conversationId for RonManus (backend doesn't support it)
- Persistent storage in localStorage
- Per-model conversation tracking

#### 5. ClientIdGenerator (`src/utils/client-id-generator.ts`)
**Purpose**: Client ID generation and persistence

**Key Features**:
- Generates unique client ID: `client_<timestamp>_<random>`
- Persists to localStorage
- Used for X-Client-ID header (rate limiting)

### Type System

All types are defined in `src/types/chat.ts` following OpenAI conventions:

```typescript
interface ChatParams {
  message: string
  conversationId?: string
  model: 'bookApp' | 'ronManus'
  stream?: boolean
  clientId?: string
}

interface ChatChunk {
  id: string
  delta: string
  content: string
  model: string
  done: boolean
  finishReason: 'stop' | 'length' | 'error' | null
}

class ChatError extends Error {
  constructor(message: string, code: ChatErrorCode, statusCode?: number)
}
```

### Composable Usage

For Vue components, use the `useChat` composable:

```typescript
import { useChat } from '@/composables/useChat'

const {
  isLoading,
  isStreaming,
  error,
  currentMessage,
  sendMessage,
  streamMessage,
  cancelStreaming
} = useChat()

// Stream message
await streamMessage('Hello!', 'bookApp')

// Cancel
cancelStreaming()
```

### Benefits Over Old Architecture

1. **Simplified**: From 3-layer management to 2-layer (ChatClient + SSEManager)
2. **Type-Safe**: Full TypeScript coverage with strict typing
3. **Standardized**: OpenAI-inspired API conventions
4. **Testable**: Clear separation of concerns, easy to mock
5. **Maintainable**: Less code, clearer responsibilities

### Migration Notes

- Old services (`BaseApiService`, `BookAppApiService`, `RonManusApiService`) are still exported for backward compatibility
- `unifiedRequestManager` has been removed; functionality migrated to `ChatClient`
- `ChatStore` now uses `ChatClient` directly instead of `unifiedRequestManager`
- All existing components work unchanged; only internal implementation changed

### Future Improvements

- Add request caching for identical messages
- Implement request queuing for concurrent requests
- Add more granular error codes
- Support for more AI models
- Add telemetry and monitoring hooks

---

## Documentation Management Rules

### 📁 Documentation Structure

**所有非项目系统性的markdown文档必须存储在 `md/` 文件夹下，按任务组织。**

### Folder Organization

```
md/
├── YYYYMMDD-任务名称/
│   ├── task-plan.md
│   ├── findings.md
│   ├── progress.md
│   └── report.md
└── README.md (索引文件)
```

### File Naming Conventions

1. **任务文件夹**: `YYYYMMDD-任务描述` (使用日期前缀，便于排序)
   - 例如: `20260118-chat-verification/`
   - 例如: `20260117-stream-chat-integration/`

2. **文档文件**:
   - `task-plan.md` - planning-with-files 生成的任务计划
   - `findings.md` - planning-with-files 生成的调研发现
   - `progress.md` - planning-with-files 生成的进度日志
   - `report.md` - 任务完成报告

### Workflow Rules

**重要：这些规则必须在每次任务中严格遵守。**

#### 1. 任务开始前
- 在 `md/` 下创建新的任务文件夹（使用时间戳）
- 任务文件夹命名格式: `YYYYMMDD-任务名称`
- 所有planning-with-files生成的文档直接在项目根目录创建（planning-with-files要求）

#### 2. 任务执行中
- 使用 planning-with-files 时，在项目根目录创建:
  - `task_plan.md`
  - `findings.md`
  - `progress.md`
- 这些文件在任务期间保留在根目录，便于planning-with-files工具访问

#### 3. 任务结束后
- 将所有planning-with-files生成的文档移动到对应的任务文件夹
- 移除文件名中的下划线（task_plan.md → task-plan.md）
- 更新文件夹内的文件结构：
  ```
  YYYYMMDD-任务名称/
  ├── task-plan.md
  ├── findings.md
  ├── progress.md
  └── report.md (如有)
  ```
- 更新 `md/README.md` 索引文件

#### 4. 项目系统性文档（保留在根目录）
以下文档应保留在项目根目录，属于项目系统性文档：
- `CLAUDE.md` - ✅ 项目主文档
- `README.md` - ✅ 项目说明
- `DESIGN_SYSTEM.md` - ✅ 设计系统文档
- `package.json` - ✅ 项目配置
- 其他配置文件（tsconfig, vite.config等）

#### 5. 非系统性文档（必须移到 md/）
以下文档必须移到 `md/` 文件夹：
- 任务计划文档
- 调研发现文档
- 进度日志文档
- 验证报告文档
- 临时分析文档
- 会议记录文档

### Examples

**✅ 正确示例：**
```
项目根目录/
├── CLAUDE.md (保留)
├── README.md (保留)
├── DESIGN_SYSTEM.md (保留)
├── src/
└── md/
    ├── 20260118-chat-verification/
    │   ├── task-plan.md
    │   ├── findings.md
    │   ├── progress.md
    │   └── report.md
    └── 20260117-stream-chat-integration/
        ├── task-plan.md
        ├── findings.md
        ├── progress.md
        └── FALLBACK_IMPLEMENTATION_SUMMARY.md
```

**❌ 错误示例：**
```
项目根目录/
├── CLAUDE.md
├── task-plan.md (❌ 应该在 md/ 文件夹)
├── findings.md (❌ 应该在 md/ 文件夹)
├── chat-verification-task-plan.md (❌ 应该在 md/ 文件夹)
└── CHAT_VERIFICATION_REPORT.md (❌ 应该在 md/ 文件夹)
```

### Enforcement

**Claude Code 必须遵守：**
1. 每次任务开始前检查 `md/` 文件夹是否存在
2. 任务结束后立即整理文档到对应文件夹
3. 不要让根目录充满临时文档
4. 保持项目结构清晰易维护

### Benefits

- ✅ 项目根目录保持干净
- ✅ 所有任务文档集中管理
- ✅ 便于历史记录追溯
- ✅ 时间戳排序便于查找
- ✅ 符合专业项目管理规范