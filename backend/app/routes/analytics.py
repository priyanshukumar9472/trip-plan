from collections import defaultdict
from datetime import date
from decimal import Decimal
from flask import Blueprint

from app.models.expense import Expense
from app.models.expense_split import ExpenseSplit
from app.models.group_member import GroupMember
from app.services.balance_service import calculate_user_overall_balances
from app.utils.decorators import auth_required, get_current_user
from app.utils.responses import success_response

analytics_bp = Blueprint("analytics", __name__, url_prefix="/api/analytics")


def _get_user_group_memberships(user_id):
    return GroupMember.query.filter_by(user_id=user_id, membership_status="active").all()


@analytics_bp.route("/overview", methods=["GET"])
@auth_required
def overview():
    user = get_current_user()
    overall = calculate_user_overall_balances(user.id)
    memberships = _get_user_group_memberships(user.id)
    group_ids = [m.group_id for m in memberships]

    today = date.today()
    month_start = today.replace(day=1)

    monthly_share = Decimal("0.00")
    total_lifetime_share = Decimal("0.00")
    recent_expenses = []

    if group_ids:
        splits = (
            ExpenseSplit.query.join(Expense, ExpenseSplit.expense_id == Expense.id)
            .filter(ExpenseSplit.user_id == user.id, Expense.group_id.in_(group_ids))
            .order_by(Expense.expense_date.desc(), Expense.id.desc())
            .all()
        )
        for sp in splits:
            amt = Decimal(str(sp.amount))
            total_lifetime_share += amt
            if sp.expense.expense_date >= month_start:
                monthly_share += amt

        recent_exps = (
            Expense.query.filter(Expense.group_id.in_(group_ids))
            .order_by(Expense.expense_date.desc(), Expense.id.desc())
            .limit(8)
            .all()
        )
        recent_expenses = [e.to_dict() for e in recent_exps]

    pending_settlements = []
    for grp in overall["groups"]:
        for tx in grp["pending_settlements"]:
            pending_settlements.append(
                {
                    **tx,
                    "group_id": grp["group_id"],
                    "group_name": grp["group_name"],
                }
            )

    return success_response(
        data={
            "total_balance": overall["total_balance"],
            "total_balance_num": overall["total_balance_num"],
            "you_are_owed": overall["you_are_owed"],
            "you_are_owed_num": overall["you_are_owed_num"],
            "you_owe": overall["you_owe"],
            "you_owe_num": overall["you_owe_num"],
            "monthly_expenses": f"{monthly_share:.2f}",
            "monthly_expenses_num": float(monthly_share),
            "lifetime_share": f"{total_lifetime_share:.2f}",
            "lifetime_share_num": float(total_lifetime_share),
            "active_groups_count": len(group_ids),
            "pending_settlements": pending_settlements,
            "recent_transactions": recent_expenses,
        }
    )


@analytics_bp.route("/monthly", methods=["GET"])
@auth_required
def monthly():
    user = get_current_user()
    memberships = _get_user_group_memberships(user.id)
    group_ids = [m.group_id for m in memberships]

    my_monthly = defaultdict(lambda: Decimal("0.00"))
    group_monthly = defaultdict(lambda: Decimal("0.00"))

    if group_ids:
        splits = (
            ExpenseSplit.query.join(Expense, ExpenseSplit.expense_id == Expense.id)
            .filter(ExpenseSplit.user_id == user.id, Expense.group_id.in_(group_ids))
            .all()
        )
        for sp in splits:
            key = sp.expense.expense_date.strftime("%Y-%m")
            my_monthly[key] += Decimal(str(sp.amount))

        exps = Expense.query.filter(Expense.group_id.in_(group_ids)).all()
        for exp in exps:
            key = exp.expense_date.strftime("%Y-%m")
            group_monthly[key] += Decimal(str(exp.amount))

    all_months = sorted(set(my_monthly.keys()) | set(group_monthly.keys()))
    series = [
        {
            "month": m,
            "your_share": float(my_monthly[m]),
            "group_total": float(group_monthly[m]),
        }
        for m in all_months[-12:]
    ]
    return success_response(data={"monthly": series})


@analytics_bp.route("/categories", methods=["GET"])
@auth_required
def categories():
    user = get_current_user()
    memberships = _get_user_group_memberships(user.id)
    group_ids = [m.group_id for m in memberships]

    cat_totals = defaultdict(lambda: Decimal("0.00"))
    if group_ids:
        splits = (
            ExpenseSplit.query.join(Expense, ExpenseSplit.expense_id == Expense.id)
            .filter(ExpenseSplit.user_id == user.id, Expense.group_id.in_(group_ids))
            .all()
        )
        for sp in splits:
            cat_totals[sp.expense.category] += Decimal(str(sp.amount))

    items = [
        {"category": cat, "amount": float(val), "amount_str": f"{val:.2f}"}
        for cat, val in sorted(cat_totals.items(), key=lambda x: -x[1])
    ]
    return success_response(data={"categories": items})


@analytics_bp.route("/groups", methods=["GET"])
@auth_required
def groups_breakdown():
    user = get_current_user()
    memberships = _get_user_group_memberships(user.id)

    items = []
    for m in memberships:
        grp = m.group
        total_group = sum((Decimal(str(e.amount)) for e in grp.expenses), Decimal("0.00"))
        my_share = Decimal("0.00")
        for exp in grp.expenses:
            for sp in exp.splits:
                if sp.user_id == user.id:
                    my_share += Decimal(str(sp.amount))
        items.append(
            {
                "group_id": grp.id,
                "group_name": grp.name,
                "group_type": grp.group_type,
                "total_group_spending": float(total_group),
                "your_share": float(my_share),
                "expense_count": len(grp.expenses),
            }
        )

    items.sort(key=lambda x: -x["total_group_spending"])
    return success_response(data={"groups": items})
