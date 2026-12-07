import { logAuditEvent } from "./auditLogger";
import { requireSupabase } from "./supabaseClient";

export async function fetchTableRows(
  table,
  { orderBy = "created_at", ascending = false, limit } = {}
) {
  const client = requireSupabase();
  let query = client
    .from(table)
    .select("*")
    .order(orderBy, { ascending });

  if (typeof limit === "number" && limit > 0) {
    query = query.limit(limit);
  }

  const { data, error } = await query;

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function insertTableRow(table, payload, { skipAudit = false } = {}) {
  const client = requireSupabase();
  const { data, error } = await client
    .from(table)
    .insert(payload)
    .select()
    .single();

  if (error) throw new Error(error.message);

  if (!skipAudit && data) {
    await logAuditEvent({
      action: "create",
      entityType: table,
      entityId: data.id,
      newData: data,
    });
  }

  return data;
}

export async function updateTableRow(
  table,
  id,
  payload,
  { skipAudit = false } = {}
) {
  const client = requireSupabase();

  let oldRow = null;
  if (!skipAudit) {
    const { data: existing } = await client
      .from(table)
      .select("*")
      .eq("id", id)
      .maybeSingle();
    oldRow = existing ?? null;
  }

  const { data, error } = await client
    .from(table)
    .update(payload)
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(error.message);

  if (!skipAudit && data) {
    await logAuditEvent({
      action: "update",
      entityType: table,
      entityId: id,
      oldData: oldRow,
      newData: data,
    });
  }

  return data;
}

export async function deleteTableRow(table, id, { skipAudit = false } = {}) {
  const client = requireSupabase();

  let oldRow = null;
  if (!skipAudit) {
    const { data: existing } = await client
      .from(table)
      .select("*")
      .eq("id", id)
      .maybeSingle();
    oldRow = existing ?? null;
  }

  const { error } = await client.from(table).delete().eq("id", id);

  if (error) throw new Error(error.message);

  if (!skipAudit) {
    await logAuditEvent({
      action: "delete",
      entityType: table,
      entityId: id,
      oldData: oldRow,
    });
  }

  return id;
}
