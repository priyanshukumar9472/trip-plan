export const EXPENSE_CATEGORIES = [
  "Food & Dining",
  "Groceries",
  "Rent & Hostel",
  "Utilities & WiFi",
  "Travel & Transport",
  "Entertainment",
  "Shopping",
  "Medical",
  "Other",
];

export const GROUP_TYPES = ["Hostel", "Trip", "Roommates", "Other"];

export const PAYMENT_METHODS = ["UPI", "Cash", "Bank Transfer", "Card", "Other"];

export function formatCurrency(value) {
  const num = Number(value || 0);
  const abs = Math.abs(num);
  const formatted = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(abs);
  return num < 0 ? `-₹${formatted}` : `₹${formatted}`;
}

export function formatDate(isoDate) {
  if (!isoDate) return "—";
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
