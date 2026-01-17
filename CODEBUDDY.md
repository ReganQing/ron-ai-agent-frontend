# CODEBUDDY.md

This file provides guidance to CodeBuddy Code when working with code in this repository.

## 工作原则

### 语言规范

- **永远使用简体中文**进行思考、对话和文档编写
- 所有 Markdown 文档使用简体中文撰写
- 技术术语保留英文原文，必要时加中文注释

### 文档编写标准

- **清晰准确**：内容要准确反映 CodeBuddy 的实际行为和能力
- **实用为先**：每个建议都应来自真实使用场景
- **结构化**：使用清晰的标题层次和列表组织内容
- **示例驱动**：提供具体的配置示例和使用场景
- **保持更新**：及时更新过时的内容，删除不再适用的建议

### 内容组织

- **分层管理**：按主题和使用场景组织文档
- **避免重复**：相同内容不在多处重复，使用引用链接
- **适度详细**：既不过于简略也不过度冗长
- **突出重点**：对关键建议使用加粗、引用块等强调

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

This is a Vue 3 + TypeScript + Vite application for an AI chat agent interface with two supported models (RonManus and BookApp).

### Core Architecture

**Frontend Framework**: Vue 3 with Composition API, TypeScript, and Pinia for state management
**Styling**: Tailwind CSS with custom component library
**Animations**: GSAP for complex animations, Three.js for 3D backgrounds
**Build Tool**: Vite with Vue plugin and devtools integration

### Key Architectural Patterns

**Unified Request Management**: Centralized request handling to prevent duplicate requests:
- `UnifiedRequestManager` (src/utils/unified-request-manager.ts:27) - Singleton pattern for managing all chat requests with deduplication, concurrent request limits, and automatic cleanup
- `globalRequestManager` (src/utils/request-manager.ts) - Manages HTTP requests and EventSource connections with health checks and abort controllers
- `requestDeduplicationManager` (src/utils/request-deduplication.ts) - Provides request fingerprinting and deduplication with configurable time windows

**Store Pattern**: Centralized state management using Pinia with three main stores:
- `chat-store.ts` (src/stores/chat-store.ts:8) - Manages conversations, messages, streaming, and API interactions. Integrates with UnifiedRequestManager for message sending
- `ui-store.ts` - Handles UI state, responsive design, modals, and global UI interactions
- `settings-store.ts` - Manages user preferences, themes, and feature toggles

**Service Layer**: API services with inheritance pattern:
- `BaseApiService` (src/services/base-api.ts:7) - Common HTTP functionality, EventSource handling, error management, and integration with global request managers
- `RonManusApiService` (src/services/ron-manus-api.ts:13) - Specialized service for RonManus AI agent with SSE streaming and tool execution support
- `BookAppApiService` - Alternative AI model service with unified streaming interface

**Component Architecture**: Organized by feature and type:
- `components/ui/` - Reusable UI components with consistent design system
- `components/chat/` - Chat-specific components including voice controls and session management
- `components/3d/` - Three.js 3D background components
- `views/` - Page-level components for routing

### Critical Request Flow

**Message Sending Flow** (prevents duplicate requests):
1. User sends message through UI → Calls `chatStore.sendMessage()`
2. `chatStore.sendMessage()` → Validates and checks `unifiedRequestManager.hasActiveRequest()`
3. `unifiedRequestManager.sendMessage()` → Checks for duplicates using request fingerprint, enforces concurrent limit (max 1), manages request lifecycle
4. Unified manager delegates to appropriate API service (RonManus or BookApp)
5. API service creates enhanced EventSource via `globalRequestManager`
6. Streaming updates flow back through options callbacks (onMessage, onToolCall, onComplete)
7. On completion/error, unified manager cleans up and updates request status
8. Chat store persists to localStorage with automatic quota management

**Deduplication Strategy**:
- Request fingerprint: `${type}:${conversationId}:${normalizedMessage.substring(0, 100)}`
- Deduplication window: 5000ms (configurable)
- Automatic cleanup of expired history records every 10 seconds
- Prevents both concurrent duplicates and rapid-fire duplicates

### State Management Strategy

**Store Initialization**: Delayed initialization pattern in main.ts to ensure proper setup order. UnifiedRequestManager is initialized in chat-store.ts:474 with specific config.

