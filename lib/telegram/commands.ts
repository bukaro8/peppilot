import "server-only";

export function getTelegramCommandReply(text: string) {
  const command = /^\/(start|help)(?:@[A-Za-z0-9_]+)?(?:\s|$)/.exec(text)?.[1];

  if (command === "start") {
    return "Hello! I’m PepPilot Assistant, your companion for PepPilot.\n\nThis bot is getting ready to support your tracking journey. Use /help to see what’s planned.\n\nOpen PepPilot: https://protocols.weightpilot.uk";
  }

  if (command === "help") {
    return "PepPilot Assistant\n\nAvailable now:\n/start — Meet PepPilot Assistant\n/help — See this guide\n\nPlanned for future updates:\n• Signing in to PepPilot\n• Injection reminders\n• Journal check-ins\n\nThese features are not enabled yet. Continue using PepPilot at https://protocols.weightpilot.uk.";
  }

  return undefined;
}
