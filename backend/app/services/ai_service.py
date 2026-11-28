from collections import defaultdict
from datetime import date, timedelta
from decimal import Decimal
import logging

from flask import current_app

from app.models.expense import Expense
from app.models.expense_split import ExpenseSplit
from app.models.group_member import GroupMember
from app.services.balance_service import calculate_user_overall_balances

logger = logging.getLogger(__name__)


def _build_sanitized_financial_context(user_id):
    """
    Build strictly scoped, non-sensitive spending context for the authenticated user.
    Never includes passwords, JWTs, emails, or other users' private data.
    """
    memberships = GroupMember.query.filter_by(user_id=user_id, membership_status="active").all()
    group_ids = [m.group_id for m in memberships]
    group_names = {m.group_id: m.group.name for m in memberships if m.group}

    overall = calculate_user_overall_balances(user_id)

    today = date.today()
    ninety_days_ago = today - timedelta(days=90)

    category_totals = defaultdict(lambda: Decimal("0.00"))
    group_totals = defaultdict(lambda: Decimal("0.00"))
    monthly_totals = defaultdict(lambda: Decimal("0.00"))
    recent_expenses = []

    if group_ids:
        user_splits = (
            ExpenseSplit.query.join(Expense, ExpenseSplit.expense_id == Expense.id)
            .filter(
                ExpenseSplit.user_id == user_id,
                Expense.group_id.in_(group_ids),
                Expense.expense_date >= ninety_days_ago,
            )
            .order_by(Expense.expense_date.desc())
            .all()
        )
        for sp in user_splits:
            exp = sp.expense
            amt = Decimal(str(sp.amount))
            category_totals[exp.category] += amt
            group_totals[group_names.get(exp.group_id, f"Group {exp.group_id}")] += amt
            month_key = exp.expense_date.strftime("%Y-%m")
            monthly_totals[month_key] += amt
            if len(recent_expenses) < 15:
                recent_expenses.append(
                    {
                        "title": exp.title,
                        "category": exp.category,
                        "your_share": f"{amt:.2f}",
                        "total_bill": f"{exp.amount:.2f}",
                        "date": exp.expense_date.isoformat(),
                        "group": group_names.get(exp.group_id, "Group"),
                    }
                )

    total_90d = sum(category_totals.values(), Decimal("0.00"))
    sorted_cats = sorted(category_totals.items(), key=lambda x: -x[1])

    return {
        "net_position": {
            "total_balance": overall["total_balance"],
            "you_are_owed": overall["you_are_owed"],
            "you_owe": overall["you_owe"],
        },
        "active_group_count": len(group_ids),
        "last_90_days_your_share_total": f"{total_90d:.2f}",
        "category_breakdown": [
            {"category": cat, "amount": f"{val:.2f}"} for cat, val in sorted_cats
        ],
        "group_breakdown": [
            {"group": gname, "amount": f"{val:.2f}"}
            for gname, val in sorted(group_totals.items(), key=lambda x: -x[1])
        ],
        "monthly_breakdown": [
            {"month": m, "amount": f"{val:.2f}"} for m, val in sorted(monthly_totals.items())
        ],
        "recent_expenses": recent_expenses,
    }


def _fallback_insights(ctx):
    """Deterministic rule-based insights when Gemini API is unavailable."""
    cats = ctx["category_breakdown"]
    total = Decimal(ctx["last_90_days_your_share_total"])
    insights = []

    if total == Decimal("0.00"):
        insights.append("No shared expenses recorded in the last 90 days yet. Add your first hostel or trip expense to unlock spending insights.")
    else:
        top_cat = cats[0]
        top_amt = Decimal(top_cat["amount"])
        pct = (top_amt / total * 100).quantize(Decimal("0.1"))
        insights.append(
            f"Your highest spending category over the last 90 days is {top_cat['category']} at ₹{top_cat['amount']} ({pct}% of your ₹{total:.2f} total share)."
        )
        if len(cats) >= 2:
            insights.append(
                f"Second largest category is {cats[1]['category']} (₹{cats[1]['amount']}). Review recurring shared bills here for quick savings."
            )

    owed = Decimal(ctx["net_position"]["you_are_owed"])
    owe = Decimal(ctx["net_position"]["you_owe"])
    if owe > Decimal("0.00"):
        insights.append(f"You currently owe ₹{owe:.2f} across active groups. Use Settlement Suggestions to clear debts in minimal transfers.")
    elif owed > Decimal("0.00"):
        insights.append(f"You are owed ₹{owed:.2f} across active groups. Send a reminder or record payments once received.")
    else:
        insights.append("All your active group balances are settled at ₹0.00.")

    return {
        "ai_configured": False,
        "provider": "deterministic-fallback",
        "summary": " ".join(insights),
        "highlights": insights,
        "context_snapshot": ctx,
        "disclaimer": "Generated using local spending summaries because GEMINI_API_KEY is not configured. Financial balances are always computed deterministically.",
    }


def _call_gemini(prompt_text):
    """Call Google Gemini via official google-genai SDK."""
    api_key = current_app.config.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        return None, "GEMINI_API_KEY is not configured."

    try:
        from google import genai

        client = genai.Client(api_key=api_key)
        model_name = current_app.config.get("GEMINI_MODEL", "gemini-2.5-flash")
        response = client.models.generate_content(
            model=model_name,
            contents=prompt_text,
        )
        text = getattr(response, "text", None)
        if not text:
            return None, "Gemini returned an empty response."
        return text.strip(), None
    except Exception as exc:
        logger.warning("Gemini API call failed: %s", type(exc).__name__)
        return None, f"AI service unavailable ({type(exc).__name__}). Showing deterministic fallback."