**Persistence**: Automatic localStorage sync with:
- Quota management (5MB estimated limit)
- Automatic optimization (keeps 50 most recent conversations when quota exceeded)
- Fallback to 20 conversations if optimization fails
- Conversation export/import functionality

**Reactive Updates**: Vue reactivity throughout with computed properties for derived state and `nextTick()` for ensuring DOM updates after state changes.

### Request Optimization System

The project implements a comprehensive request optimization system detailed in REQUEST_OPTIMIZATION.md:

**Three-Layer Architecture**:
1. Request Deduplication Layer (request-deduplication.ts) - Fingerprinting and duplicate detection
2. Global Request Manager Layer (request-manager.ts) - Lifecycle management for HTTP and EventSource
3. Unified Request Manager Layer (unified-request-manager.ts) - High-level orchestration for chat requests

**Configuration**:
- Max concurrent requests: 1 (strictly enforced)
- Request timeout: 300000ms (5 minutes)
- Debounce time: 800ms
- Deduplication window: 5000ms

**Debugging Access**:
- `window.requestManager` - Global request manager instance
- `window.deduplicationManager` - Deduplication manager instance
- Stats available via `getStats()` methods on both managers

### API Integration

**RonManus Agent**: Primary AI integration using SSE streaming at `/ai/RonManus/chat` endpoint with tool execution support.

**BookApp Agent**: Alternative AI integration with unified streaming interface (defaults to SSE_EMITTER for stability).

**Development Proxy**: Vite config proxies `/api` requests to `http://localhost:8081` (vite.config.ts:18).

### File Structure Highlights

- `src/types/` - Centralized TypeScript definitions for API, common types, Three.js, and Web Speech API
- `src/utils/` - Utility functions, constants, helpers, Three.js utilities, and request management (deduplication, global manager, unified manager)
- `src/composables/` - Reusable composition functions for animations (GSAP), responsive design, session management, and typewriter effects
- `src/services/` - API service layer with base class and specialized implementations
- `src/stores/` - Pinia stores with composition API pattern
- `.codebuddy/` - CodeBuddy-specific configuration including agents, commands, skills, and project rules

### Environment Configuration

**No Build-time Env Variables**: The application doesn't rely on build-time environment variables, making it portable across environments.

**API Endpoints**: Defined in `utils/constants.ts` with configurable base URLs. Current base URL defaults to `/api` which is proxied to localhost:8081.

### Browser Compatibility

**Modern Browser Features**: Uses ES2022+ features, Web Speech API, Three.js (WebGL), and EventSource (Server-Sent Events).

**Progressive Enhancement**: Graceful degradation for unsupported features with fallback behaviors.

### Development Patterns

**Type Safety**: Comprehensive TypeScript usage with strict type checking and custom type definitions (including Web Speech API types in types/web-speech.d.ts).

**Error Handling**: Centralized error handling in stores with user-friendly error messages. Three-layer error handling in API services (base class interceptors, service-level handling, unified manager orchestration).

**Performance**: Lazy loading routes, code splitting, optimized rendering with v-memo, and automatic localStorage optimization when quota is exceeded.

**Accessibility**: ARIA labels, keyboard navigation, screen reader support, and focus management throughout the UI components.

### Important Implementation Notes

1. **Always use UnifiedRequestManager for chat requests**: Never directly call API services for chat. Always go through `unifiedRequestManager.sendMessage()` to ensure proper deduplication and request lifecycle management.

2. **EventSource management is critical**: All EventSource connections must be registered with `globalRequestManager` to ensure proper cleanup and prevent memory leaks.

3. **LocalStorage quota handling**: The app automatically manages localStorage quota by keeping only the most recent conversations when limits are exceeded. No manual intervention needed.

4. **TypeScript strict mode**: The project uses strict TypeScript checking. Always ensure proper type definitions when adding new features.

5. **Three.js background**: The 3D particle system background is configurable via settings. Changes to intensity or shape are persisted.

6. **Voice integration**: Web Speech API is used for voice commands and synthesis. Check browser compatibility as not all browsers support these features equally.

## 代码审查

### 文档编写

1. 每次做完代码审查都应该更新代码审查文件 `CODE_REVIEW.md`

### 缺陷修复 

1. 按照测试驱动开发原则，对于代码逻辑类的缺陷应该先生成相关单元测试
2. 再按照优先级程度修复检查出来的缺陷，运行对应单元测试，如果不通过就返工
