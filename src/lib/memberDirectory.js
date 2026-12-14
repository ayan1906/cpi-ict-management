export const SIX_DIGIT_ID_REGEX = /^\d{6}$/;

export function isValidSixDigitId(value) {
  return SIX_DIGIT_ID_REGEX.test(String(value || "").trim());
}

export function sanitizeSixDigitInput(value) {
  return String(value || "")
    .replace(/\D/g, "")
    .slice(0, 6);
}

export function collectDirectoryEntries(committeeMembers = [], members = []) {
  const entries = [];

  for (const item of committeeMembers) {
    entries.push({
      id: item.id,
      name: String(item.name || "").trim(),
      clubId: String(item.memberId || "").trim(),
      designation: item.designation || "Committee",
      group: "Committee",
    });
  }

  for (const item of members) {
    entries.push({
      id: item.id,
      name: String(item.name || "").trim(),
      clubId: String(item.studentId || "").trim(),
      designation: item.designation || "Member",
      group: "Member",
    });
  }

  return entries;
}

export function generateUniqueSixDigitId(entries = []) {
  const used = new Set(
    entries.map((entry) => String(entry.clubId || "").trim()).filter(Boolean)
  );

  for (let attempt = 0; attempt < 100; attempt += 1) {
    const candidate = String(Math.floor(100000 + Math.random() * 900000));
    if (!used.has(candidate)) {
      return candidate;
    }
  }

  for (let code = 100000; code <= 999999; code += 1) {
    const candidate = String(code);
    if (!used.has(candidate)) {
      return candidate;
    }
  }

  return "";
}

export function findDirectoryIdForAssignee(assignee, entries = []) {
  const raw = String(assignee || "").trim();
  if (!raw) return "";

  const embeddedIdMatch = raw.match(/\b(\d{6})\b/);
  if (embeddedIdMatch) {
    const matchedById = entries.find(
      (entry) => entry.clubId === embeddedIdMatch[1]
    );
    if (matchedById) return matchedById.clubId;
  }

  const normalized = raw.toLowerCase();
  const matchedByName = entries.find(
    (entry) => entry.clubId && entry.name.toLowerCase() === normalized
  );
  return matchedByName ? matchedByName.clubId : "";
}
