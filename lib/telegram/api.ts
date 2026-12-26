import "server-only";

type TelegramEnvironment = Partial<Record<"TELEGRAM_BOT_TOKEN" | "TELEGRAM_WEBHOOK_SECRET", string>>;

export function getTelegramBotToken(environment: TelegramEnvironment = process.env as TelegramEnvironment) {
  const token = environment.TELEGRAM_BOT_TOKEN;
  return token && /^\d+:[A-Za-z0-9_-]+$/.test(token) ? token : undefined;
}

export function getTelegramWebhookSecret(environment: TelegramEnvironment = process.env as TelegramEnvironment) {
  const secret = environment.TELEGRAM_WEBHOOK_SECRET;
  return secret && /^[A-Za-z0-9_-]{1,256}$/.test(secret) ? secret : undefined;
}

export type TelegramMessage = {
  message_id: number;
  chat: { id: number };
};

export type TelegramWebhookInfo = {
  url: string;
  has_custom_certificate: boolean;
  pending_update_count: number;
  allowed_updates?: string[];
  last_error_date?: number;
};

async function telegramRequest<Result>(method: "sendMessage" | "getWebhookInfo", parameters: object) {
  const token = getTelegramBotToken();
  if (!token) {
    throw new Error("Telegram bot is not configured.");
  }

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parameters),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      throw new Error();
    }

    const data: unknown = await response.json();
    if (!data || typeof data !== "object" || !("ok" in data) || data.ok !== true || !("result" in data)) {
      throw new Error();
    }
    return data.result as Result;
  } catch {
    // Fetch errors can include the credential-bearing URL. Never expose their cause or upstream body.
    throw new Error("Telegram API request failed.");
  }
}

export function sendTelegramMessage(chatId: number, text: string) {
  return telegramRequest<TelegramMessage>("sendMessage", { chat_id: chatId, text });
}

// Read-only: this integration never registers or replaces a webhook automatically.
export function getTelegramWebhookInfo() {
  return telegramRequest<TelegramWebhookInfo>("getWebhookInfo", {});
}
