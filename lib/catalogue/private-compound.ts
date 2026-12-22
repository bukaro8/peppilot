import "server-only";
import { parsePrivateIngredients, privateBlendTotal, storedPrivateIngredient, type PrivateCompoundDefaults } from "./private-ingredients";
import type { AuthenticatedActor } from "@/lib/auth/policy";
import { getPostgresClient } from "@/lib/db";

export class PrivateCompoundError extends Error {}

export async function createPrivateCompound(actor: AuthenticatedActor, input: { name: string; kind: string; ingredients: string }) {
  const name = input.name.trim();
  if (name.length < 2 || name.length > 100 || !["peptide", "blend"].includes(input.kind)) throw new PrivateCompoundError("Enter a compound name (2–100 characters) and valid type.");
  let ingredients;
  try { ingredients = input.kind === "blend" ? parsePrivateIngredients(input.ingredients) : []; }
  catch (error) { throw new PrivateCompoundError(error instanceof Error ? error.message : "Check the blend ingredient quantities."); }
  if (input.kind === "blend" && (ingredients.length < 2 || ingredients.length > 20 || ingredients.some((value) => !value.name || value.name.length > 100))) throw new PrivateCompoundError("Enter 2–20 blend ingredients, one per line (up to 100 characters each).");
  const id = crypto.randomUUID();
  await getPostgresClient().begin(async (sql) => {
    await sql`insert into catalogue_entry (id, slug, display_name, category, kind, owner_user_id) values (${id}, ${`private-${id}`}, ${name}, 'metabolic_wellness', ${input.kind}, ${actor.userId})`;
    if (input.kind === "blend") for (const [position, ingredient] of ingredients.entries()) await sql`insert into catalogue_entry_ingredient (catalogue_entry_id, ingredient_slug, display_name, composition, position) values (${id}, ${`ingredient-${position + 1}`}, ${ingredient.name}, ${ingredient.dose_amount ? `${ingredient.dose_amount} ${ingredient.dose_unit}` : null}, ${position + 1})`;
  });
  return { id };
}


export async function getPrivateCompoundDefaults(actor: AuthenticatedActor) {
  const rows = await getPostgresClient()<{
    id: string; displayName: string; kind: string; ingredientName: string | null; composition: string | null;
  }[]>`
    select catalogue.id, catalogue.display_name as "displayName", catalogue.kind,
      ingredient.display_name as "ingredientName", ingredient.composition
    from catalogue_entry catalogue
    left join catalogue_entry_ingredient ingredient on ingredient.catalogue_entry_id = catalogue.id
    where catalogue.owner_user_id = ${actor.userId} and catalogue.is_active = true
    order by catalogue.id, ingredient.position
  `;
  const defaults: Record<string, PrivateCompoundDefaults> = {};
  for (const row of rows) {
    const compound = defaults[row.id] ??= { displayName: row.displayName, kind: row.kind, ingredients: [], doseAmount: "", doseUnit: "mg" };
    if (row.ingredientName) compound.ingredients.push(storedPrivateIngredient(row.ingredientName, row.composition));
  }
  for (const compound of Object.values(defaults)) {
    const total = privateBlendTotal(compound.ingredients);
    if (total) Object.assign(compound, total);
  }
  return defaults;
}
