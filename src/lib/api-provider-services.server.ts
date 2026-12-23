import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

// What the signed-in service provider offers and where, for the phone app's Services and areas screen.
export async function readServiceChoices(supabase: SupabaseClient<Database>, userId: string) {
  const [categories, chosen, areas] = await Promise.all([
    supabase.from("categories").select("id, name, parent_category_id, sort_order").eq("is_active", true).order("sort_order").order("name").limit(500),
    supabase.from("worker_categories").select("category_id").eq("worker_id", userId),
    supabase.from("service_areas").select("id, name, radius_km").eq("worker_id", userId).eq("is_home_base", false).order("created_at").limit(60),
  ]);
  if (categories.error) throw categories.error;
  if (areas.error) throw areas.error;
  const selected = new Set((chosen.data ?? []).map((c) => c.category_id));
  const nameOf = new Map(categories.data.map((c) => [c.id, c.name]));
  return {
    services: categories.data.map((c) => ({
      id: c.id,
      name: c.name,
      group: c.parent_category_id ? (nameOf.get(c.parent_category_id) ?? null) : null,
      selected: selected.has(c.id),
    })),
    areas: (areas.data ?? []).map((a) => ({ id: a.id, name: a.name, radiusKm: Number(a.radius_km) })),
  };
}
