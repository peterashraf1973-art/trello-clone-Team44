// A due date is a calendar date with no time of day (rule DUE-1).
// We only look at the "YYYY-MM-DD" part so time zones cannot shift the day.
const pad = (n) => String(n).padStart(2, "0");

export const todayString = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const toDateString = (value) => (value ? String(value).slice(0, 10) : "");

// Overdue = earlier than today in the viewer's local date (rule DUE-2).
export const isOverdue = (value) => !!value && toDateString(value) < todayString();

export const formatDue = (value) => {
  const [y, m, d] = toDateString(value).split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
};