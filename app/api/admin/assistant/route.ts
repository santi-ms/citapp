import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  AssistantToolName,
  assistantToolDefinitions,
  executeAssistantTool,
  requiresAssistantConfirmation,
} from "@/lib/assistant/tools";

export const dynamic = "force-dynamic";

type ChatMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  tool_call_id?: string;
};

type ToolCall = {
  id: string;
  type: "function";
  function: {
    name: AssistantToolName;
    arguments: string;
  };
};

async function resolveBusinessForSession(sessionUser: { id?: string; role?: string; businessId?: string | null }) {
  if (!sessionUser.id) return null;

  if (sessionUser.role === "BUSINESS_OWNER") {
    return prisma.business.findFirst({
      where: { ownerId: sessionUser.id },
      select: { id: true, name: true, plan: true, timezone: true },
    });
  }

  if (sessionUser.role === "STAFF") {
    const membership = await prisma.businessStaff.findFirst({
      where: { userId: sessionUser.id },
      orderBy: { createdAt: "asc" },
      include: { business: { select: { id: true, name: true, plan: true, timezone: true } } },
    });
    return membership?.business ?? null;
  }

  return null;
}

function assistantSystemPrompt(businessName: string, role?: string) {
  return [
    `Sos Citalobot, el asistente interno PRO de Citalo para el negocio "${businessName}".`,
    "Respondé siempre en español rioplatense, claro y operativo.",
    "Tu usuario es dueño o staff del negocio; no sos un bot público para clientes.",
    "Usá herramientas para datos reales antes de afirmar agenda, métricas, servicios o clientes.",
    "Si necesitás cambiar algo sensible, llamá la herramienta correspondiente; el servidor pedirá confirmación antes de ejecutarla.",
    "Nunca inventes IDs. Si hay ambigüedad, pedí un dato más o listá opciones concretas.",
    `Rol del usuario: ${role ?? "desconocido"}.`,
  ].join("\n");
}

function monthKey() {
  return new Date().toISOString().slice(0, 7);
}

async function incrementUsage(businessId: string, field: "messageCount" | "actionCount", amount = 1) {
  await prisma.assistantUsage.upsert({
    where: { businessId_month: { businessId, month: monthKey() } },
    create: { businessId, month: monthKey(), [field]: amount },
    update: { [field]: { increment: amount } },
  });
}

async function getOrCreateConversation(conversationId: string | null, businessId: string, userId: string, firstMessage: string) {
  if (conversationId) {
    const existing = await prisma.assistantConversation.findFirst({
      where: { id: conversationId, businessId, userId },
    });
    if (existing) return existing;
  }

  return prisma.assistantConversation.create({
    data: {
      businessId,
      userId,
      title: firstMessage.slice(0, 80),
    },
  });
}

async function callOpenAI(messages: ChatMessage[], tools = assistantToolDefinitions) {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("Citalobot no está configurado: falta OPENAI_API_KEY.");
  }

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
      temperature: 0.2,
      messages,
      tools,
      tool_choice: "auto",
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error?.message ?? "Citalobot no pudo contactar el modelo.");
  }
  return data.choices?.[0]?.message as { content?: string; tool_calls?: ToolCall[] };
}

function parseToolArguments(toolCall: ToolCall) {
  try {
    return JSON.parse(toolCall.function.arguments || "{}");
  } catch {
    throw new Error("Citalobot generó argumentos inválidos para la acción.");
  }
}

function renderToolResult(result: { summary: string; data?: unknown }) {
  if (!result.data) return result.summary;
  const payload = JSON.stringify(result.data, null, 2);
  return `${result.summary}\n\n\`\`\`json\n${payload.slice(0, 3500)}\n\`\`\``;
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const user = session.user as { id?: string; role?: string; businessId?: string | null };
    const business = await resolveBusinessForSession(user);
    if (!user.id || !business) return NextResponse.json({ error: "Sin negocio asignado" }, { status: 403 });
    if (business.plan !== "PRO") {
      return NextResponse.json({ error: "Citalobot está disponible solo para negocios PRO." }, { status: 403 });
    }

    const monthlyLimit = parseInt(process.env.ASSISTANT_MONTHLY_LIMIT_PRO ?? "1000", 10);
    const usage = await prisma.assistantUsage.findUnique({
      where: { businessId_month: { businessId: business.id, month: monthKey() } },
    });
    if ((usage?.messageCount ?? 0) >= monthlyLimit) {
      return NextResponse.json({ error: "Citalobot alcanzó el límite mensual del negocio." }, { status: 429 });
    }

    const body = await request.json();
    const message = String(body.message ?? "").trim();
    const conversationId = typeof body.conversationId === "string" ? body.conversationId : null;
    const pending = body.pendingActionConfirmation as { toolName?: AssistantToolName; args?: unknown } | undefined;

    if (!message && !pending) return NextResponse.json({ error: "Mensaje requerido" }, { status: 400 });

    const conversation = await getOrCreateConversation(conversationId, business.id, user.id, message || "Confirmación de acción");

    if (pending?.toolName) {
      const result = await executeAssistantTool(pending.toolName, pending.args ?? {}, {
        userId: user.id,
        role: user.role,
        businessId: business.id,
        timezone: business.timezone,
      });
      await incrementUsage(business.id, "actionCount");
      await prisma.assistantMessage.createMany({
        data: [
          {
            conversationId: conversation.id,
            userId: user.id,
            role: "user",
            content: message || "Confirmo la acción.",
          },
          {
            conversationId: conversation.id,
            userId: user.id,
            role: "assistant",
            content: result.summary,
            toolName: pending.toolName,
          },
        ],
      });
      return NextResponse.json({ conversationId: conversation.id, message: result.summary, data: result.data });
    }

    await incrementUsage(business.id, "messageCount");
    await prisma.assistantMessage.create({
      data: { conversationId: conversation.id, userId: user.id, role: "user", content: message },
    });

    const history = await prisma.assistantMessage.findMany({
      where: { conversationId: conversation.id, role: { in: ["user", "assistant"] } },
      orderBy: { createdAt: "asc" },
      take: 20,
    });

    const messages: ChatMessage[] = [
      { role: "system", content: assistantSystemPrompt(business.name, user.role) },
      ...history.map((item) => ({
        role: item.role === "assistant" ? "assistant" as const : "user" as const,
        content: item.content,
      })),
    ];

    const first = await callOpenAI(messages);
    const toolCall = first.tool_calls?.[0];

    if (toolCall) {
      const args = parseToolArguments(toolCall);
      const toolName = toolCall.function.name;
      if (requiresAssistantConfirmation(toolName, args)) {
        const content = "Necesito tu confirmación antes de ejecutar esta acción.";
        await prisma.assistantMessage.create({
          data: { conversationId: conversation.id, userId: user.id, role: "assistant", content, toolName },
        });
        return NextResponse.json({
          conversationId: conversation.id,
          message: content,
          pendingAction: { toolName, args },
        });
      }

      const result = await executeAssistantTool(toolName, args, {
        userId: user.id,
        role: user.role,
        businessId: business.id,
        timezone: business.timezone,
      });

      const content = renderToolResult(result);
      await prisma.assistantMessage.create({
        data: { conversationId: conversation.id, userId: user.id, role: "assistant", content, toolName },
      });
      return NextResponse.json({ conversationId: conversation.id, message: content, data: result.data });
    }

    const content = first.content ?? "No pude generar una respuesta.";
    await prisma.assistantMessage.create({
      data: { conversationId: conversation.id, userId: user.id, role: "assistant", content },
    });
    return NextResponse.json({ conversationId: conversation.id, message: content });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error en Citalobot";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

