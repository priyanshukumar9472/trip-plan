from decimal import Decimal
import heapq

from app.models.expense import Expense
from app.models.group_member import GroupMember
from app.models.settlement import Settlement
from app.models.user import User
from app.utils.validators import MONEY_QUANT


ZERO = Decimal("0.00")


def calculate_group_balances(group_id):
    """
    Calculate deterministic Decimal net balances for every member in a group.

    Convention:
    - Positive net balance (+): the member is owed money by the group.
    - Negative net balance (-): the member owes money to the group.
    - Every expense credits `paid_by` (+amount) and debits each split participant (-split.amount).
    - Every completed settlement credits `payer_id` (+amount) and debits `receiver_id` (-amount).
    - Sum of all member net balances in a group is guaranteed to be 0.00.
    """
    members = GroupMember.query.filter_by(group_id=group_id).all()
    expenses = Expense.query.filter_by(group_id=group_id).all()
    settlements = Settlement.query.filter_by(group_id=group_id, status="completed").all()

    user_info = {}
    net = {}
    paid = {}
    share = {}

    def _ensure_user(uid, member_obj=None):
        if uid not in net:
            net[uid] = ZERO
            paid[uid] = ZERO
            share[uid] = ZERO
            if member_obj and member_obj.user:
                user_info[uid] = {
                    "user_id": uid,
                    "name": member_obj.user.name,
                    "email": member_obj.user.email,
                    "role": member_obj.role,
                    "membership_status": member_obj.membership_status,
                }
            else:
                u = User.query.get(uid)
                user_info[uid] = {
                    "user_id": uid,
                    "name": u.name if u else f"User {uid}",
                    "email": u.email if u else "",
                    "role": "member",
                    "membership_status": "inactive",
                }

    for m in members:
        _ensure_user(m.user_id, m)

    for exp in expenses:
        if exp.payers:
            for p in exp.payers:
                _ensure_user(p.user_id)
                p_amt = Decimal(str(p.amount)).quantize(MONEY_QUANT)
                net[p.user_id] += p_amt
                paid[p.user_id] += p_amt
        else:
            _ensure_user(exp.paid_by)
            exp_amt = Decimal(str(exp.amount)).quantize(MONEY_QUANT)
            net[exp.paid_by] += exp_amt
            paid[exp.paid_by] += exp_amt

        for sp in exp.splits:
            _ensure_user(sp.user_id)
            sp_amt = Decimal(str(sp.amount)).quantize(MONEY_QUANT)
            net[sp.user_id] -= sp_amt
            share[sp.user_id] += sp_amt

    for st in settlements:
        _ensure_user(st.payer_id)
        _ensure_user(st.receiver_id)
        st_amt = Decimal(str(st.amount)).quantize(MONEY_QUANT)
        net[st.payer_id] += st_amt
        net[st.receiver_id] -= st_amt

    result = []
    for uid in sorted(net.keys()):
        info = user_info[uid]
        bal = net[uid].quantize(MONEY_QUANT)
        result.append(
            {
                **info,
                "total_paid": f"{paid[uid]:.2f}",
                "total_share": f"{share[uid]:.2f}",
                "net_balance": f"{bal:.2f}",
                "net_balance_num": float(bal),
            }
        )

    return {
        "group_id": group_id,
        "balances": result,
        "net_map": {uid: net[uid].quantize(MONEY_QUANT) for uid in sorted(net.keys())},
        "user_map": user_info,
    }


