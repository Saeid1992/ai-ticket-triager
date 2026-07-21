import "dotenv/config";
import express from "express";
import cors from "cors";
import { classifyTicket, streamDraftResponse } from "./classifier.js";

const app = express();
app.use(
  cors({
    exposedHeaders: ["X-Classification"],
  }),
);
app.use(express.json());

app.post("/api/triage", async (req, res) => {
  const { ticketText } = req.body;
  const requestId = Date.now(); // simple unique-ish id for this request

  console.log(
    `[${requestId}] Received ticket (${ticketText?.length ?? 0} chars)`,
  );

  if (
    !ticketText ||
    typeof ticketText !== "string" ||
    ticketText.trim().length === 0
  ) {
    console.log(`[${requestId}] Rejected: empty ticketText`);
    return res
      .status(400)
      .json({ error: "ticketText is required and must be a non-empty string" });
  }

  try {
    const classification = await classifyTicket(ticketText);
    console.log(`[${requestId}] Classified:`, classification);

    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("X-Classification", JSON.stringify(classification));
    res.flushHeaders();

    console.log(`[${requestId}] Streaming draft response...`);
    await streamDraftResponse(ticketText, classification, res);
    console.log(`[${requestId}] Done.`);

    res.end();
  } catch (err) {
    console.error(`[${requestId}] Error:`, err);
    if (!res.headersSent) {
      res.status(500).json({ error: "Failed to triage ticket" });
    } else {
      res.end();
    }
  }
});

const PORT = 3000;
app.listen(PORT, () =>
  console.log(`Triager API running on http://localhost:${PORT}`),
);
