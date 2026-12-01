"use client";

import { useActionState } from "react";
import { updateTimezoneAction } from "@/app/account/actions";
import { Button } from "@/components/ui/button";

export function TimezoneForm({ timezone, options }: { timezone: string | null; options: string[] }) {
  const [message, action, pending] = useActionState(updateTimezoneAction, "");
  return (
    <form action={action} className="mb-8 grid max-w-md gap-3 border-b pb-6">
      <label htmlFor="account-timezone" className="text-lg font-semibold">Timezone</label>
      <select key={timezone} id="account-timezone" name="timezone" required defaultValue={timezone ?? ""}
        className="min-w-0 rounded-xl border bg-background px-3 py-2">
        <option value="" disabled>Choose your timezone</option>
        {options.map(zone => <option key={zone}>{zone}</option>)}
      </select>
      <Button type="submit" variant="outline" disabled={pending}>Save timezone</Button>
      <span role="status" className="text-sm">{message}</span>
    </form>
  );
}
