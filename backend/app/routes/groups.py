from decimal import Decimal
from flask import Blueprint, request

from app.extensions import db
from app.models.expense import Expense
from app.models.expense_split import ExpenseSplit
from app.models.group import Group
from app.models.group_member import GroupMember
from app.models.settlement import Settlement
from app.models.user import User
from app.services.auth_service import log_audit
from app.services.balance_service import calculate_group_balances, simplify_debts
from app.services.notification_service import create_notification, notify_group_members
from app.utils.decorators import auth_required, get_current_user, require_group_member
from app.utils.responses import error_response, success_response
from app.utils.validators import ALLOWED_GROUP_TYPES, validate_email

groups_bp = Blueprint("groups", __name__, url_prefix="/api/groups")


@groups_bp.route("", methods=["GET"])
@auth_required
def list_groups():
    user = get_current_user()
    memberships = GroupMember.query.filter_by(user_id=user.id, membership_status="active").all()

    items = []
    for m in memberships:
        grp = m.group
        bal_data = calculate_group_balances(grp.id)
        total_spending = sum((Decimal(str(e.amount)) for e in grp.expenses), Decimal("0.00"))
        user_net = bal_data["net_map"].get(user.id, Decimal("0.00"))
        active_members = [gm.to_dict() for gm in grp.members if gm.membership_status == "active"]
        items.append(
            {
                **grp.to_dict(),
                "my_role": m.role,
                "member_count": len(active_members),
                "members": active_members,
                "expense_count": len(grp.expenses),
                "total_spending": f"{total_spending:.2f}",
                "total_spending_num": float(total_spending),
                "my_net_balance": f"{user_net:.2f}",
                "my_net_balance_num": float(user_net),
            }
        )

    items.sort(key=lambda g: g["updated_at"] or "", reverse=True)
    return success_response(data={"groups": items})


@groups_bp.route("", methods=["POST"])
@auth_required
def create_group():
    user = get_current_user()
    data = request.get_json(silent=True) or {}

    name = (data.get("name") or "").strip()
    if len(name) < 2 or len(name) > 120:
        return error_response("Group name must be between 2 and 120 characters.", 400)

    group_type = (data.get("group_type") or "Hostel").strip()
    if group_type not in ALLOWED_GROUP_TYPES:
        return error_response(f"Group type must be one of: {', '.join(sorted(ALLOWED_GROUP_TYPES))}.", 400)

    description = (data.get("description") or "").strip()[:1000]

    group = Group(
        name=name,
        description=description or None,
        group_type=group_type,
        created_by=user.id,
    )
    db.session.add(group)
    db.session.flush()

    creator_member = GroupMember(
        group_id=group.id,
        user_id=user.id,
        role="admin",
        membership_status="active",
    )
    db.session.add(creator_member)
    log_audit(user.id, "group_created", "group", group.id, details=name)
    db.session.commit()

    return success_response(
        data={"group": group.to_dict(include_members=True)},
        message="Group created successfully.",
        status_code=201,
    )


@groups_bp.route("/<int:group_id>", methods=["GET"])
@auth_required
def get_group_detail(group_id):
    user = get_current_user()
    membership, err = require_group_member(group_id, user.id)
    if err:
        return err

    group = db.session.get(Group, group_id)
    if not group:
        return error_response("Group not found.", 404)

    bal_data = calculate_group_balances(group_id)
    suggested = simplify_debts(bal_data["net_map"], bal_data["user_map"])

    expenses = Expense.query.filter_by(group_id=group_id).order_by(Expense.expense_date.desc(), Expense.id.desc()).all()
    settlements = Settlement.query.filter_by(group_id=group_id).order_by(Settlement.created_at.desc()).all()

    total_spending = sum((Decimal(str(e.amount)) for e in expenses), Decimal("0.00"))
    cat_map = {}
    for exp in expenses:
        cat_map[exp.category] = cat_map.get(exp.category, Decimal("0.00")) + Decimal(str(exp.amount))

    categories = [
        {"category": k, "amount": f"{v:.2f}", "amount_num": float(v)}
        for k, v in sorted(cat_map.items(), key=lambda item: -item[1])
    ]

    return success_response(
        data={
            "group": {
                **group.to_dict(include_members=True),
                "my_role": membership.role,
                "total_spending": f"{total_spending:.2f}",
                "total_spending_num": float(total_spending),
            },
            "balances": bal_data["balances"],
            "suggested_settlements": suggested,
            "expenses": [e.to_dict() for e in expenses],
            "settlements": [s.to_dict() for s in settlements],
            "categories": categories,
        }
    )


@groups_bp.route("/<int:group_id>", methods=["PATCH"])
@auth_required
def update_group(group_id):
    user = get_current_user()
    _, err = require_group_member(group_id, user.id, require_admin=True)
    if err:
        return err

    group = db.session.get(Group, group_id)
    if not group:
        return error_response("Group not found.", 404)

    data = request.get_json(silent=True) or {}
    if "name" in data:
        name = (data.get("name") or "").strip()
        if len(name) < 2 or len(name) > 120:
            return error_response("Group name must be between 2 and 120 characters.", 400)
        group.name = name

    if "description" in data:
        group.description = (data.get("description") or "").strip()[:1000] or None

    if "group_type" in data:
        gtype = (data.get("group_type") or "").strip()
        if gtype not in ALLOWED_GROUP_TYPES:
            return error_response(f"Group type must be one of: {', '.join(sorted(ALLOWED_GROUP_TYPES))}.", 400)
        group.group_type = gtype

    log_audit(user.id, "group_updated", "group", group.id)
    notify_group_members(
        group.members,
        user.id,
        "Group Updated",
        f"{user.name} updated group details for {group.name}.",
        "group_update",
    )
    db.session.commit()
    return success_response(data={"group": group.to_dict(include_members=True)}, message="Group updated successfully.")