def generate_spending_insights(user_id):
    ctx = _build_sanitized_financial_context(user_id)
    api_key = current_app.config.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        return _fallback_insights(ctx)

    prompt = (
        "You are SmartSplit AI, a concise personal finance assistant for college students and travelers.\n"
        "Analyze ONLY the sanitized JSON spending summary below (amounts are in INR ₹).\n"
        "Provide:\n"
        "1) A clear 2-sentence overview of their spending pattern.\n"
        "2) 3 actionable bullet tips to save money or manage hostel/trip expenses.\n"
        "Do NOT invent numbers or recalculate balances; cite only figures present in the data.\n\n"
        f"Data:\n{ctx}"
    )
    text, err = _call_gemini(prompt)
    if not text:
        fallback = _fallback_insights(ctx)
        fallback["disclaimer"] = f"{err} Financial balances remain unaffected."
        return fallback

    return {
        "ai_configured": True,
        "provider": "gemini",
        "summary": text,
        "highlights": [line.lstrip("-•* ").strip() for line in text.splitlines() if line.strip()][:5],
        "context_snapshot": ctx,
        "disclaimer": "AI insights are advisory suggestions only. All balances are calculated by SmartSplit's deterministic engine.",
    }


def chat_with_assistant(user_id, message, history=None):
    ctx = _build_sanitized_financial_context(user_id)
    clean_msg = (message or "").strip()
    if not clean_msg:
        raise ValueError("Message cannot be empty.")

    api_key = current_app.config.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        q = clean_msg.lower()
        cats = ctx["category_breakdown"]
        if "owe" in q or "balance" in q:
            reply = (
                f"Based on your verified SmartSplit ledger: your net balance is ₹{ctx['net_position']['total_balance']} "
                f"(you are owed ₹{ctx['net_position']['you_are_owed']} and you owe ₹{ctx['net_position']['you_owe']})."
            )
        elif "category" in q or "highest" in q or "top" in q:
            if cats:
                reply = f"Your highest spending category in the last 90 days is {cats[0]['category']} at ₹{cats[0]['amount']}."
            else:
                reply = "You have no expenses recorded in the last 90 days yet."
        else:
            reply = (
                f"Gemini AI is not configured (GEMINI_API_KEY missing), so I am replying with your verified local ledger summary: "
                f"90-day share total is ₹{ctx['last_90_days_your_share_total']} across {ctx['active_group_count']} active group(s), "
                f"with net balance ₹{ctx['net_position']['total_balance']}."
            )
        return {
            "ai_configured": False,
            "reply": reply,
            "disclaimer": "Configure GEMINI_API_KEY in backend/.env to enable conversational Gemini responses.",
        }

    history_snippet = ""
    if isinstance(history, list):
        safe_turns = []
        for turn in history[-6:]:
            role = turn.get("role", "user")
            content = str(turn.get("content", ""))[:400]
            if role in ("user", "assistant") and content:
                safe_turns.append(f"{role}: {content}")
        if safe_turns:
            history_snippet = "\nRecent conversation:\n" + "\n".join(safe_turns)

    prompt = (
        "You are SmartSplit AI, helping an authenticated user understand their hostel/trip expenses (INR ₹).\n"
        "Answer accurately using ONLY the user's authorized summary below. Never fabricate figures or modify balances.\n"
        f"Authorized user data:\n{ctx}\n"
        f"{history_snippet}\n\n"
        f"User question: {clean_msg}"
    )
    text, err = _call_gemini(prompt)
    if not text:
        return {
            "ai_configured": False,
            "reply": (
                f"{err} Quick summary from your ledger: 90-day share ₹{ctx['last_90_days_your_share_total']}, "
                f"you owe ₹{ctx['net_position']['you_owe']}, you are owed ₹{ctx['net_position']['you_are_owed']}."
            ),
            "disclaimer": "Fallback response shown due to temporary AI unavailability.",
        }

    return {
        "ai_configured": True,
        "reply": text,
        "disclaimer": "AI suggestions are informational only and never alter financial records.",
    }


def generate_budget_suggestions(user_id):
    ctx = _build_sanitized_financial_context(user_id)
    cats = ctx["category_breakdown"]
    months = max(len(ctx["monthly_breakdown"]), 1)

    suggested_budgets = []
    for item in cats[:6]:
        avg_monthly = (Decimal(item["amount"]) / Decimal(months)).quantize(Decimal("1."))
        # Suggest a realistic 10% optimization target
        target = max((avg_monthly * Decimal("0.90")).quantize(Decimal("1.")), Decimal("100"))
        suggested_budgets.append(
            {
                "category": item["category"],
                "recent_monthly_avg": f"{avg_monthly:.2f}",
                "suggested_monthly_budget": f"{target:.2f}",
            }
        )

    api_key = current_app.config.get("GEMINI_API_KEY", "").strip()
    narrative = (
        "Suggested monthly budgets are based on a 10% savings target from your recent monthly category averages."
    )
    ai_used = False
    if api_key and suggested_budgets:
        prompt = (
            "Given these student/traveler monthly category averages and 10% target budgets in INR, "
            "write 3 brief practical tips to stick to these budgets:\n"
            f"{suggested_budgets}"
        )
        text, _ = _call_gemini(prompt)
        if text:
            narrative = text
            ai_used = True

    return {
        "ai_configured": ai_used,
        "budgets": suggested_budgets,
        "advice": narrative,
        "disclaimer": "Budget recommendations are advisory only.",
    }
