# NestJS Gemini AI Streaming Application

This project teaches real-time AI streaming architecture with NestJS, Server-Sent Events, vanilla JavaScript, and Gemini 2.5 Flash.

The main feature is `GET /ai/stream?prompt=YOUR_PROMPT`. The backend does not wait for a full Gemini response. It forwards each generated chunk to the browser immediately, and the frontend renders the answer progressively so the difference between normal request/response and streaming is obvious.

## Generated Files

- `src/main.ts` starts the NestJS app and serves the static frontend from `public`.
- `src/app.module.ts` loads `.env` with `@nestjs/config` and registers the AI feature module.
- `src/app.controller.ts` exposes a simple health route at `GET /`.
- `src/app.service.ts` returns the health message.
- `src/ai/ai.module.ts` groups all AI streaming code.
- `src/ai/ai.controller.ts` exposes `GET /ai/stream`, sets SSE headers, streams chunks, sends completion/error events, and closes the connection.
- `src/ai/ai.service.ts` validates prompts, reads `GEMINI_API_KEY`, uses `@google/genai`, and calls the Gemini 2.5 Flash streaming API.
- `src/ai/ai.types.ts` keeps small SSE event types in one place.
- `public/index.html` contains the single-page chat interface.
- `public/styles.css` provides the modern responsive UI, loading animation, status badge, and typing cursor.
- `public/app.js` connects to the SSE endpoint with `EventSource` and appends streamed text to the page in real time.
- `.env.example` documents required environment variables.

## npm Install Commands

```bash
npm install
npm install @google/genai @nestjs/config
```

## Required Packages

- `@nestjs/common`
- `@nestjs/core`
- `@nestjs/platform-express`
- `@nestjs/config`
- `@google/genai`
- `reflect-metadata`
- `rxjs`

## .env Example

Create a `.env` file in the project root:

```env
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
PORT=3000
```

## Run the Project

```bash
npm run start:dev
```

The app runs at:

```text
http://localhost:3000
```

## Test the SSE Endpoint

Use your browser:

```text
http://localhost:3000/ai/stream?prompt=Explain%20AI%20streaming%20in%20simple%20words
```

Or use curl:

```bash
curl -N "http://localhost:3000/ai/stream?prompt=Explain%20AI%20streaming%20in%20simple%20words"
```

You should see SSE events like:

```text
event: status
data: {"message":"AI is thinking..."}

event: chunk
data: {"text":"AI "}

event: chunk
data: {"text":"streaming "}

event: done
data: {"message":"Response Complete"}
```

## Test the Frontend

1. Start the backend with `npm run start:dev`.
2. Open `http://localhost:3000`.
3. Type a prompt.
4. Click `Send`.
5. Watch the UI show `🤖 AI is thinking...`, then stream the response word by word.
6. When streaming finishes, the UI shows `✅ Response Complete`.

## Complete Request Flow

```text
User
↓
HTML Page
↓
SSE Request: GET /ai/stream?prompt=...
↓
NestJS Controller
↓
AI Service
↓
Gemini 2.5 Flash Streaming API
↓
Streaming Tokens / Chunks
↓
NestJS writes SSE events immediately
↓
Browser EventSource receives events
↓
Vanilla JavaScript updates the UI in real time
```

## Why Streaming Is Visible

Gemini returns chunks as soon as they are generated. The backend forwards those chunks immediately over SSE. To make the course demo visually obvious, each incoming chunk is split into small word-sized pieces before writing to the SSE response. This keeps the architecture truly streaming while making the frontend look like a miniature ChatGPT-style interface.
