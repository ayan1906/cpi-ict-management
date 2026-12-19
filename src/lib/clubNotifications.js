import { pushClubNotification } from "../store/slices/notificationsSlice";

let activeBroadcastChannel = null;

export function registerNotificationChannel(channel) {
  activeBroadcastChannel = channel || null;
}

export function resolveActorNameFromState(state) {
  const profile = state?.auth?.profile;
  const user = state?.auth?.user;
  return (
    profile?.fullName ||
    user?.fullName ||
    profile?.email ||
    user?.email ||
    "Team Member"
  );
}

const formatBdt = (amount) =>
  `৳${Math.round(Number(amount) || 0).toLocaleString("en-US")}`;

export function buildTaskNotification(task, actorName = "") {
  const id = task.id;
  const title = task.title || "Untitled Task";
  const assignedTo = task.assigned_to ?? task.assignedTo ?? "";
  const priority = task.priority || "Medium";
  const dueDate = task.due_date ?? task.dueDate ?? "";

  const metaParts = [];
  if (assignedTo) metaParts.push(`Assigned: ${assignedTo}`);
  if (dueDate) metaParts.push(`Due: ${dueDate}`);

  return {
    id: `task:${id}`,
    dedupeKey: `task:${id}`,
    kind: "task",
    badge: "New Task Added",
    title,
    subtitle: metaParts.join(" · ") || "New club task created",
    priority,
    amount: null,
    actorName,
    linkTo: "/tasks",
    createdAt: task.created_at ?? task.createdAt ?? new Date().toISOString(),
  };
}

export function buildDonorNotification(donor, actorName = "") {
  const id = donor.id;
  const amount = Math.max(0, Number(donor.amount) || 0);
  const name = donor.name || "Donor";
  const month = donor.month || "";
  const note = donor.note || "";

  const metaParts = [];
  if (month) metaParts.push(`Month: ${month}`);
  if (note) metaParts.push(note);

  return {
    id: `donor:${id}`,
    dedupeKey: `donor:${id}`,
    kind: "money",
    badge: "Donation Added",
    title: `${formatBdt(amount)} from ${name}`,
    subtitle: metaParts.join(" · ") || "Monthly donation recorded",
    priority: "",
    amount,
    actorName,
    linkTo: "/monthly-donation",
    createdAt: donor.created_at ?? donor.createdAt ?? new Date().toISOString(),
  };
}

export function buildIncomeNotification(income, actorName = "") {
  const id = income.id;
  const amount = Math.max(0, Number(income.amount) || 0);
  const titleText =
    income.title || income.description || income.category || "Club Income";
  const party = income.party || "";
  const category = income.category || "Income";

  const metaParts = [category];
  if (party) metaParts.push(`From: ${party}`);

  return {
    id: `finance_income:${id}`,
    dedupeKey: `finance_income:${id}`,
    kind: "money",
    badge: "Taka Added",
    title: `${formatBdt(amount)} · ${titleText}`,
    subtitle: metaParts.join(" · "),
    priority: "",
    amount,
    actorName,
    linkTo: "/finance",
    createdAt:
      income.created_at ?? income.createdAt ?? new Date().toISOString(),
  };
}

export function buildCourseFeeNotification(
  feeRow,
  actorName = "",
  overrideAmount = null
) {
  const id = feeRow.id;
  const totalPaid = Math.max(
    0,
    Number(feeRow.amount_paid ?? feeRow.amountPaid) || 0
  );
  const amount =
    overrideAmount !== null ? Math.max(0, Number(overrideAmount) || 0) : totalPaid;
  const studentName = feeRow.student_name ?? feeRow.studentName ?? "Student";
  const courseName = feeRow.course_name ?? feeRow.courseName ?? "Course";

  return {
    id: `course_fee:${id}:${Math.round(totalPaid)}`,
    dedupeKey: `course_fee:${id}:${Math.round(totalPaid)}`,
    kind: "money",
    badge: "Course Fee Received",
    title: `${formatBdt(amount)} from ${studentName}`,
    subtitle: `Course: ${courseName}`,
    priority: "",
    amount,
    actorName,
    linkTo: "/course-fees",
    createdAt:
      feeRow.created_at ?? feeRow.createdAt ?? new Date().toISOString(),
  };
}

export function dispatchAndBroadcastNotification(dispatch, payload) {
  if (!payload) return;
  dispatch(pushClubNotification(payload));

  if (activeBroadcastChannel) {
    try {
      activeBroadcastChannel.send({
        type: "broadcast",
        event: "club_alert",
        payload,
      });
    } catch {
      // Non-blocking broadcast; postgres_changes fallback still delivers
    }
  }
}
