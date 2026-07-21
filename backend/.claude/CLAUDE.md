# Backend — AI Ticket Triager

Express + Node.js backend that orchestrates calls to the Anthropic API to classify support tickets and draft first-response replies.

## Structure

- `server.js` — Express app, defines `POST /api/triage`
- `classifier.js` — Anthropic API calls: `classifyTicket()` (tool-use, structured output) and `streamDraftResponse()` (streaming text)
- `triage.js` — standalone scratch script for quick experimentation outside the server; not part of the running app

## Conventions

- Never log or expose the raw `ANTHROPIC_API_KEY`. It's loaded via `dotenv` from `.env`, which is gitignored.
- Structured data (ticket classification) should be produced via Claude's tool-use feature with `tool_choice` forcing the specific tool — not via prompt-based "respond in JSON" instructions, which are not reliably parseable.
- Streaming responses (draft replies) should stay free-form text with an explicit "no preamble, no markdown, no meta-commentary" instruction in the prompt, since models tend to add conversational wrapper text unless told not to.
- Keep `classifier.js` (Anthropic API logic) separate from `server.js` (HTTP/Express concerns) — don't mix request/response handling into the classification functions.

## Running locally

```bash
npm install
node server.js
# → http://localhost:3000
```

Requires a `.env` file with `ANTHROPIC_API_KEY=...`.
