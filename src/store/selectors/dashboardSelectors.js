import { createSelector } from "@reduxjs/toolkit";
import { selectActivities } from "../slices/activitiesSlice";
import { selectAttendance } from "../slices/attendanceSlice";
import { selectCommitteeMembers } from "../slices/committeeSlice";
import { selectCourseFees } from "../slices/courseFeesSlice";
import { selectCourses } from "../slices/coursesSlice";
import { selectDonors } from "../slices/donationsSlice";
import { selectExpenses, selectIncomes } from "../slices/financeSlice";
import { selectMeetings } from "../slices/meetingsSlice";
import { selectMembers } from "../slices/membersSlice";
import { selectTasks } from "../slices/tasksSlice";
import { selectTrainers } from "../slices/trainersSlice";
import { selectAssets } from "../slices/assetsSlice";

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const isSameLocalDay = (isoOrDate, referenceDate) => {
  if (!isoOrDate) return false;
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return false;
  return (
    d.getFullYear() === referenceDate.getFullYear() &&
    d.getMonth() === referenceDate.getMonth() &&
    d.getDate() === referenceDate.getDate()
  );
};

const getRolling12Months = (referenceDate) => {
  const months = [];
  for (let offset = 11; offset >= 0; offset -= 1) {
    const d = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth() - offset,
      1
    );
    months.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: MONTH_NAMES[d.getMonth()],
      amount: 0,
    });
  }
  return months;
};

export const selectMonthlyDonationSummary = createSelector(
  [selectDonors],
  (donors) => {
    const now = new Date();
    const currentMonthKey = `${now.getFullYear()}-${String(
      now.getMonth() + 1
    ).padStart(2, "0")}`;

    let totalAmount = 0;
    let thisMonthAmount = 0;

    for (const donor of donors) {
      const amt = Number(donor.amount) || 0;
      totalAmount += amt;
      if (donor.month === currentMonthKey) {
        thisMonthAmount += amt;
      }
    }

    return {
      donors,
      totalDonors: donors.length,
      totalAmount,
      thisMonthAmount,
    };
  }
);

const formatDonorMonth = (monthKey) => {
  if (!monthKey) return "";
  const [yearStr, monthStr] = String(monthKey).split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!year || !month) return monthKey;
  return new Date(year, month - 1, 1).toLocaleString("en-US", {
    month: "short",
    year: "numeric",
  });
};

export const selectFinanceLedger = createSelector(
  [selectIncomes, selectExpenses, selectDonors, selectCourseFees],
  (incomes, expenses, donors, courseFees) => {
    const linkedDonations = donors.map((donor) => {
      const monthLabel = formatDonorMonth(donor.month);
      const description = donor.note
        ? `${monthLabel} · ${donor.note}`
        : `Monthly Donation (${monthLabel})`;
      return {
        id: donor.id,
        sourceTable: "donors",
        isLinkedDonation: true,
        isLinkedCourseFee: false,
        date: donor.createdAt
          ? donor.createdAt.slice(0, 10)
          : `${donor.month}-01`,
        type: "Income",
        category: "Monthly Donation",
        description,
        amount: Number(donor.amount) || 0,
        party: donor.name,
        rawDonor: donor,
        createdAt: donor.createdAt,
      };
    });

    const linkedCourseFees = courseFees
      .filter((feeItem) => (Number(feeItem.amountPaid) || 0) > 0)
      .map((feeItem) => ({
        id: feeItem.id,
        sourceTable: "course_fees",
        isLinkedDonation: false,
        isLinkedCourseFee: true,
        date:
          feeItem.paymentDate ||
          (feeItem.createdAt ? feeItem.createdAt.slice(0, 10) : ""),
        type: "Income",
        category: "Course Fee",
        description: `${feeItem.courseName} (${feeItem.paymentStatus})`,
        amount: Number(feeItem.amountPaid) || 0,
        party: feeItem.studentName,
        rawCourseFee: feeItem,
        createdAt: feeItem.createdAt,
      }));

    const manualIncomes = incomes.map((inc) => ({
      id: inc.id,
      sourceTable: "finance_incomes",
      isLinkedDonation: false,
      isLinkedCourseFee: false,
      date: inc.date || inc.createdAt?.slice(0, 10) || "",
      type: "Income",
      category: inc.category || "Other Income",
      description: inc.description || "-",
      amount: Number(inc.amount) || 0,
      party: inc.party || "-",
      createdAt: inc.createdAt,
    }));

    const expenseEntries = expenses.map((exp) => ({
      id: exp.id,
      sourceTable: "finance_expenses",
      isLinkedDonation: false,
      isLinkedCourseFee: false,
      date: exp.date || exp.createdAt?.slice(0, 10) || "",
      type: "Expense",
      category: exp.category || "General",
      description: exp.description || "-",
      amount: Number(exp.amount) || 0,
      party: exp.party || "-",
      createdAt: exp.createdAt,
    }));

    const entries = [
      ...linkedDonations,
      ...linkedCourseFees,
      ...manualIncomes,
      ...expenseEntries,
    ].sort((a, b) => {
      const dateCmp = String(b.date || "").localeCompare(String(a.date || ""));
      if (dateCmp !== 0) return dateCmp;
      return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
    });

    const totalIncome =
      linkedDonations.reduce((s, i) => s + i.amount, 0) +
      linkedCourseFees.reduce((s, i) => s + i.amount, 0) +
      manualIncomes.reduce((s, i) => s + i.amount, 0);
    const totalExpense = expenseEntries.reduce((s, e) => s + e.amount, 0);

    return {
      entries,
      totalIncome,
      totalExpense,
      currentBalance: totalIncome - totalExpense,
    };
  }
);