@groups_bp.route("/<int:group_id>", methods=["DELETE"])
@auth_required
def delete_group(group_id):
    user = get_current_user()
    _, err = require_group_member(group_id, user.id, require_admin=True)
    if err:
        return err

    group = db.session.get(Group, group_id)
    if not group:
        return error_response("Group not found.", 404)

    if group.created_by != user.id:
        return error_response("Only the group creator can delete this group.", 403)

    bal_data = calculate_group_balances(group_id)
    has_unsettled = any(amt != Decimal("0.00") for amt in bal_data["net_map"].values())
    if has_unsettled:
        return error_response("Cannot delete a group with unsettled member balances. Settle balances first.", 400)

    group_name = group.name
    log_audit(user.id, "group_deleted", "group", group.id, details=group_name)
    db.session.delete(group)
    db.session.commit()
    return success_response(message=f"Group '{group_name}' deleted successfully.")


@groups_bp.route("/<int:group_id>/members", methods=["POST"])
@auth_required
def add_group_member(group_id):
    user = get_current_user()
    _, err = require_group_member(group_id, user.id, require_admin=True)
    if err:
        return err

    group = db.session.get(Group, group_id)
    if not group:
        return error_response("Group not found.", 404)

    data = request.get_json(silent=True) or {}
    role = (data.get("role") or "member").strip().lower()
    if role not in {"admin", "member"}:
        return error_response("Role must be 'admin' or 'member'.", 400)

    try:
        email = validate_email(data.get("email"))
    except ValueError as exc:
        return error_response(str(exc), 400)

    target_user = User.query.filter_by(email=email, is_active=True).first()
    if not target_user:
        return error_response("No active SmartSplit user found with that email. Ask them to sign up first.", 404)

    existing = GroupMember.query.filter_by(group_id=group_id, user_id=target_user.id).first()
    if existing:
        if existing.membership_status == "active":
            return error_response("This user is already an active member of the group.", 409)
        existing.membership_status = "active"
        existing.role = role
        member = existing
    else:
        member = GroupMember(
            group_id=group_id,
            user_id=target_user.id,
            role=role,
            membership_status="active",
        )
        db.session.add(member)

    log_audit(user.id, "member_added", "group", group_id, details=f"user_id={target_user.id}, role={role}")
    create_notification(
        target_user.id,
        "Added to Group",
        f"{user.name} added you to '{group.name}' ({group.group_type}).",
        "member_added",
    )
    db.session.commit()
    return success_response(data={"member": member.to_dict()}, message=f"{target_user.name} added to group.", status_code=201)


@groups_bp.route("/<int:group_id>/members/<int:target_user_id>", methods=["DELETE"])
@auth_required
def remove_group_member(group_id, target_user_id):
    user = get_current_user()
    actor_membership, err = require_group_member(group_id, user.id)
    if err:
        return err

    if target_user_id != user.id and actor_membership.role != "admin":
        return error_response("Only group admins can remove other members.", 403)

    target = GroupMember.query.filter_by(
        group_id=group_id, user_id=target_user_id, membership_status="active"
    ).first()
    if not target:
        return error_response("Active group member not found.", 404)

    if target.role == "admin":
        other_admins = GroupMember.query.filter(
            GroupMember.group_id == group_id,
            GroupMember.membership_status == "active",
            GroupMember.role == "admin",
            GroupMember.user_id != target_user_id,
        ).count()
        if other_admins == 0:
            return error_response("Cannot remove the only admin from the group.", 400)

    # Balance check: block removal if non-zero balance
    bal_data = calculate_group_balances(group_id)
    member_net = bal_data["net_map"].get(target_user_id, Decimal("0.00"))
    if member_net != Decimal("0.00"):
        return error_response(
            f"Cannot remove member with an unsettled balance (₹{member_net:.2f}). Settle balances first.",
            400,
        )

    # History protection: preserve historical expense/settlement referential integrity
    has_history = (
        Expense.query.filter_by(group_id=group_id, paid_by=target_user_id).first() is not None
        or ExpenseSplit.query.join(Expense, ExpenseSplit.expense_id == Expense.id)
        .filter(Expense.group_id == group_id, ExpenseSplit.user_id == target_user_id)
        .first()
        is not None
        or Settlement.query.filter(
            Settlement.group_id == group_id,
            (Settlement.payer_id == target_user_id) | (Settlement.receiver_id == target_user_id),
        ).first()
        is not None
    )

    if has_history:
        target.membership_status = "inactive"
    else:
        db.session.delete(target)

    log_audit(user.id, "member_removed", "group", group_id, details=f"target_user={target_user_id}, archived={has_history}")
    db.session.commit()
    return success_response(message="Member removed from active group roster.")
