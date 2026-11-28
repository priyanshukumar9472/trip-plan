from flask import Blueprint, request

from app.models.group_member import GroupMember
from app.models.settlement import Settlement
from app.services.balance_service import calculate_group_balances, calculate_user_overall_balances
from app.services.settlement_service import get_group_suggested_settlements, record_settlement
from app.utils.decorators import auth_required, get_current_user, require_group_member
from app.utils.responses import error_response, success_response

settlements_bp = Blueprint("settlements", __name__, url_prefix="/api")


@settlements_bp.route("/settlements", methods=["GET"])
@auth_required
def list_settlements():
    user = get_current_user()
    my_group_ids = [
        m.group_id
        for m in GroupMember.query.filter_by(user_id=user.id, membership_status="active").all()
    ]
    if not my_group_ids:
        overall = calculate_user_overall_balances(user.id)
        return success_response(data={"settlements": [], "summary": overall})

    query = Settlement.query.filter(Settlement.group_id.in_(my_group_ids))
    group_id = request.args.get("group_id", type=int)
    if group_id:
        if group_id not in my_group_ids:
            return error_response("You do not have access to this group.", 403)
        query = query.filter(Settlement.group_id == group_id)

    page = max(request.args.get("page", 1, type=int), 1)
    per_page = min(max(request.args.get("per_page", 25, type=int), 1), 100)
    pagination = query.order_by(Settlement.created_at.desc()).paginate(page=page, per_page=per_page, error_out=False)

    overall = calculate_user_overall_balances(user.id)
    return success_response(
        data={
            "settlements": [s.to_dict() for s in pagination.items],
            "summary": overall,
        },
        meta={
            "total": pagination.total,
            "page": pagination.page,
            "per_page": pagination.per_page,
            "pages": pagination.pages or 1,
        },
    )


@settlements_bp.route("/settlements", methods=["POST"])
@auth_required
def create_settlement():
    user = get_current_user()
    data = request.get_json(silent=True) or {}

    try:
        group_id = int(data.get("group_id"))
    except (TypeError, ValueError):
        return error_response("Valid group_id is required.", 400)

    _, err = require_group_member(group_id, user.id)
    if err:
        return err

    try:
        settlement = record_settlement(
            group_id=group_id,
            actor_user_id=user.id,
            payer_id=data.get("payer_id"),
            receiver_id=data.get("receiver_id"),
            amount=data.get("amount"),
            payment_method=data.get("payment_method", "UPI"),
            reference=data.get("reference", ""),
            confirmed=bool(data.get("confirmed", False)),
        )
    except PermissionError as exc:
        return error_response(str(exc), 403)
    except ValueError as exc:
        return error_response(str(exc), 400)

    return success_response(
        data={"settlement": settlement.to_dict()},
        message="Settlement payment recorded successfully.",
        status_code=201,
    )


@settlements_bp.route("/groups/<int:group_id>/balances", methods=["GET"])
@auth_required
def group_balances(group_id):
    user = get_current_user()
    _, err = require_group_member(group_id, user.id)
    if err:
        return err

    bal_data = calculate_group_balances(group_id)
    return success_response(
        data={
            "group_id": group_id,
            "balances": bal_data["balances"],
        }
    )


@settlements_bp.route("/groups/<int:group_id>/suggested-settlements", methods=["GET"])
@auth_required
def suggested_settlements(group_id):
    user = get_current_user()
    _, err = require_group_member(group_id, user.id)
    if err:
        return err

    data = get_group_suggested_settlements(group_id)
    return success_response(data=data)
