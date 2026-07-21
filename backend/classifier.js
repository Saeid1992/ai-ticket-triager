import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

const triageTool = {
  name: "classify_ticket",
  description: "Classify a support ticket into structured fields.",
  input_schema: {
    type: "object",
    properties: {
      severity: { type: "string", enum: ["low", "medium", "high", "critical"] },
      category: {
        type: "string",
        enum: ["bug", "feature-request", "question", "billing"],
      },
      sentiment: {
        type: "string",
        enum: ["frustrated", "neutral", "positive"],
      },
      summary: {
        type: "string",
        description: "One sentence summary of the ticket",
      },
    },
    required: ["severity", "category", "sentiment", "summary"],
  },
};

export async function classifyTicket(ticketText) {
  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 500,
    tools: [triageTool],
    tool_choice: { type: "tool", name: "classify_ticket" },
    messages: [
      { role: "user", content: `Classify this support ticket:\n${ticketText}` },
    ],
  });

  const toolUseBlock = response.content.find(
    (block) => block.type === "tool_use",
  );
  return toolUseBlock.input;
}

export async function streamDraftResponse(ticketText, classification, res) {
  const stream = await client.messages.stream({
    model: "claude-sonnet-4-6",
    max_tokens: 400,
    messages: [
      {
        role: "user",
        content: `Write a first-response reply to this support ticket, as a support agent would send it directly to the customer.

Severity: ${classification.severity}. Category: ${classification.category}.

Ticket:
${ticketText}

STRICT OUTPUT RULES:
- Output ONLY the reply body text — nothing else.
- No preamble like "Here's a reply" or "Sure, here is...".
- No markdown formatting, no headers, no dividers, no bold/italic.
- No subject line.
- No closing meta-commentary about tone, style, or severity.
- Do not sign off with a placeholder name — end with "Thanks," or similar, no signature block.`,
      },
    ],
  });

  for await (const event of stream) {
    if (
      event.type === "content_block_delta" &&
      event.delta.type === "text_delta"
    ) {
      res.write(event.delta.text);
    }
  }
}
