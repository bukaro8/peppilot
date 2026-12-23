"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { withSuccessCelebration } from "@/lib/mascot/success-celebration";

import { syringeUnitsToMl, mlToSyringeUnits } from "@/lib/injection/volume";
import { requireActor } from "@/lib/auth/session";
import {
  createInjectionRecord,
  createAsNeededInjectionRecord,
  InjectionRecordError,
  type InjectionRecordInput,
  type InjectionStatus,
  updateInjectionRecord,
} from "@/lib/injection/service";

export type InjectionActionState = {
  message?: string;
  status: "error" | "idle";
};

function inputFromForm(formData: FormData): InjectionRecordInput {
  let actualVolumeMl = String(formData.get("actualVolumeMl") ?? "").trim();
  try {
    if (formData.get("volumeUnit") === "u100") {
      const units = String(formData.get("syringeUnits") ?? "").trim();
      actualVolumeMl = units ? syringeUnitsToMl(units) : "";
    } else if (formData.get("volumeUnit") === "ml" && actualVolumeMl) {
      mlToSyringeUnits(actualVolumeMl);
    }
  } catch (error) {
    throw new InjectionRecordError(error instanceof Error ? error.message : "Enter a valid injection volume.", "invalid");
  }
  return {
    actualDate: String(formData.get("actualDate") ?? ""),
    actualDoseAmount: String(formData.get("actualDoseAmount") ?? ""),
    actualDoseUnit: String(formData.get("actualDoseUnit") ?? ""),
    actualTime: String(formData.get("actualTime") ?? ""),
    actualVolumeMl,
    injectionSiteId: String(
      formData.get("injectionSiteId") ?? "",
    ) as InjectionRecordInput["injectionSiteId"],
    notes: String(formData.get("notes") ?? ""),
    status: String(formData.get("status") ?? "") as InjectionStatus,
  };
}

export async function createAsNeededInjectionRecordAction(
  cycleId: string,
  _previous: InjectionActionState,
  formData: FormData,
): Promise<InjectionActionState> {
  const actor = await requireActor();
  try {
    const result = await createAsNeededInjectionRecord(
      actor,
      cycleId,
      inputFromForm(formData),
    );
    revalidatePath(`/cycles/${cycleId}`);
    revalidatePath("/injections");
    redirect(withSuccessCelebration(`/injections/${result.recordId}?created=1`, `injection:${result.recordId}`));
  } catch (error) {
    return actionError(error);
  }
}

function actionError(error: unknown): InjectionActionState {
  if (error instanceof InjectionRecordError)
    return { message: error.message, status: "error" };
  throw error;
}

export async function createInjectionRecordAction(
  occurrenceId: string,
  _previous: InjectionActionState,
  formData: FormData,
): Promise<InjectionActionState> {
  const actor = await requireActor();
  try {
    const result = await createInjectionRecord(
      actor,
      occurrenceId,
      inputFromForm(formData),
    );
    revalidatePath("/dashboard");
    revalidatePath("/cycles");
    revalidatePath("/calendar/week");
    revalidatePath("/calendar/month");
    revalidatePath("/injections");
    if (formData.get("returnTo") === "dashboard") {
      const href = `/dashboard?date=${encodeURIComponent(String(formData.get("dashboardDate") ?? ""))}`;
      redirect(formData.get("status") === "completed" ? withSuccessCelebration(`${href}&recorded=Injection`, `injection:${result.recordId}`) : href);
    }
    const href = `/injections/${result.recordId}?created=1`;
    redirect(formData.get("status") === "completed" ? withSuccessCelebration(href, `injection:${result.recordId}`) : href);
  } catch (error) {
    return actionError(error);
  }
}

export async function createQuickInjectionRecordAction(
  _previous: InjectionActionState,
  formData: FormData,
): Promise<InjectionActionState> {
  const actor = await requireActor();
  const occurrenceId = String(formData.get("occurrenceId") ?? "");
  const peptideName = String(formData.get("peptideName") ?? "Injection").slice(
    0,
    100,
  );
  const dashboardDate = String(formData.get("dashboardDate") ?? "");
  try {
    let result: { recordId: string };
    const asNeededCycleId = String(formData.get("asNeededCycleId") ?? "");
    if (asNeededCycleId) {
      const scheduleStepId = String(formData.get("asNeededStepId") ?? "");
      const requestId = String(formData.get("asNeededRequestId") ?? "");
      if (occurrenceId || !scheduleStepId || !requestId) throw new InjectionRecordError("Refresh Quick Log and select a protocol.", "invalid");
      result = await createAsNeededInjectionRecord(actor, asNeededCycleId, inputFromForm(formData), { scheduleStepId, requestId });
      revalidatePath(`/cycles/${asNeededCycleId}`);
    } else {
      result = await createInjectionRecord(actor, occurrenceId, inputFromForm(formData));
    }
    revalidatePath("/dashboard");
    revalidatePath("/cycles");
    revalidatePath("/calendar/week");
    revalidatePath("/calendar/month");
    revalidatePath("/injections");
    if (formData.get("returnTo") === "dashboard") {
      redirect(withSuccessCelebration(`/dashboard?date=${encodeURIComponent(dashboardDate)}&recorded=${encodeURIComponent(peptideName)}`, `injection:${result.recordId}`));
    }
    redirect(
      withSuccessCelebration(`/injections?date=${encodeURIComponent(dashboardDate)}&recorded=${encodeURIComponent(peptideName)}#site-dashboard`, `injection:${result.recordId}`),
    );
  } catch (error) {
    return actionError(error);
  }
}

export async function updateInjectionRecordAction(
  recordId: string,
  _previous: InjectionActionState,
  formData: FormData,
): Promise<InjectionActionState> {
  const actor = await requireActor();
  try {
    await updateInjectionRecord(actor, recordId, inputFromForm(formData));
    revalidatePath("/dashboard");
    revalidatePath("/cycles");
    revalidatePath("/calendar/week");
    revalidatePath("/calendar/month");
    revalidatePath("/injections");
    redirect(`/injections/${recordId}?saved=1`);
  } catch (error) {
    return actionError(error);
  }
}
