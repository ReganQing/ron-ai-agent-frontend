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

**Service Layer**: API services with inheritance pattern:
- `BaseApiService` - Common HTTP functionality, EventSource handling, and error management
- `RonManusApiService` - Specialized service for RonManus AI agent with SSE streaming
- `BookAppApiService` - Alternative AI model service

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

**RonManus Agent**: Primary AI integration using SSE streaming at `/ai/RonManus/chat` endpoint with tool execution support

**Message Flow**: User message → API validation → SSE stream → Real-time updates → Local storage persistence

### State Management Strategy

**Store Initialization**: Delayed initialization pattern in main.ts to ensure proper setup order

**Persistence**: Automatic localStorage sync with quota management and data optimization

**Reactive Updates**: Vue reactivity throughout with computed properties for derived state

### Development Patterns

**Type Safety**: Comprehensive TypeScript usage with strict type checking and custom type definitions

**Error Handling**: Centralized error handling in stores with user-friendly error messages

**Performance**: Lazy loading routes, code splitting, and optimized rendering with v-memo

**Accessibility**: ARIA labels, keyboard navigation, screen reader support, and focus management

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