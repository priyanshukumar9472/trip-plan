from datetime import datetime, timezone
from decimal import Decimal

from app.extensions import db
from app.models.group_member import GroupMember
from app.models.settlement import Settlement
from app.services.auth_service import log_audit
from app.services.balance_service import calculate_group_balances, simplify_debts
from app.services.notification_service import create_notification
from app.utils.validators import ALLOWED_PAYMENT_METHODS, MONEY_QUANT, parse_decimal


def record_settlement(group_id, actor_user_id, payer_id, receiver_id, amount, payment_method, reference="", confirmed=False):
    """
    Record a confirmed or pending settlement between two group members.

    Prevents:
    - Self-settlements
    - Non-member participants
    - Duplicate identical settlements submitted within the same minute
    - Marking a payment completed unless explicitly confirmed in the workflow
    """
    if not confirmed:
        raise ValueError("Payment must be explicitly confirmed before recording.")

    try:
        payer_id = int(payer_id)
        receiver_id = int(receiver_id)
    except (TypeError, ValueError):
        raise ValueError("Valid payer_id and receiver_id are required.")

    if payer_id == receiver_id:
        raise ValueError("Payer and receiver cannot be the same person.")

    method = (payment_method or "UPI").strip()
    if method not in ALLOWED_PAYMENT_METHODS:
        raise ValueError(f"Payment method must be one of: {', '.join(sorted(ALLOWED_PAYMENT_METHODS))}.")

    parsed_amount = parse_decimal(amount, field_name="amount", quant=MONEY_QUANT, allow_zero=False)

    # Ensure both are active members of the group
    payer_m = GroupMember.query.filter_by(group_id=group_id, user_id=payer_id, membership_status="active").first()
    receiver_m = GroupMember.query.filter_by(group_id=group_id, user_id=receiver_id, membership_status="active").first()
    if not payer_m or not receiver_m:
        raise ValueError("Both payer and receiver must be active members of the group.")

    # Authorization: actor must be payer, receiver, or group admin
    actor_m = GroupMember.query.filter_by(group_id=group_id, user_id=actor_user_id, membership_status="active").first()
    if not actor_m:
        raise PermissionError("You are not an active member of this group.")
    if actor_user_id not in (payer_id, receiver_id) and actor_m.role != "admin":
        raise PermissionError("Only the payer, receiver, or a group admin can record this settlement.")

    # Check current balances to guard against gross overpayment or invalid direction
    bal_data = calculate_group_balances(group_id)
    payer_net = bal_data["net_map"].get(payer_id, Decimal("0.00"))
    if payer_net >= Decimal("0.00"):
        raise ValueError("Selected payer does not currently owe anything in this group.")

    max_owed = (-payer_net).quantize(MONEY_QUANT)
    if parsed_amount > max_owed:
        raise ValueError(f"Settlement amount ({parsed_amount:.2f}) exceeds payer's current debt ({max_owed:.2f}).")

    # Duplicate check (same group, payer, receiver, amount, reference within last 60 seconds)
    clean_ref = (reference or "").strip()[:120]
    recent = (
        Settlement.query.filter_by(
            group_id=group_id,
            payer_id=payer_id,
            receiver_id=receiver_id,
            amount=parsed_amount,
            reference=clean_ref or None,
            status="completed",
        )
        .order_by(Settlement.created_at.desc())
        .first()
    )
    if recent and recent.created_at:
        created_utc = recent.created_at.replace(tzinfo=timezone.utc) if recent.created_at.tzinfo is None else recent.created_at
        if (datetime.now(timezone.utc) - created_utc).total_seconds() < 60:
            raise ValueError("A matching settlement was just recorded. Duplicate submission prevented.")

    settlement = Settlement(
        group_id=group_id,
        payer_id=payer_id,
        receiver_id=receiver_id,
        amount=parsed_amount,
        payment_method=method,
        reference=clean_ref or None,
        status="completed",
        settled_at=datetime.now(timezone.utc),
    )
    db.session.add(settlement)
    db.session.flush()

    log_audit(
        actor_user_id,
        "settlement_recorded",
        "settlement",
        settlement.id,
        details=f"group={group_id}, payer={payer_id}, receiver={receiver_id}, amount={parsed_amount:.2f}",
    )

    payer_name = payer_m.user.name if payer_m.user else "A member"
    receiver_name = receiver_m.user.name if receiver_m.user else "A member"
    group_name = payer_m.group.name if payer_m.group else "group"

    if receiver_id != actor_user_id:
        create_notification(
            receiver_id,
            "Settlement Recorded",
            f"{payer_name} recorded a {method} payment of ₹{parsed_amount:.2f} to you in {group_name}.",
            "settlement",
        )
    if payer_id != actor_user_id:
        create_notification(
            payer_id,
            "Settlement Recorded",
            f"A {method} settlement of ₹{parsed_amount:.2f} from you to {receiver_name} was recorded in {group_name}.",
            "settlement",
        )

    db.session.commit()
    return settlement


def get_group_suggested_settlements(group_id):
    bal_data = calculate_group_balances(group_id)
    suggestions = simplify_debts(bal_data["net_map"], bal_data["user_map"])
    return {
        "group_id": group_id,
        "balances": bal_data["balances"],
        "suggested_settlements": suggestions,
    }
