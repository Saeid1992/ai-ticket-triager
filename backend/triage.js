import "dotenv/config";
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

const ticketText = `
Subject: App crashes when uploading large files
Body: Every time I try to upload a file over 50MB, the app freezes 
and then crashes completely. This happens on both Chrome and Firefox. 
I've lost work twice because of this. Please fix ASAP, this is blocking 
my team.
`;

const triageTool = {
  name: "classify_ticket",
  description: "Classify a support ticket into structured fields.",
  input_schema: {
    type: "object",
    properties: {
      severity: {
        type: "string",
        enum: ["low", "medium", "high", "critical"],
      },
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

async function triage(ticket) {
  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 500,
    tools: [triageTool],
    tool_choice: { type: "tool", name: "classify_ticket" }, // forces it to use this tool
    messages: [
      { role: "user", content: `Classify this support ticket:\n${ticket}` },
    ],
  });

  const toolUseBlock = response.content.find(
    (block) => block.type === "tool_use",
  );
  console.log(JSON.stringify(toolUseBlock.input, null, 2));
}

triage(ticketText);