def simplify_debts(net_map, user_map=None):
    """
    Deterministic minimum-cash-flow debt simplification algorithm.

    Preserves every user's exact net balance while minimizing transactions (at most N - 1).
    First matches exact offsetting creditor/debtor pairs when available, then greedily matches
    the largest debtor with the largest creditor using max-heaps (deterministic tie-break by user_id).
    """
    creditors = []  # (user_id, Decimal > 0)
    debtors = []    # (user_id, Decimal > 0 representing debt)

    for uid, raw_bal in sorted(net_map.items()):
        bal = Decimal(str(raw_bal)).quantize(MONEY_QUANT)
        if bal > ZERO:
            creditors.append([uid, bal])
        elif bal < ZERO:
            debtors.append([uid, -bal])

    transactions = []

    # Step 1: Exact match pass (reduces two nodes per transaction)
    creditors.sort(key=lambda x: (-x[1], x[0]))
    debtors.sort(key=lambda x: (-x[1], x[0]))

    rem_creditors = []
    used_debtors = set()
    for cid, camt in creditors:
        matched = False
        for idx, (did, damt) in enumerate(debtors):
            if idx not in used_debtors and damt == camt:
                used_debtors.add(idx)
                transactions.append((did, cid, camt))
                matched = True
                break
        if not matched:
            rem_creditors.append([cid, camt])

    rem_debtors = [debtors[i] for i in range(len(debtors)) if i not in used_debtors]

    # Step 2: Max-heap greedy matching (-amount, user_id)
    cred_heap = [(-amt, uid) for uid, amt in rem_creditors]
    debt_heap = [(-amt, uid) for uid, amt in rem_debtors]
    heapq.heapify(cred_heap)
    heapq.heapify(debt_heap)

    while cred_heap and debt_heap:
        neg_camt, cid = heapq.heappop(cred_heap)
        neg_damt, did = heapq.heappop(debt_heap)
        camt = -neg_camt
        damt = -neg_damt

        transfer = min(camt, damt).quantize(MONEY_QUANT)
        if transfer > ZERO:
            transactions.append((did, cid, transfer))

        left_c = (camt - transfer).quantize(MONEY_QUANT)
        left_d = (damt - transfer).quantize(MONEY_QUANT)

        if left_c > ZERO:
            heapq.heappush(cred_heap, (-left_c, cid))
        if left_d > ZERO:
            heapq.heappush(debt_heap, (-left_d, did))

    # Format deterministically
    transactions.sort(key=lambda t: (-t[2], t[0], t[1]))
    formatted = []
    for payer_id, receiver_id, amount in transactions:
        payer_name = user_map.get(payer_id, {}).get("name") if user_map else f"User {payer_id}"
        receiver_name = user_map.get(receiver_id, {}).get("name") if user_map else f"User {receiver_id}"
        formatted.append(
            {
                "payer_id": payer_id,
                "payer_name": payer_name,
                "receiver_id": receiver_id,
                "receiver_name": receiver_name,
                "amount": f"{amount:.2f}",
                "amount_num": float(amount),
            }
        )
    return formatted


def calculate_user_overall_balances(user_id):
    """Aggregate balances across all active groups for a single user."""
    memberships = GroupMember.query.filter_by(user_id=user_id, membership_status="active").all()
    you_are_owed = ZERO
    you_owe = ZERO
    group_summaries = []

    for m in memberships:
        res = calculate_group_balances(m.group_id)
        user_net = res["net_map"].get(user_id, ZERO)
        if user_net > ZERO:
            you_are_owed += user_net
        elif user_net < ZERO:
            you_owe += -user_net

        suggested = simplify_debts(res["net_map"], res["user_map"])
        user_pending = [
            tx for tx in suggested if tx["payer_id"] == user_id or tx["receiver_id"] == user_id
        ]
        group_summaries.append(
            {
                "group_id": m.group_id,
                "group_name": m.group.name if m.group else "",
                "group_type": m.group.group_type if m.group else "",
                "net_balance": f"{user_net:.2f}",
                "net_balance_num": float(user_net),
                "pending_settlements": user_pending,
            }
        )

    total_balance = (you_are_owed - you_owe).quantize(MONEY_QUANT)
    return {
        "total_balance": f"{total_balance:.2f}",
        "total_balance_num": float(total_balance),
        "you_are_owed": f"{you_are_owed:.2f}",
        "you_are_owed_num": float(you_are_owed),
        "you_owe": f"{you_owe:.2f}",
        "you_owe_num": float(you_owe),
        "groups": group_summaries,
    }
