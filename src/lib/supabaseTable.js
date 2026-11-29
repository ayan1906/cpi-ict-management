import { requireSupabase } from "./supabaseClient";

export async function fetchTableRows(
  table,
  { orderBy = "created_at", ascending = false } = {}
) {
  const client = requireSupabase();
  const { data, error } = await client
    .from(table)
    .select("*")
    .order(orderBy, { ascending });

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function insertTableRow(table, payload) {
  const client = requireSupabase();
  const { data, error } = await client
    .from(table)
    .insert(payload)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function updateTableRow(table, id, payload) {
  const client = requireSupabase();
  const { data, error } = await client
    .from(table)
    .update(payload)
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function deleteTableRow(table, id) {
  const client = requireSupabase();
  const { error } = await client.from(table).delete().eq("id", id);

  if (error) throw new Error(error.message);
  return id;
}
