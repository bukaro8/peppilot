import { toNextJsHandler } from "better-auth/next-js";

import { handleMagicLink } from "@/lib/auth/magic-link-handler";

import { getAuth } from "@/lib/auth";

export async function GET(request: Request) {
  if (new URL(request.url).pathname.replace(/\/+$/, "") === "/api/auth/magic-link/verify") {
    return handleMagicLink(request, getAuth().handler, new URL(process.env.BETTER_AUTH_URL ?? request.url).origin);
  }
  try {
    return await toNextJsHandler(getAuth()).GET(request);
  } catch {
    return Response.redirect(new URL("/sign-in?error=authentication-failed", request.url), 302);
  }
}

export async function POST(request: Request) {
  if (new URL(request.url).pathname.replace(/\/+$/, "") === "/api/auth/magic-link/verify") {
    return handleMagicLink(request, getAuth().handler, new URL(process.env.BETTER_AUTH_URL ?? request.url).origin);
  }
  try {
    return await toNextJsHandler(getAuth()).POST(request);
  } catch {
    return Response.json({ message: "Authentication could not be completed." }, { status: 500 });
  }
}

export const HEAD = GET;
