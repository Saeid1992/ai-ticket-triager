# AI Ticket Triager

A full-stack application that uses Claude to classify incoming support tickets and draft a first-response reply in real time. Built as a hands-on project to learn LLM integration fundamentals: structured output via tool use, streaming responses, and the request lifecycle connecting a frontend, a custom backend, and a third-party LLM API.

## What it does

Paste in a support ticket's text, and the app returns:

- A structured classification: **severity** (low/medium/high/critical), **category** (bug/feature-request/question/billing), and **sentiment** (frustrated/neutral/positive)
- A drafted, ready-to-send first-response reply, streamed to the UI token-by-token as it's generated

## Architecture

```
Angular (localhost:4200)
   │  fetch POST /api/triage
   ▼
Express backend (localhost:3000)
   │  classifyTicket()  ──────►  Claude API (tool use, structured output)
   │  streamDraftResponse()  ──►  Claude API (streaming text)
   ▼
Response: classification in an X-Classification header,
          draft reply streamed in the response body
```

The backend is a thin orchestration layer: it never exposes the Anthropic API key to the browser, and it separates the "guaranteed structured data" concern (classification) from the "free-form generated text" concern (draft reply) — both call the same underlying Claude API, but for different reasons and in different response formats.

## Tech stack

- **Frontend:** Angular (standalone components, signals, native `fetch` + `ReadableStream` for true streaming — `HttpClient` doesn't support incremental chunk reads out of the box)
- **Backend:** Node.js, Express
- **LLM:** Claude, via the Anthropic TypeScript SDK
- **No database** — this phase is intentionally stateless

## Key design decisions

**Structured output via tool use, not prompt instructions.**
The first version of this project asked Claude to "respond only in JSON" as a plain instruction. It worked most of the time, but not reliably — occasionally the model would respond in prose or markdown instead. Switching to Claude's tool-use feature (`tool_choice` forcing a specific tool call) guarantees the response matches a defined schema every time. This is a genuinely different problem from prompt engineering: it solves _structural_ reliability, not _judgment_ reliability — the model's classification of a borderline ticket (e.g. "high" vs "critical" severity) can still vary between identical runs, since that's a real judgment call, not a formatting issue.

**Streaming via raw `fetch`, not `HttpClient`.**
Angular's `HttpClient` is built for complete, single-shot responses. Reading a response body incrementally as it streams in requires the browser's native `ReadableStream` API, so the draft-response text appears live rather than all at once after a delay.

**Classification returned via a custom response header.**
Since the response body is a plain text stream (the draft reply), the structured classification data is passed separately via an `X-Classification` header, exposed cross-origin explicitly via CORS's `exposedHeaders` option (browsers hide custom headers from JS by default unless a server opts in).

## Running it locally

**Prerequisites:** Node.js v22.22.3+ (or v24.15+/v26+), an Anthropic API key with available credits ([console.anthropic.com](https://console.anthropic.com))

**1. Backend**

```bash
cd backend
npm install
```

Create a `.env` file in `backend/`:

```
ANTHROPIC_API_KEY=your-key-here
```

Start the server:

```bash
node server.js
# → Triager API running on http://localhost:3000
```

**2. Frontend** (in a separate terminal)

```bash
cd frontend
npm install
ng serve
# → open http://localhost:4200
```

## What I'd build next

- Persist tickets and classifications (database) instead of stateless request/response
- An eval suite: run a fixed set of test tickets repeatedly and measure classification consistency, not just correctness on one run
- Lower `temperature` for the classification call, since consistency matters more than creativity for this use case
- Server-Sent Events (SSE) instead of a custom header + raw text stream, for cleaner interleaving of structured and streamed data

## What I learned building this

This was a Phase 1 project in a self-directed learning path on AI-assisted software development, coming from 8 years of Angular/frontend experience with limited backend background. Specific things that didn't come for free and were worth learning deliberately:

- The distinction between schema-level reliability (solved by tool use) and judgment-level consistency (not solved by tool use — needs evals)
- Why LLM API billing is separate from a chat subscription, and how token usage maps to cost
- The full request chain: browser → custom backend → third-party LLM API → back — and that "AI backend work" is mostly ordinary backend engineering with an API call to a model provider somewhere in the middle, not a separate category of programming
