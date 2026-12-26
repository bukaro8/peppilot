import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { POST } from "@/app/api/telegram/webhook/route";
import { getTelegramBotToken, getTelegramWebhookInfo, getTelegramWebhookSecret, sendTelegramMessage } from "@/lib/telegram/api";

const token = "123456:test_token_for_unit_tests";
const secret = "test-webhook-secret-with-32-characters";
const fetchMock = vi.fn();

function request(update: unknown, suppliedSecret: string | null = secret) {
  return new Request("https://protocols.weightpilot.uk/api/telegram/webhook", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(suppliedSecret === null ? {} : { "X-Telegram-Bot-Api-Secret-Token": suppliedSecret }),
    },
    body: JSON.stringify(update),
  });
}

function command(text: string) {
  return { update_id: 42, message: { message_id: 8, chat: { id: 123 }, text } };
}

beforeEach(() => {
  vi.stubEnv("TELEGRAM_BOT_TOKEN", token);
  vi.stubEnv("TELEGRAM_WEBHOOK_SECRET", secret);
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(Response.json({ ok: true, result: { message_id: 9, chat: { id: 123 } } }));
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("Telegram webhook security and commands", () => {
  it.each([null, "wrong-secret", "x".repeat(secret.length)])("rejects an invalid secret (%s) before reading updates or sending messages", async (supplied) => {
    const req = request(command("/start"), supplied);
    const read = vi.spyOn(req, "json");
    expect((await POST(req)).status).toBe(401);
    expect(read).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(["TELEGRAM_BOT_TOKEN", "TELEGRAM_WEBHOOK_SECRET"])("returns unavailable when %s is missing", async (name) => {
    vi.stubEnv(name, "");
    const response = await POST(request(command("/start")));
    expect(response.status).toBe(503);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects malformed configuration without exposing values", async () => {
    vi.stubEnv("TELEGRAM_WEBHOOK_SECRET", "invalid secret!");
    const response = await POST(request(command("/start")));
    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain("invalid secret!");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(["/start", "/start onboarding", "/start@PepPilotBot"])("introduces PepPilot Assistant for %s", async (text) => {
    const response = await POST(request(command(text)));
    expect(response.status).toBe(200);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe(`https://api.telegram.org/bot${token}/sendMessage`);
    expect(JSON.parse(options.body)).toEqual({ chat_id: 123, text: expect.stringContaining("I’m PepPilot Assistant") });
    await expect(response.json()).resolves.toEqual({ ok: true });
  });

  it("explains upcoming features without pretending they are enabled", async () => {
    expect((await POST(request(command("/help")))).status).toBe(200);
    const text = JSON.parse(fetchMock.mock.calls[0][1].body).text;
    expect(text).toContain("Signing in to PepPilot");
    expect(text).toContain("Injection reminders");
    expect(text).toContain("Journal check-ins");
    expect(text).toContain("not enabled yet");
  });

  it.each([
    command("/starting"), command("hello"),
    { update_id: 43, edited_message: command("/start").message },
    { update_id: 44, callback_query: { id: "ignored" } },
    { update_id: 45, message: { chat: { id: 123 }, photo: [] } },
  ])("acknowledges unsupported updates without responding", async (update) => {
    expect((await POST(request(update))).status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([null, [], {}, { update_id: -1 }, { update_id: "42" }, { update_id: 1.5 },
    { update_id: 42, message: { text: "/start", chat: { id: "invalid" } } },
  ])("rejects invalid update data", async (update) => {
    expect((await POST(request(update))).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects malformed JSON", async () => {
    const req = new Request("https://example.test/api/telegram/webhook", {
      method: "POST", headers: { "X-Telegram-Bot-Api-Secret-Token": secret }, body: "{",
    });
    expect((await POST(req)).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("allows Telegram to retry failed deliveries without leaking error details", async () => {
    fetchMock.mockRejectedValueOnce(new Error(`Failed to fetch https://api.telegram.org/bot${token}/sendMessage`));
    const response = await POST(request(command("/start")));
    expect(response.status).toBe(503);
    const body = await response.text();
    expect(body).not.toContain(token);
    expect(body).not.toContain(secret);
    expect(body).not.toContain("chat_id");
  });
});

describe("reusable Telegram API utilities", () => {
  it("sends plain text with a timeout, without caching or following redirects", async () => {
    await expect(sendTelegramMessage(123, "Hello")).resolves.toMatchObject({ message_id: 9 });
    expect(fetchMock).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({
      method: "POST", cache: "no-store", redirect: "error", signal: expect.any(AbortSignal),
      body: JSON.stringify({ chat_id: 123, text: "Hello" }),
    }));
  });

  it("can inspect webhook configuration without changing it", async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ ok: true, result: { url: "", has_custom_certificate: false, pending_update_count: 0 } }));
    await expect(getTelegramWebhookInfo()).resolves.toMatchObject({ url: "", pending_update_count: 0 });
    expect(fetchMock).toHaveBeenCalledWith(expect.stringMatching(/\/getWebhookInfo$/), expect.objectContaining({ body: "{}" }));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    () => Response.json({ ok: false, description: token }),
    () => Response.json({ ok: true }),
    () => Response.json({ ok: false, description: token }, { status: 429 }),
    () => new Response("not json"),
  ])("sanitizes Telegram failures and malformed responses", async (response) => {
    fetchMock.mockResolvedValueOnce(response());
    await expect(sendTelegramMessage(123, "Hello")).rejects.toThrow(/^Telegram API request failed\.$/);
  });

  it("does not make requests without a token", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "");
    await expect(getTelegramWebhookInfo()).rejects.toThrow("Telegram bot is not configured.");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("validates credential formats without importing authentication or database services", () => {
    expect(getTelegramBotToken({ TELEGRAM_BOT_TOKEN: "invalid/token" })).toBeUndefined();
    expect(getTelegramWebhookSecret({ TELEGRAM_WEBHOOK_SECRET: "x".repeat(257) })).toBeUndefined();
    expect(getTelegramWebhookSecret({ TELEGRAM_WEBHOOK_SECRET: "valid_secret-123" })).toBe("valid_secret-123");
  });
});