export const selectDashboardMetrics = createSelector(
  [
    selectCommitteeMembers,
    selectMembers,
    selectActivities,
    selectTasks,
    selectIncomes,
    selectExpenses,
    selectDonors,
    selectMeetings,
    selectCourses,
    selectCourseFees,
    selectAttendance,
    selectTrainers,
    selectAssets,
  ],
  (
    committee,
    members,
    activities,
    tasks,
    incomes,
    expenses,
    donors,
    meetings,
    courses,
    courseFees,
    attendance,
    trainers,
    assets
  ) => {
    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );
    const sevenDaysLater = new Date(
      startOfToday.getTime() + 7 * 24 * 60 * 60 * 1000
    );

    const committeeCount = committee.length;
    const registeredMembersCount = members.length;
    const totalActivities = activities.length;
    const completedActivities = activities.filter(
      (a) => a.status === "completed"
    ).length;
    const activeActivities = activities.filter(
      (a) => a.status === "active" || a.status === "ongoing"
    ).length;
    const plannedActivities = activities.filter(
      (a) => a.status === "planned"
    ).length;

    const openTasks = tasks.filter((t) => t.status !== "completed").length;
    const inProgressTasks = tasks.filter(
      (t) => t.status === "in_progress"
    ).length;
    const completedTasks = tasks.filter((t) => t.status === "completed").length;
    const pendingTasks = tasks.filter(
      (t) => t.status !== "completed" && t.status !== "in_progress"
    ).length;

    const monthlyBuckets = getRolling12Months(now);
    const monthIndexByKey = new Map(
      monthlyBuckets.map((bucket, idx) => [bucket.key, idx])
    );

    let donorPageTotal = 0;
    for (const donor of donors) {
      const amount = Number(donor.amount) || 0;
      donorPageTotal += amount;
      const bucketIdx = monthIndexByKey.get(donor.month);
      if (bucketIdx !== undefined) {
        monthlyBuckets[bucketIdx].amount += amount;
      }
    }

    let extraDonationIncome = 0;
    let clubFeeTotal = courseFees.reduce(
      (sum, item) => sum + (Number(item.amountPaid) || 0),
      0
    );
    let otherIncomeTotal = 0;

    for (const item of incomes) {
      const amount = Number(item.amount) || 0;
      if (item.source === "donation") {
        extraDonationIncome += amount;
        const d = new Date(item.date || item.createdAt);
        if (!Number.isNaN(d.getTime())) {
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
            2,
            "0"
          )}`;
          const bucketIdx = monthIndexByKey.get(key);
          if (bucketIdx !== undefined) {
            monthlyBuckets[bucketIdx].amount += amount;
          }
        }
      } else if (item.source === "club_fee") {
        clubFeeTotal += amount;
      } else {
        otherIncomeTotal += amount;
      }
    }

    const donationTotal = donorPageTotal + extraDonationIncome;
    const totalIncome = donationTotal + clubFeeTotal + otherIncomeTotal;

    const categoryMap = new Map();
    let totalExpense = 0;
    for (const item of expenses) {
      const amount = Number(item.amount) || 0;
      totalExpense += amount;
      const cat = item.category || "General";
      categoryMap.set(cat, (categoryMap.get(cat) || 0) + amount);
    }

    const expenseByCategory = Array.from(categoryMap.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);

    const currentBalance = totalIncome - totalExpense;

    const createdToday = [
      ...committee,
      ...members,
      ...activities,
      ...tasks,
      ...incomes,
      ...expenses,
      ...donors,
      ...meetings,
      ...courses,
      ...courseFees,
      ...attendance,
      ...trainers,
      ...assets,
    ].filter((entry) => isSameLocalDay(entry.createdAt, now)).length;

    const overdueTasksCount = tasks.filter((task) => {
      if (task.status === "completed" || !task.dueDate) return false;
      const due = new Date(task.dueDate);
      return !Number.isNaN(due.getTime()) && due < startOfToday;
    }).length;

    const upcomingActivitiesCount = activities.filter((act) => {
      if (act.status === "completed" || !act.scheduledDate) return false;
      const date = new Date(act.scheduledDate);
      return (
        !Number.isNaN(date.getTime()) &&
        date >= startOfToday &&
        date <= sevenDaysLater
      );
    }).length;

    const maxMonthly = Math.max(1400, ...monthlyBuckets.map((m) => m.amount));

    const activityStatusText =
      totalActivities === 0
        ? "No active yet!"
        : `${activeActivities} Active • ${plannedActivities} Planned • ${completedActivities} Completed`;

    const tasksStatusText =
      tasks.length === 0
        ? "No data yet!"
        : `${pendingTasks} Open • ${inProgressTasks} In Progress • ${completedTasks} Done`;

    const activeTrainersCount = trainers.filter(
      (t) => t.status === "Active"
    ).length;
    const totalAssetsUnits = assets.reduce(
      (sum, a) => sum + (Number(a.quantity) || 0),
      0
    );

    return {
      committeeCount,
      registeredMembersCount,
      totalActivities,
      completedActivities,
      openTasks,
      totalIncome,
      totalExpense,
      currentBalance,
      createdToday,
      incomeSources: {
        donation: donationTotal,
        clubFee: clubFeeTotal,
        otherIncome: otherIncomeTotal,
      },
      expenseByCategory,
      monthlyDonations: monthlyBuckets,
      chartMax: maxMonthly,
      activityStatusText,
      tasksStatusText,
      overdueTasksCount,
      upcomingActivitiesCount,
      trainersCount: trainers.length,
      activeTrainersCount,
      assetsCount: assets.length,
      totalAssetsUnits,
    };
  }
);
