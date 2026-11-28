from flask import Blueprint, request

from app.extensions import db
from app.models.expense import Expense
from app.models.expense_payer import ExpensePayer
from app.models.expense_split import ExpenseSplit
from app.models.group_member import GroupMember
from app.services.auth_service import log_audit
from app.services.expense_service import compute_payers, compute_splits
from app.services.notification_service import notify_group_members
from app.utils.decorators import auth_required, get_current_user, require_group_member
from app.utils.responses import error_response, success_response
from app.utils.validators import ALLOWED_CATEGORIES, parse_date, parse_decimal

expenses_bp = Blueprint("expenses", __name__, url_prefix="/api/expenses")


@expenses_bp.route("", methods=["GET"])
@auth_required
def list_expenses():
    user = get_current_user()
    my_group_ids = [
        m.group_id
        for m in GroupMember.query.filter_by(user_id=user.id, membership_status="active").all()
    ]
    if not my_group_ids:
        return success_response(data={"expenses": []}, meta={"total": 0, "page": 1, "per_page": 20, "pages": 1})

    query = Expense.query.filter(Expense.group_id.in_(my_group_ids))

    group_id = request.args.get("group_id", type=int)
    if group_id:
        if group_id not in my_group_ids:
            return error_response("You do not have access to this group.", 403)
        query = query.filter(Expense.group_id == group_id)

    category = (request.args.get("category") or "").strip()
    if category:
        query = query.filter(Expense.category == category)

    search = (request.args.get("search") or "").strip()
    if search:
        like_term = f"%{search}%"
        query = query.filter((Expense.title.ilike(like_term)) | (Expense.description.ilike(like_term)))

    date_from = request.args.get("date_from")
    if date_from:
        try:
            query = query.filter(Expense.expense_date >= parse_date(date_from))
        except ValueError as exc:
            return error_response(str(exc), 400)

    date_to = request.args.get("date_to")
    if date_to:
        try:
            query = query.filter(Expense.expense_date <= parse_date(date_to))
        except ValueError as exc:
            return error_response(str(exc), 400)

    page = max(request.args.get("page", 1, type=int), 1)
    per_page = min(max(request.args.get("per_page", 20, type=int), 1), 100)

    pagination = query.order_by(Expense.expense_date.desc(), Expense.id.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )

    return success_response(
        data={"expenses": [e.to_dict() for e in pagination.items]},
        meta={
            "total": pagination.total,
            "page": pagination.page,
            "per_page": pagination.per_page,
            "pages": pagination.pages or 1,
        },
    )


@expenses_bp.route("", methods=["POST"])
@auth_required
def create_expense():
    user = get_current_user()
    data = request.get_json(silent=True) or {}

    try:
        group_id = int(data.get("group_id"))
    except (TypeError, ValueError):
        return error_response("Valid group_id is required.", 400)

    _, err = require_group_member(group_id, user.id)
    if err:
        return err

    title = (data.get("title") or "").strip()
    if len(title) < 2 or len(title) > 160:
        return error_response("Expense title must be between 2 and 160 characters.", 400)

    category = (data.get("category") or "Other").strip()
    if category not in ALLOWED_CATEGORIES:
        return error_response(f"Category must be one of: {', '.join(sorted(ALLOWED_CATEGORIES))}.", 400)

    active_members = GroupMember.query.filter_by(group_id=group_id, membership_status="active").all()
    valid_member_ids = {m.user_id for m in active_members}

    try:
        amount = parse_decimal(data.get("amount"), field_name="amount")
        expense_date = parse_date(data.get("expense_date"), default_today=True)
        split_type = (data.get("split_type") or "equal").strip().lower()

        raw_paid_by = data.get("paid_by") or user.id
        try:
            default_paid_by = int(raw_paid_by)
        except (TypeError, ValueError):
            return error_response("Valid paid_by user ID is required.", 400)

        payers_payload = data.get("payers")
        computed_payers = compute_payers(amount, payers_payload, default_paid_by, valid_member_ids)
        primary_payer_id = computed_payers[0]["user_id"]

        participants_payload = data.get("participants")
        if participants_payload is None:
            participants_payload = [{"user_id": uid} for uid in sorted(valid_member_ids)]
        computed_splits = compute_splits(amount, split_type, participants_payload, valid_member_ids)
    except ValueError as exc:
        return error_response(str(exc), 400)

    description = (data.get("description") or "").strip()[:2000]
    receipt_path = (data.get("receipt_path") or "").strip()[:500] or None

    expense = Expense(
        group_id=group_id,
        paid_by=primary_payer_id,
        title=title,
        description=description or None,
        amount=amount,
        category=category,
        expense_date=expense_date,
        split_type=split_type,
        settlement_status="unsettled",
        receipt_path=receipt_path,
    )
    db.session.add(expense)
    db.session.flush()

    for p in computed_payers:
        db.session.add(
            ExpensePayer(
                expense_id=expense.id,
                user_id=p["user_id"],
                amount=p["amount"],
            )
        )

    for sp in computed_splits:
        db.session.add(
            ExpenseSplit(
                expense_id=expense.id,
                user_id=sp["user_id"],
                amount=sp["amount"],
                percentage=sp["percentage"],
            )
        )

    log_audit(user.id, "expense_created", "expense", expense.id, details=f"group={group_id}, amount={amount:.2f}")
    notify_group_members(
        active_members,
        user.id,
        "New Expense Added",
        f"{user.name} added '{title}' (₹{amount:.2f}) in {expense.group.name if expense.group else 'group'}.",
        "expense_added",
    )
    db.session.commit()
    return success_response(data={"expense": expense.to_dict()}, message="Expense added successfully.", status_code=201)


