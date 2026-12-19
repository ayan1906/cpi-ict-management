import { supabase } from "./supabaseClient";

let currentActor = {
  id: null,
  name: "System",
  email: "",
  avatar: "",
  role: "",
};

export function setAuditActor(profile) {
  if (!profile) {
    currentActor = {
      id: null,
      name: "System",
      email: "",
      avatar: "",
      role: "",
    };
    return;
  }

  currentActor = {
    id: profile.id || null,
    name: profile.fullName || profile.email || "User",
    email: profile.email || "",
    avatar: profile.avatarUrl || "",
    role: profile.role || "",
  };
}

export const ENTITY_META = {
  donors: {
    module: "Monthly Donation",
    getLabel: (row) =>
      row?.name
        ? `${row.name}${row.amount ? ` (৳${Number(row.amount).toLocaleString("en-US")})` : ""}`
        : "Donor",
  },
  committee_members: {
    module: "Committee",
    getLabel: (row) =>
      row?.name ? `${row.name}${row.role ? ` (${row.role})` : ""}` : "Committee Member",
  },
  members: {
    module: "Members",
    getLabel: (row) =>
      row?.name
        ? `${row.name}${row.student_id ? ` (${row.student_id})` : ""}`
        : "Member",
  },
  activities: {
    module: "Activities",
    getLabel: (row) => row?.title || "Activity",
  },
  tasks: {
    module: "Tasks",
    getLabel: (row) => row?.title || "Task",
  },
  finance_incomes: {
    module: "Finance (Income)",
    getLabel: (row) =>
      row?.title || row?.category
        ? `${row.title || row.category}${row.amount ? ` (৳${Number(row.amount).toLocaleString("en-US")})` : ""}`
        : "Income Entry",
  },
  finance_expenses: {
    module: "Finance (Expense)",
    getLabel: (row) =>
      row?.title || row?.category
        ? `${row.title || row.category}${row.amount ? ` (৳${Number(row.amount).toLocaleString("en-US")})` : ""}`
        : "Expense Entry",
  },
  meetings: {
    module: "Meetings",
    getLabel: (row) => row?.agenda || row?.meeting_type || "Meeting",
  },
  courses: {
    module: "Courses",
    getLabel: (row) => row?.course_name || "Course",
  },
  course_fees: {
    module: "Course Fees",
    getLabel: (row) =>
      row?.student_name
        ? `${row.student_name}${row.course_name ? ` - ${row.course_name}` : ""}`
        : "Course Fee",
  },
  attendance: {
    module: "Attendance",
    getLabel: (row) =>
      row?.member_name
        ? `${row.member_name}${row.status ? ` (${row.status})` : ""}`
        : "Attendance",
  },
  club_settings: {
    module: "Club Settings",
    getLabel: (row) => row?.club_name || "Club Profile",
  },
  trainers: {
    module: "Trainers",
    getLabel: (row) =>
      row?.name
        ? `${row.name}${row.specialty ? ` (${row.specialty})` : ""}`
        : "Trainer",
  },
  assets: {
    module: "Assets",
    getLabel: (row) =>
      row?.name
        ? `${row.name}${row.asset_code ? ` [${row.asset_code}]` : ""}`
        : "Asset",
  },
  user_profiles: {
    module: "Admin Access",
    getLabel: (row) => row?.full_name || row?.email || "User",
  },
  access_invites: {
    module: "Access Invite",
    getLabel: (row) => row?.email || "Invite",
  },
};

const IGNORED_DIFF_FIELDS = new Set([
  "id",
  "created_at",
  "updated_at",
  "last_sign_in_at",
  "avatar_url",
]);

const formatFieldLabel = (key) =>
  String(key)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());

const normalizeCompareValue = (val) => {
  if (val === null || val === undefined) return "";
  if (typeof val === "boolean") return val ? "Yes" : "No";
  if (typeof val === "object") return JSON.stringify(val);
  return String(val).trim();
};

export function computeRowChanges(oldData, newData) {
  if (!oldData || !newData) return [];
  const keys = new Set([
    ...Object.keys(oldData || {}),
    ...Object.keys(newData || {}),
  ]);
  const diffs = [];

  for (const key of keys) {
    if (IGNORED_DIFF_FIELDS.has(key)) continue;
    const prevVal = normalizeCompareValue(oldData[key]);
    const nextVal = normalizeCompareValue(newData[key]);
    if (prevVal !== nextVal) {
      diffs.push({
        field: key,
        label: formatFieldLabel(key),
        from: prevVal || "—",
        to: nextVal || "—",
      });
    }
  }

  return diffs;
}

async function resolveActor() {
  if (currentActor.id) return currentActor;
  if (!supabase) return currentActor;

  try {
    const { data } = await supabase.auth.getSession();
    const user = data?.session?.user;
    if (user) {
      return {
        id: user.id,
        name:
          user.user_metadata?.full_name ||
          user.user_metadata?.name ||
          user.email?.split("@")[0] ||
          "User",
        email: user.email || "",
        avatar:
          user.user_metadata?.avatar_url || user.user_metadata?.picture || "",
        role: currentActor.role || "",
      };
    }
  } catch {
    // fallback to system actor
  }
  return currentActor;
}

export async function logAuditEvent({
  action,
  entityType,
  entityId = "",
  entityLabel,
  summary,
  oldData = null,
  newData = null,
  changes,
}) {
  if (!supabase || entityType === "audit_logs") return;

  try {
    const actor = await resolveActor();
    const meta = ENTITY_META[entityType] || {
      module: formatFieldLabel(entityType),
      getLabel: (row) => row?.title || row?.name || row?.email || "Record",
    };

    const resolvedLabel =
      entityLabel || meta.getLabel(newData || oldData || {});
    const resolvedChanges =
      Array.isArray(changes) && changes.length > 0
        ? changes
        : action === "update" || action === "settings_update" || action === "access_change"
          ? computeRowChanges(oldData, newData)
          : [];

    let resolvedSummary = summary;
    if (!resolvedSummary) {
      if (action === "create") {
        resolvedSummary = `Added "${resolvedLabel}" in ${meta.module}`;
      } else if (action === "delete") {
        resolvedSummary = `Deleted "${resolvedLabel}" from ${meta.module}`;
      } else if (action === "login") {
        resolvedSummary = `Signed in with email (${actor.email || resolvedLabel})`;
      } else if (action === "settings_update") {
        const changedNames = resolvedChanges.map((c) => c.label).join(", ");
        resolvedSummary = changedNames
          ? `Updated Club Settings (${changedNames})`
          : `Updated Club Settings`;
      } else if (action === "access_change") {
        resolvedSummary = `Updated access for "${resolvedLabel}"`;
      } else {
        const changedNames = resolvedChanges.map((c) => c.label).join(", ");
        resolvedSummary = changedNames
          ? `Updated "${resolvedLabel}" in ${meta.module} (${changedNames})`
          : `Updated "${resolvedLabel}" in ${meta.module}`;
      }
    }

    await supabase.from("audit_logs").insert({
      user_id: actor.id,
      user_name: actor.name || actor.email || "User",
      user_email: actor.email || "",
      user_avatar: actor.avatar || "",
      user_role: actor.role || "",
      action,
      entity_type: entityType,
      entity_id: String(entityId || ""),
      entity_label: String(resolvedLabel || ""),
      summary: resolvedSummary,
      changes: resolvedChanges,
      old_data: oldData,
      new_data: newData,
    });
  } catch (err) {
    // Non-blocking audit logging so primary operations always succeed
    console.warn("Audit log skipped:", err?.message || err);
  }
}
