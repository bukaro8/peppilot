import { timingSafeEqual } from "node:crypto";

import { getTelegramBotToken, getTelegramWebhookSecret, sendTelegramMessage } from "@/lib/telegram/api";
import { getTelegramCommandReply } from "@/lib/telegram/commands";

export const runtime = "nodejs";

function json(body: object, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export async function POST(request: Request) {
  const secret = getTelegramWebhookSecret();
  if (!secret || !getTelegramBotToken()) {
    return json({ error: "Telegram assistant is unavailable." }, 503);
  }

  const supplied = Buffer.from(request.headers.get("X-Telegram-Bot-Api-Secret-Token") ?? "");
  const expected = Buffer.from(secret);
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return json({ error: "Unauthorized." }, 401);
  }

  let update: unknown;
  try {
    update = await request.json();
  } catch {
    return json({ error: "Invalid Telegram update." }, 400);
  }
  if (!isRecord(update) || !Number.isSafeInteger(update.update_id) || Number(update.update_id) < 0) {
    return json({ error: "Invalid Telegram update." }, 400);
  }

  const message = update.message;
  // Ignore edited messages and other update types; they must not repeat command replies.
  if (!isRecord(message) || typeof message.text !== "string") {
    return json({ ok: true });
  }
  const reply = getTelegramCommandReply(message.text);
  if (!reply) {
    return json({ ok: true });
  }
  if (!isRecord(message.chat) || !Number.isSafeInteger(message.chat.id)) {
    return json({ error: "Invalid Telegram update." }, 400);
  }

  try {
    await sendTelegramMessage(message.chat.id as number, reply);
    return json({ ok: true });
  } catch {
    // A non-2xx response lets Telegram retry delivery; do not log chat data or credentials.
    return json({ error: "Telegram assistant is temporarily unavailable." }, 503);
  }
}
