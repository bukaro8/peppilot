import { safeReturnPath } from "@/lib/auth/return-path";

type Handler = (request: Request) => Promise<Response>;

const verifyPath = "/api/auth/magic-link/verify";
const escape = (value: string) => value.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function page(content: string, status = 200) {
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Sign in | PepPilot</title><style>body{font-family:system-ui;background:#f6f3ff;color:#181c40;margin:0;padding:24px;min-height:85vh;display:grid;place-items:center}main{max-width:400px;background:white;padding:28px;border-radius:24px;box-shadow:0 12px 40px #241a5020}h1{font-size:26px}p{line-height:1.6}button,a{display:inline-block;background:#6236c9;color:white;padding:14px 20px;border:0;border-radius:12px;font:inherit;font-weight:600;text-decoration:none}button:focus-visible,a:focus-visible{outline:3px solid #ff9000;outline-offset:4px}</style></head><body><main><strong>PepPilot</strong>${content}</main></body></html>`, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "referrer-policy": "strict-origin",
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
    },
  });
}

function failure(message: string, status = 400) {
  return page(`<h1>Unable to sign in</h1><p>${message}</p><a href="/sign-in">Request new sign-in link</a>`, status);
}

// Only the same-origin form submission may reach Better Auth's consuming GET endpoint.
export async function handleMagicLink(request: Request, handler: Handler, origin: string) {
  const url = new URL(request.url);
  if (request.method === "GET" || request.method === "HEAD") {
    if (!url.searchParams.get("token")) return failure("This login link has expired or has already been used.");
    const fields = ["token", "callbackURL", "newUserCallbackURL"].map(name =>
      `<input type="hidden" name="${name}" value="${escape(name === "token" ? url.searchParams.get(name) ?? "" : safeReturnPath(url.searchParams.get(name) ?? undefined, "/account"))}">`
    ).join("");
    return page(`<h1>Continue to PepPilot</h1><p>Confirm below to securely sign in on this device. Your link expires after 10 minutes.</p><form method="post" action="${verifyPath}">${fields}<button type="submit">Sign in to PepPilot</button></form>`);
  }
  if (request.method !== "POST" || request.headers.get("origin") !== origin) {
    return failure("Please reopen your email link and confirm sign-in.", 403);
  }
  try {
    const form = await request.formData();
    const token = form.get("token");
    if (typeof token !== "string" || !/^[a-zA-Z0-9_-]{1,512}$/.test(token)) return failure("This login link has expired or has already been used.");
    const target = new URL(verifyPath, origin);
    target.searchParams.set("token", token);
    for (const name of ["callbackURL", "newUserCallbackURL"]) {
      target.searchParams.set(name, safeReturnPath(String(form.get(name) ?? ""), "/account"));
    }
    target.searchParams.set("errorCallbackURL", "/sign-in?error=invalid-link");
    const headers = new Headers(request.headers);
    headers.delete("content-type");
    headers.delete("content-length");
    const response = await handler(new Request(target, { headers }));
    if (response.status === 429) return failure("Too many sign-in attempts. Please wait a minute and try again.", 429);
    if (response.status >= 400) return failure("Sign-in could not be completed. Please request a fresh link.");
    // POST/Redirect/GET prevents refreshing the destination from resubmitting the token.
    return new Response(response.body, { status: response.status === 302 ? 303 : response.status, headers: response.headers });
  } catch {
    return failure("Sign-in could not be completed. Please request a fresh link.", 500);
  }
}
