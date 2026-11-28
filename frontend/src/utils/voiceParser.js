const CATEGORY_KEYWORDS = [
  { category: "Food & Dining", words: ["dinner", "lunch", "breakfast", "cafe", "coffee", "meal", "pizza", "snacks", "tea", "restaurant", "mess", "canteen"] },
  { category: "Groceries", words: ["grocery", "groceries", "milk", "vegetables", "fruits", "bigbasket", "blinkit", "zepto", "ration"] },
  { category: "Rent & Hostel", words: ["rent", "hostel", "deposit", "room", "maintenance", "pg"] },
  { category: "Utilities & WiFi", words: ["wifi", "internet", "electricity", "water", "bill", "gas", "recharge", "broadband"] },
  { category: "Travel & Transport", words: ["cab", "uber", "ola", "auto", "bus", "train", "flight", "ticket", "petrol", "fuel", "trip", "taxi"] },
  { category: "Entertainment", words: ["movie", "cinema", "bowling", "game", "concert", "outing"] },
  { category: "Medical", words: ["medicine", "pharmacy", "doctor", "hospital", "medical"] },
  { category: "Shopping", words: ["shopping", "amazon", "flipkart", "clothes", "supplies"] },
];

const WORD_NUMBERS = {
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
};

/**
 * Parse natural language expense text (from voice transcript or quick entry)
 * into structured draft fields for user confirmation.
 */
export function parseExpenseTranscript(text, today = new Date()) {
  const raw = (text || "").trim();
  const lower = raw.toLowerCase();

  // Amount extraction
  let amount = "";
  const amountMatch = lower.match(/(?:₹|rs\.?|inr|paid|spent|for)?\s*(\d+(?:\.\d{1,2})?)\s*(?:rupees|rs|inr|bucks)?/i);
  if (amountMatch) {
    amount = Number(amountMatch[1]).toFixed(2);
  }

  // Date extraction ("yesterday" or "today")
  const d = new Date(today);
  if (lower.includes("yesterday")) {
    d.setDate(d.getDate() - 1);
  }
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const expense_date = `${yyyy}-${mm}-${dd}`;

  // Category detection
  let category = "Other";
  for (const entry of CATEGORY_KEYWORDS) {
    if (entry.words.some((w) => lower.includes(w))) {
      category = entry.category;
      break;
    }
  }

  // Participant count hint ("for four friends", "among 3 people")
  let participantCountHint = null;
  const countMatch = lower.match(/(?:for|among|with|between)\s+(\d+|two|three|four|five|six|seven|eight|nine|ten)\s+(?:friends|people|members|roommates|us)/i);
  if (countMatch) {
    const token = countMatch[1].toLowerCase();
    participantCountHint = WORD_NUMBERS[token] || Number(token) || null;
  }

  // Title heuristic
  let title = raw
    .replace(/\b(yesterday|today|i paid|paid|spent|rupees|rs\.?|inr)\b/gi, "")
    .replace(/\b\d+(?:\.\d{1,2})?\b/g, "")
    .replace(/\b(for|among|with|between)\s+(?:\d+|two|three|four|five|six|seven|eight|nine|ten)\s+(?:friends|people|members|roommates|us)\b/gi, "")
    .replace(/\bfor\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  if (title.length < 2) {
    title = category !== "Other" ? category : "Shared Expense";
  } else {
    title = title.charAt(0).toUpperCase() + title.slice(1, 80);
  }

  return {
    title,
    amount,
    category,
    expense_date,
    participantCountHint,
    description: raw,
  };
}
