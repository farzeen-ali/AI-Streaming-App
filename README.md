# AI Streaming Application with NestJS, SSE, and Gemini

This project teaches how ChatGPT, Gemini, and Claude show responses in real time.
It is intentionally focused on streaming architecture, not on building a large
chat product.

The browser opens one Server-Sent Events connection to NestJS. NestJS calls the
Gemini 2.5 Flash streaming API through the official `@google/genai` SDK. Every
chunk that Gemini produces is immediately written to the SSE response, and the
frontend renders those chunks with a small typing queue so the streaming effect
is visually obvious.

## Features

- `GET /ai/stream?prompt=YOUR_PROMPT`
- Server-Sent Events instead of normal request/response JSON
- Official `@google/genai` SDK
- Gemini 2.5 Flash streaming model
- `.env` configuration through `@nestjs/config`
- Invalid prompt handling
- Gemini/API/network error handling
- Clean SSE connection shutdown
- Vanilla HTML, CSS, and JavaScript frontend
- ChatGPT-style progressive rendering
- Auto-scroll while tokens arrive
- Clear streaming status messages:
  - `🤖 AI is thinking...`
  - `✅ Response Complete`

## Install

```bash
npm install
```

If you are adding the required packages to a fresh NestJS app manually:

```bash
npm install @google/genai @nestjs/config
```

## Required Packages

Runtime dependencies used by the streaming app:

- `@nestjs/common`
- `@nestjs/core`
- `@nestjs/platform-express`
- `@nestjs/config`
- `@google/genai`
- `reflect-metadata`
- `rxjs`

## Environment

Create a `.env` file in the project root:

```env
GEMINI_API_KEY=YOUR_API_KEY
PORT=3000
```

An example is included in `.env.example`.

## Run

Development mode:

```bash
npm run start:dev
```

Production build:

```bash
npm run build
npm run start:prod
```

The frontend is served by NestJS:

```text
http://localhost:3000
```

## Test the SSE Endpoint

Open a terminal and run:

```bash
curl -N "http://localhost:3000/ai/stream?prompt=Explain%20SSE%20streaming%20in%20simple%20terms"
```

The `-N` flag disables curl buffering, so you can see SSE events as they arrive:

```text
event: status
data: {"message":"AI is thinking..."}

event: token
data: {"token":"Server"}

event: token
data: {"token":"-Sent Events..."}

event: complete
data: {"message":"Response Complete"}
```

Invalid prompt test:

```bash
curl -N "http://localhost:3000/ai/stream"
```

## Test the Frontend

1. Run `npm run start:dev`.
2. Open `http://localhost:3000`.
3. Enter a prompt.
4. Click `Send`.
5. Confirm that the page first shows `🤖 AI is thinking...`.
6. Confirm that the response appears gradually instead of all at once.
7. Confirm that the status changes to `✅ Response Complete`.

## Complete Request Flow

```text
User
↓
HTML Page
↓
SSE Request
GET /ai/stream?prompt=YOUR_PROMPT
↓
NestJS AiController
↓
AiService
↓
Gemini 2.5 Flash Streaming API
↓
Streaming Tokens / Chunks
↓
NestJS writes SSE events immediately
↓
Browser EventSource receives token events
↓
Vanilla JavaScript updates the UI in real time
```

## File Guide

`src/main.ts`

Bootstraps NestJS, enables CORS, serves the `public` frontend directory, and
listens on `PORT` or `3000`.

`src/app.module.ts`

Loads global environment configuration with `ConfigModule` and registers the AI
streaming module.

`src/app.controller.ts`

Provides `GET /health` for a simple backend health check.

`src/app.service.ts`

Returns the health-check payload.

`src/ai/ai.module.ts`

Groups the AI controller and service into a clean NestJS feature module.

`src/ai/ai.controller.ts`

Owns the SSE endpoint. It validates the prompt, sets the correct SSE headers,
writes `status`, `token`, `error`, and `complete` events, and closes the
connection when streaming finishes.

`src/ai/ai.service.ts`

Creates the official Gemini client from `GEMINI_API_KEY` and calls
`models.generateContentStream` with `gemini-2.5-flash`. It yields text chunks as
soon as Gemini produces them.

`public/index.html`

Contains the single-page chat interface.

`public/styles.css`

Creates the modern dark UI, message layout, status indicator, loading pulse, and
responsive mobile layout.

`public/app.js`

Uses `EventSource` to consume the SSE endpoint. It queues incoming characters and
renders them progressively so students can clearly see the difference between a
normal response and a streamed response.

`.env.example`

Shows the required environment variables.

## Why This Demonstrates Real Streaming

A normal AI endpoint waits for the provider to finish, then returns one complete
JSON response. This project does not do that.

Here, Gemini returns an async stream. NestJS loops over that stream with
`for await`, and every chunk is written to the HTTP response immediately as an
SSE `token` event. The browser listens with `EventSource` and updates the page
while the response is still being generated.
