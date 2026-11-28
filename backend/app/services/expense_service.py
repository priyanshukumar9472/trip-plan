from decimal import Decimal, ROUND_DOWN

from app.utils.validators import ALLOWED_SPLIT_TYPES, MONEY_QUANT, PCT_QUANT, parse_decimal


def compute_splits(amount, split_type, participants_payload, valid_member_ids):
    """
    Validate and compute deterministic expense splits.

    Returns a list of dicts: [{"user_id": int, "amount": Decimal, "percentage": Decimal | None}]
    Guarantees sum(split["amount"]) == amount exactly to 2 decimal places.
    """
    if split_type not in ALLOWED_SPLIT_TYPES:
        raise ValueError(f"split_type must be one of: {', '.join(sorted(ALLOWED_SPLIT_TYPES))}.")

    if not participants_payload or not isinstance(participants_payload, list):
        raise ValueError("At least one split participant is required.")

    total_amount = parse_decimal(amount, field_name="amount", quant=MONEY_QUANT, allow_zero=False)
    seen_ids = set()
    normalized = []

    for item in participants_payload:
        if isinstance(item, int):
            uid = item
            raw_obj = {"user_id": uid}
        elif isinstance(item, dict):
            uid = item.get("user_id")
            raw_obj = item
        else:
            raise ValueError("Invalid participant format.")

        if uid is None or isinstance(uid, bool):
            raise ValueError("Each participant must include a valid user_id.")
        try:
            uid = int(uid)
        except (TypeError, ValueError):
            raise ValueError("Participant user_id must be an integer.")

        if uid in seen_ids:
            raise ValueError("Duplicate participants are not allowed.")
        if uid not in valid_member_ids:
            raise ValueError(f"Participant user_id {uid} is not an active member of this group.")

        seen_ids.add(uid)
        normalized.append((uid, raw_obj))

    if split_type == "equal":
        sorted_ids = sorted(uid for uid, _ in normalized)
        n = len(sorted_ids)
        total_cents = int((total_amount * 100).to_integral_value())
        base_cents = total_cents // n
        remainder = total_cents % n

        splits = []
        for idx, uid in enumerate(sorted_ids):
            cents = base_cents + (1 if idx < remainder else 0)
            share = (Decimal(cents) / Decimal(100)).quantize(MONEY_QUANT)
            splits.append({"user_id": uid, "amount": share, "percentage": None})
        return splits

    if split_type == "unequal":
        splits = []
        running_sum = Decimal("0.00")
        for uid, obj in normalized:
            share = parse_decimal(
                obj.get("amount"),
                field_name=f"split amount for user {uid}",
                quant=MONEY_QUANT,
                allow_zero=True,
            )
            running_sum += share
            splits.append({"user_id": uid, "amount": share, "percentage": None})

        if running_sum.quantize(MONEY_QUANT) != total_amount:
            raise ValueError(
                f"Sum of split amounts ({running_sum:.2f}) must equal expense amount ({total_amount:.2f})."
            )
        splits.sort(key=lambda s: s["user_id"])
        return splits

    # percentage split using Hamilton / Largest Remainder Method
    pct_entries = []
    pct_sum = Decimal("0.00")
    for uid, obj in normalized:
        pct = parse_decimal(
            obj.get("percentage"),
            field_name=f"percentage for user {uid}",
            quant=PCT_QUANT,
            allow_zero=True,
        )
        if pct > Decimal("100.00"):
            raise ValueError(f"Percentage for user {uid} cannot exceed 100.")
        pct_sum += pct
        pct_entries.append((uid, pct))

    if pct_sum.quantize(PCT_QUANT) != Decimal("100.00"):
        raise ValueError(f"Percentages must total 100.00% (currently {pct_sum:.2f}%).")

    raw_shares = []
    floored_sum = Decimal("0.00")
    for uid, pct in pct_entries:
        exact_val = (total_amount * pct) / Decimal("100")
        floored = exact_val.quantize(MONEY_QUANT, rounding=ROUND_DOWN)
        remainder_frac = exact_val - floored
        floored_sum += floored
        raw_shares.append(
            {
                "user_id": uid,
                "percentage": pct,
                "amount": floored,
                "remainder": remainder_frac,
            }
        )

    diff_cents = int(((total_amount - floored_sum) * 100).to_integral_value())
    # Distribute 1 cent each to highest fractional remainders (tie-break by user_id ascending)
    raw_shares.sort(key=lambda x: (-x["remainder"], x["user_id"]))
    for idx in range(diff_cents):
        raw_shares[idx]["amount"] = (raw_shares[idx]["amount"] + Decimal("0.01")).quantize(MONEY_QUANT)

    raw_shares.sort(key=lambda x: x["user_id"])
    return [
        {
            "user_id": item["user_id"],
            "amount": item["amount"],
            "percentage": item["percentage"],
        }
        for item in raw_shares
    ]


def compute_payers(total_amount, payers_payload, default_paid_by, valid_member_ids):
    """
    Validate and return list of payers: [{"user_id": int, "amount": Decimal}]
    Ensures sum(payer.amount) == total_amount and all payers belong to group.
    """
    if not payers_payload:
        if default_paid_by not in valid_member_ids:
            raise ValueError(f"Default payer {default_paid_by} is not an active member of this group.")
        return [{"user_id": default_paid_by, "amount": total_amount}]

    if not isinstance(payers_payload, list) or len(payers_payload) == 0:
        raise ValueError("Payers must be a non-empty list.")

    seen_ids = set()
    result = []
    running_sum = Decimal("0.00")

    for item in payers_payload:
        if not isinstance(item, dict):
            raise ValueError("Invalid payer format.")
        uid = item.get("user_id")
        if uid is None or isinstance(uid, bool):
            raise ValueError("Each payer must include a valid user_id.")
        try:
            uid = int(uid)
        except (TypeError, ValueError):
            raise ValueError("Payer user_id must be an integer.")

        if uid in seen_ids:
            raise ValueError("Duplicate payers are not allowed.")
        if uid not in valid_member_ids:
            raise ValueError(f"Payer user_id {uid} is not an active member of this group.")

        p_amt = parse_decimal(
            item.get("amount"),
            field_name=f"payment amount for user {uid}",
            quant=MONEY_QUANT,
            allow_zero=False,
        )
        seen_ids.add(uid)
        running_sum += p_amt
        result.append({"user_id": uid, "amount": p_amt})

    if running_sum.quantize(MONEY_QUANT) != total_amount:
        raise ValueError(
            f"Sum of payer amounts ({running_sum:.2f}) must equal expense amount ({total_amount:.2f})."
        )

    result.sort(key=lambda p: -p["amount"])
    return result
