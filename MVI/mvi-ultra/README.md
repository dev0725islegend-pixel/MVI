# MVI Ultra

MVI Ultra (Macro Vision Intelligence) is a premium standalone frontend for a multi-model AI platform. It is designed to feel like a production SaaS product today while staying ready for backend integration with a vLLM OpenAI-compatible API and H100 GPU-hosted models later.

## Overview

This frontend simulates a multi-model AI chat platform with model routing, conversation history, markdown rendering, code block handling, and local persistence. It runs as a static site, so you can open `index.html` directly or deploy it to GitHub Pages without a build step.

## Supported Models

- LLaMA 3 70B - Smart Mode
- Mixtral 8x7B - Fast Mode
- DeepSeek Coder - Code Mode
- Gemma 27B - Lite Mode

## Features

- Premium dark SaaS interface with glassmorphism styling
- Collapsible sidebar with model switcher
- Multi-chat history stored in localStorage
- New chat and clear chat actions
- Scrollable chat workspace with animated message entry
- Typing indicator and simulated model latency
- Markdown rendering for paragraphs, lists, bold text, inline code, and fenced code blocks
- Lightweight built-in syntax highlighting for common languages
- Copy button for code blocks
- Auto-scroll to the latest message
- Responsive layout for desktop and tablet
- Static architecture prepared for future backend API integration

## Tech Stack

- HTML5
- CSS3
- Vanilla JavaScript (ES6+)
- localStorage for persistence

## Project Structure

```text
mvi-ultra/
|-- index.html
|-- style.css
|-- script.js
|-- components/
|   |-- sidebar.js
|   |-- chat.js
|   |-- input.js
|-- utils/
|   |-- storage.js
|   |-- helpers.js
|-- assets/
|   |-- logo.svg
|-- README.md
```

## Setup

1. Open the `mvi-ultra` folder.
2. Double-click `index.html`, or open it in your browser.
3. Start chatting with the simulated models.

No installation, package manager, or build command is required.

## How It Works

- `script.js` manages application state, chat sessions, model selection, and the simulated API layer.
- `components/sidebar.js` handles navigation, model selection UI, and chat history rendering.
- `components/chat.js` renders messages, markdown output, code copy behavior, and typing indicators.
- `components/input.js` manages the composer, Enter-to-send behavior, and input state.
- `utils/storage.js` persists chat state and preferences in localStorage.
- `utils/helpers.js` contains markdown rendering, syntax highlighting, time formatting, and clipboard helpers.

## Backend Extension Plan

The app is intentionally structured so `callAPI(prompt, model)` can be replaced with a real backend request later. A future production path can look like this:

Frontend -> Backend API -> vLLM OpenAI-compatible endpoint -> H100 GPU model server

Suggested next steps:

1. Replace the mock timeout inside `callAPI()` with a `fetch()` request to your backend.
2. Add authentication and per-user conversation storage.
3. Stream model tokens for a more responsive chat experience.
4. Add model health checks, rate limiting, and routing analytics.
5. Introduce backend model routing between LLaMA, Mixtral, DeepSeek, and Gemma.

## Future Plans

- Real backend integration with vLLM
- OpenAI-compatible request and response handling
- Streaming responses
- Real-time model status indicators
- User accounts and saved workspaces
- Production observability and usage analytics

## License

Use and adapt this frontend as the UI foundation for MVI Ultra.