@expenses_bp.route("/<int:expense_id>", methods=["GET"])
@auth_required
def get_expense(expense_id):
    user = get_current_user()
    expense = db.session.get(Expense, expense_id)
    if not expense:
        return error_response("Expense not found.", 404)

    _, err = require_group_member(expense.group_id, user.id)
    if err:
        return err

    return success_response(data={"expense": expense.to_dict()})


@expenses_bp.route("/<int:expense_id>", methods=["PATCH"])
@auth_required
def update_expense(expense_id):
    user = get_current_user()
    expense = db.session.get(Expense, expense_id)
    if not expense:
        return error_response("Expense not found.", 404)

    membership, err = require_group_member(expense.group_id, user.id)
    if err:
        return err

    if expense.paid_by != user.id and membership.role != "admin":
        return error_response("Only the expense payer or a group admin can edit this expense.", 403)

    data = request.get_json(silent=True) or {}
    active_members = GroupMember.query.filter_by(group_id=expense.group_id, membership_status="active").all()
    valid_member_ids = {m.user_id for m in active_members}
    # Allow existing split/payer users who might have become inactive if untouched
    allowed_ids = valid_member_ids | {expense.paid_by} | {s.user_id for s in expense.splits}

    if "title" in data:
        title = (data.get("title") or "").strip()
        if len(title) < 2 or len(title) > 160:
            return error_response("Expense title must be between 2 and 160 characters.", 400)
        expense.title = title

    if "description" in data:
        expense.description = (data.get("description") or "").strip()[:2000] or None

    if "category" in data:
        cat = (data.get("category") or "").strip()
        if cat not in ALLOWED_CATEGORIES:
            return error_response(f"Category must be one of: {', '.join(sorted(ALLOWED_CATEGORIES))}.", 400)
        expense.category = cat

    if "expense_date" in data:
        try:
            expense.expense_date = parse_date(data.get("expense_date"))
        except ValueError as exc:
            return error_response(str(exc), 400)

    if "paid_by" in data:
        try:
            paid_by = int(data.get("paid_by"))
        except (TypeError, ValueError):
            return error_response("Valid paid_by user ID is required.", 400)
        if paid_by not in allowed_ids:
            return error_response("Payer must belong to this group.", 400)
        expense.paid_by = paid_by

    if "receipt_path" in data:
        expense.receipt_path = (data.get("receipt_path") or "").strip()[:500] or None

    if "settlement_status" in data:
        st = (data.get("settlement_status") or "").strip().lower()
        if st in ("unsettled", "partially_settled", "settled"):
            expense.settlement_status = st

    recompute = any(k in data for k in ("amount", "split_type", "participants", "payers", "paid_by"))
    if recompute:
        try:
            new_amount = parse_decimal(data.get("amount", expense.amount), field_name="amount")
            new_split_type = (data.get("split_type") or expense.split_type).strip().lower()

            payers_payload = data.get("payers")
            computed_payers = compute_payers(new_amount, payers_payload, expense.paid_by, allowed_ids)
            expense.paid_by = computed_payers[0]["user_id"]
            ExpensePayer.query.filter_by(expense_id=expense.id).delete()
            db.session.flush()
            for p in computed_payers:
                db.session.add(
                    ExpensePayer(
                        expense_id=expense.id,
                        user_id=p["user_id"],
                        amount=p["amount"],
                    )
                )

            participants_payload = data.get("participants")
            if participants_payload is None:
                participants_payload = [
                    {
                        "user_id": s.user_id,
                        "amount": str(s.amount),
                        "percentage": str(s.percentage) if s.percentage is not None else None,
                    }
                    for s in expense.splits
                ]
            computed_splits = compute_splits(new_amount, new_split_type, participants_payload, allowed_ids)
        except ValueError as exc:
            return error_response(str(exc), 400)

        expense.amount = new_amount
        expense.split_type = new_split_type
        ExpenseSplit.query.filter_by(expense_id=expense.id).delete()
        db.session.flush()
        for sp in computed_splits:
            db.session.add(
                ExpenseSplit(
                    expense_id=expense.id,
                    user_id=sp["user_id"],
                    amount=sp["amount"],
                    percentage=sp["percentage"],
                )
            )

    log_audit(user.id, "expense_updated", "expense", expense.id)
    db.session.commit()
    return success_response(data={"expense": expense.to_dict()}, message="Expense updated successfully.")


@expenses_bp.route("/<int:expense_id>", methods=["DELETE"])
@auth_required
def delete_expense(expense_id):
    user = get_current_user()
    expense = db.session.get(Expense, expense_id)
    if not expense:
        return error_response("Expense not found.", 404)

    membership, err = require_group_member(expense.group_id, user.id)
    if err:
        return err

    if expense.paid_by != user.id and membership.role != "admin":
        return error_response("Only the expense payer or a group admin can delete this expense.", 403)

    title = expense.title
    log_audit(user.id, "expense_deleted", "expense", expense.id, details=title)
    db.session.delete(expense)
    db.session.commit()
    return success_response(message=f"Expense '{title}' deleted successfully.")
