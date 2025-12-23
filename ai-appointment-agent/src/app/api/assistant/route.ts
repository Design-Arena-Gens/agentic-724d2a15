import { NextResponse } from "next/server";
import { buildAgentSystemPrompt } from "@/lib/agentPrompt";
import { mockAgentResponse } from "@/lib/mockAgent";
import { AgentMessage, AgentResponsePayload, CompanyProfile } from "@/lib/types";

type RequestBody = {
  messages: AgentMessage[];
  company: CompanyProfile;
};

function parseRequestBody(data: unknown): RequestBody {
  if (!data || typeof data !== "object") {
    throw new Error("Invalid request body");
  }

  const { messages, company } = data as Record<string, unknown>;

  if (!Array.isArray(messages) || !company || typeof company !== "object") {
    throw new Error("Missing required fields");
  }

  return {
    messages: messages as AgentMessage[],
    company: company as CompanyProfile,
  };
}

function parseAssistantPayload(raw: string): AgentResponsePayload {
  try {
    const parsed = JSON.parse(raw) as AgentResponsePayload;
    if (!parsed.reply || !parsed.status) {
      throw new Error("Missing reply or status");
    }
    return parsed;
  } catch (error) {
    return {
      reply: raw,
      status: "needs_info",
    };
  }
}

export async function POST(request: Request) {
  let body: RequestBody;

  try {
    const json = await request.json();
    body = parseRequestBody(json);
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message ?? "Malformed payload" },
      { status: 400 },
    );
  }

  const openaiKey = process.env.OPENAI_API_KEY;

  if (!openaiKey) {
    return NextResponse.json(mockAgentResponse(body.messages, body.company));
  }

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${openaiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.4,
        messages: [
          {
            role: "system",
            content: buildAgentSystemPrompt(body.company),
          },
          ...body.messages.map((message) => ({
            role: message.role,
            content: message.content,
          })),
        ],
      }),
    });

    if (!response.ok) {
      const errorPayload = await response.json();
      throw new Error(errorPayload?.error?.message ?? "OpenAI request failed");
    }

    const completion = await response.json();
    const choice = completion.choices?.[0]?.message?.content;

    if (!choice) {
      throw new Error("No completion returned");
    }

    return NextResponse.json(parseAssistantPayload(choice));
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      mockAgentResponse(body.messages, body.company),
      { status: 200 },
    );
  }
}

