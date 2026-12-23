"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { withSuccessCelebration } from "@/lib/mascot/success-celebration";

import { requireActor } from "@/lib/auth/session";
import {
  endProtocolCycle,
  pauseProtocolCycle,
  ProtocolCycleError,
  resumeProtocolCycle,
  reviseProtocolCycleSchedule,
  startProtocolCycle,
} from "@/lib/protocol-cycle/service";
import type {
  ProtocolTemplateFrequency,
  ProtocolTemplateScheduleInput,
} from "@/lib/protocol-template/validation";

function numberValue(value: FormDataEntryValue | null) {
  return Number(String(value ?? ""));
}

function parseSchedules(formData: FormData): ProtocolTemplateScheduleInput[] {
  const scheduleCount = numberValue(formData.get("scheduleCount"));
  return Array.from(
    { length: Number.isInteger(scheduleCount) ? scheduleCount : 0 },
    (_, index) => {
      const prefix = `schedule.${index}`;
      const intervalValue = String(formData.get(`${prefix}.intervalDays`) ?? "").trim();
      const timeValue = String(formData.get(`${prefix}.timeOfDay`) ?? "").trim();
      const endValue = String(formData.get(`${prefix}.endDay`) ?? "").trim();
      return {
        catalogueEntryId: String(formData.get(`${prefix}.catalogueEntryId`) ?? ""),
        daysOfWeek: String(formData.get(`${prefix}.daysOfWeek`) ?? "")
          .split(",")
          .map((value) => value.trim())
          .filter(Boolean)
          .map(Number),
        doseAmount: String(formData.get(`${prefix}.doseAmount`) ?? ""),
        doseUnit: String(formData.get(`${prefix}.doseUnit`) ?? ""),
        endDay: endValue ? Number(endValue) : null,
        frequency: String(
          formData.get(`${prefix}.frequency`) ?? "",
        ) as ProtocolTemplateFrequency,
        intervalDays: intervalValue ? Number(intervalValue) : null,
        startDay: numberValue(formData.get(`${prefix}.startDay`)),
        timeOfDay: timeValue || null,
        administrationsPerDay: numberValue(formData.get(`${prefix}.administrationsPerDay`)) || 1,
        doseBasis: String(formData.get(`${prefix}.doseBasis`) ?? "single_compound_mass"),
        ingredientDoses: JSON.parse(String(formData.get(`${prefix}.ingredientDoses`) ?? "[]")) as unknown[],
        route: String(formData.get(`${prefix}.route`) ?? "") || null,
        timesOfDay: JSON.parse(String(formData.get(`${prefix}.timesOfDay`) ?? "[]")) as string[],
      };
    },
  );
}

function errorMessage(error: unknown) {
  if (error instanceof ProtocolCycleError) return error.message;
  throw error;
}

export async function startProtocolCycleAction(formData: FormData) {
  const actor = await requireActor();
  const protocolId = String(formData.get("protocolId") ?? "");
  const startDate = String(formData.get("startDate") ?? "");
  const onboarding = formData.get("onboarding") === "1";
  let result;
  try {
    result = await startProtocolCycle(actor, {
      protocolId,
      startDate,
      preparation: {
        vialStrengthMg: String(formData.get("vialStrengthMg") ?? "").trim(),
        diluentVolumeMl: String(formData.get("diluentVolumeMl") ?? "").trim(),
        syringeUnitsPerMl: String(formData.get("syringeUnitsPerMl") ?? "").trim(),
        ingredientProportions: String(formData.get("ingredientProportions") ?? "").trim(),
      },
    });
  } catch (error) {
    redirect(`/cycles/new?protocolId=${encodeURIComponent(protocolId)}${onboarding ? "&onboarding=1" : ""}&error=${encodeURIComponent(errorMessage(error))}`);
  }
  revalidatePath("/cycles");
  revalidatePath("/onboarding/cycles");
  if (onboarding) redirect(withSuccessCelebration("/onboarding/cycles?started=1", `cycle:${result.cycleId}`));
  redirect(withSuccessCelebration(`/cycles/${result.cycleId}?created=1`, `cycle:${result.cycleId}`));
}

export async function pauseProtocolCycleAction(formData: FormData) {
  const actor = await requireActor();
  const cycleId = String(formData.get("cycleId") ?? "");
  try {
    await pauseProtocolCycle(actor, cycleId, String(formData.get("date") ?? ""));
  } catch (error) {
    redirect(`/cycles/${cycleId}?error=${encodeURIComponent(errorMessage(error))}`);
  }
  revalidatePath("/cycles");
  redirect(`/cycles/${cycleId}?paused=1`);
}

export async function resumeProtocolCycleAction(formData: FormData) {
  const actor = await requireActor();
  const cycleId = String(formData.get("cycleId") ?? "");
  try {
    await resumeProtocolCycle(actor, cycleId, String(formData.get("date") ?? ""));
  } catch (error) {
    redirect(`/cycles/${cycleId}?error=${encodeURIComponent(errorMessage(error))}`);
  }
  revalidatePath("/cycles");
  redirect(`/cycles/${cycleId}?resumed=1`);
}

async function endCycleAction(formData: FormData, status: "completed" | "cancelled") {
  const actor = await requireActor();
  const cycleId = String(formData.get("cycleId") ?? "");
  try {
    await endProtocolCycle(actor, cycleId, status, String(formData.get("date") ?? ""));
  } catch (error) {
    redirect(`/cycles/${cycleId}?error=${encodeURIComponent(errorMessage(error))}`);
  }
  revalidatePath("/cycles");
  redirect(`/cycles/${cycleId}?ended=1`);
}

export async function completeProtocolCycleAction(formData: FormData) {
  return endCycleAction(formData, "completed");
}

export async function cancelProtocolCycleAction(formData: FormData) {
  return endCycleAction(formData, "cancelled");
}

export async function reviseProtocolCycleScheduleAction(
  cycleId: string,
  formData: FormData,
) {
  const actor = await requireActor();
  try {
    await reviseProtocolCycleSchedule(
      actor,
      cycleId,
      String(formData.get("effectiveFrom") ?? ""),
      parseSchedules(formData),
      { makeOngoing: formData.get("makeOngoing") === "1" },
    );
  } catch (error) {
    redirect(`/cycles/${cycleId}/schedule?${formData.get("makeOngoing") === "1" ? "ongoing=1&" : ""}error=${encodeURIComponent(errorMessage(error))}`);
  }
  revalidatePath(`/cycles/${cycleId}`);
  revalidatePath("/cycles");
  revalidatePath("/calendar/week");
  revalidatePath("/calendar/month");
  revalidatePath("/dashboard");
  revalidatePath("/injections");
  redirect(`/cycles/${cycleId}?revised=1`);
}
