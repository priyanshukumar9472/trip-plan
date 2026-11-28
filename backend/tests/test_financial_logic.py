from datetime import date, datetime, timezone
from decimal import Decimal
import pytest

from app.extensions import db
from app.models.expense import Expense
from app.models.expense_payer import ExpensePayer
from app.models.expense_split import ExpenseSplit
from app.models.group import Group
from app.models.group_member import GroupMember
from app.models.settlement import Settlement
from app.models.user import User
from app.services.balance_service import calculate_group_balances, simplify_debts
from app.services.expense_service import compute_payers, compute_splits
from app.services.settlement_service import record_settlement


def _create_users(names):
    users = []
    for idx, name in enumerate(names):
        u = User(name=name, email=f"{name.lower()}_{idx}@test.local")
        u.set_password("Password123!")
        db.session.add(u)
        users.append(u)
    db.session.flush()
    return users


def _create_group_with_members(users, group_name="Test Group"):
    grp = Group(name=group_name, group_type="Hostel", created_by=users[0].id)
    db.session.add(grp)
    db.session.flush()
    for i, u in enumerate(users):
        db.session.add(GroupMember(group_id=grp.id, user_id=u.id, role="admin" if i == 0 else "member"))
    db.session.flush()
    return grp


def _add_expense(group, payer, title, amount, split_type, participants):
    valid_ids = {m.user_id for m in GroupMember.query.filter_by(group_id=group.id, membership_status="active").all()}
    amt_dec = Decimal(str(amount))
    splits = compute_splits(amt_dec, split_type, participants, valid_ids)
    exp = Expense(
        group_id=group.id,
        paid_by=payer.id,
        title=title,
        amount=amt_dec,
        category="Food & Dining",
        expense_date=date.today(),
        split_type=split_type,
    )
    db.session.add(exp)
    db.session.flush()
    for sp in splits:
        db.session.add(ExpenseSplit(expense_id=exp.id, user_id=sp["user_id"], amount=sp["amount"], percentage=sp["percentage"]))
    db.session.flush()
    return exp


def test_equal_split_two_members(app):
    u1, u2 = _create_users(["Alice", "Bob"])
    grp = _create_group_with_members([u1, u2])
    _add_expense(grp, u1, "Lunch", "500.00", "equal", [{"user_id": u1.id}, {"user_id": u2.id}])
    db.session.commit()

    bal = calculate_group_balances(grp.id)
    assert bal["net_map"][u1.id] == Decimal("250.00")
    assert bal["net_map"][u2.id] == Decimal("-250.00")
    assert sum(bal["net_map"].values()) == Decimal("0.00")

    txs = simplify_debts(bal["net_map"], bal["user_map"])
    assert len(txs) == 1
    assert txs[0]["payer_id"] == u2.id
    assert txs[0]["receiver_id"] == u1.id
    assert txs[0]["amount"] == "250.00"


def test_equal_split_three_members_with_rounding(app):
    u1, u2, u3 = _create_users(["A", "B", "C"])
    grp = _create_group_with_members([u1, u2, u3])
    # 100.00 / 3 -> 33.34, 33.33, 33.33 deterministically by user_id
    exp = _add_expense(grp, u1, "Auto Ride", "100.00", "equal", [{"user_id": u3.id}, {"user_id": u1.id}, {"user_id": u2.id}])
    db.session.commit()

    split_sum = sum((s.amount for s in exp.splits), Decimal("0.00"))
    assert split_sum == Decimal("100.00")
    bal = calculate_group_balances(grp.id)
    assert sum(bal["net_map"].values()) == Decimal("0.00")
    # u1 paid 100.00 and share is 33.34 -> +66.66
    assert bal["net_map"][u1.id] == Decimal("66.66")
    assert bal["net_map"][u2.id] == Decimal("-33.33")
    assert bal["net_map"][u3.id] == Decimal("-33.33")


def test_unequal_split_and_validation(app):
    u1, u2, u3 = _create_users(["A", "B", "C"])
    grp = _create_group_with_members([u1, u2, u3])

    with pytest.raises(ValueError, match="must equal expense amount"):
        compute_splits("100.00", "unequal", [{"user_id": u1.id, "amount": "60.00"}, {"user_id": u2.id, "amount": "30.00"}], {u1.id, u2.id, u3.id})

    with pytest.raises(ValueError, match="cannot be negative"):
        compute_splits("100.00", "unequal", [{"user_id": u1.id, "amount": "-10.00"}, {"user_id": u2.id, "amount": "110.00"}], {u1.id, u2.id, u3.id})

    _add_expense(
        grp,
        u2,
        "Groceries",
        "1000.00",
        "unequal",
        [{"user_id": u1.id, "amount": "500.00"}, {"user_id": u2.id, "amount": "300.00"}, {"user_id": u3.id, "amount": "200.00"}],
    )
    db.session.commit()

    bal = calculate_group_balances(grp.id)
    assert bal["net_map"][u1.id] == Decimal("-500.00")
    assert bal["net_map"][u2.id] == Decimal("700.00")
    assert bal["net_map"][u3.id] == Decimal("-200.00")
    assert sum(bal["net_map"].values()) == Decimal("0.00")


def test_percentage_split_rounding_and_validation(app):
    u1, u2, u3 = _create_users(["A", "B", "C"])
    grp = _create_group_with_members([u1, u2, u3])

    with pytest.raises(ValueError, match="100.00%"):
        compute_splits(
            "100.00",
            "percentage",
            [{"user_id": u1.id, "percentage": "50"}, {"user_id": u2.id, "percentage": "40"}],
            {u1.id, u2.id, u3.id},
        )

    # 33.33 + 33.33 + 33.34 = 100.00 on 101.00
    exp = _add_expense(
        grp,
        u3,
        "Snacks",
        "101.00",
        "percentage",
        [
            {"user_id": u1.id, "percentage": "33.33"},
            {"user_id": u2.id, "percentage": "33.33"},
            {"user_id": u3.id, "percentage": "33.34"},
        ],
    )
    db.session.commit()
    assert sum((s.amount for s in exp.splits), Decimal("0.00")) == Decimal("101.00")
    bal = calculate_group_balances(grp.id)
    assert sum(bal["net_map"].values()) == Decimal("0.00")


def test_multiple_payers_and_debt_simplification(app):
    u1, u2, u3, u4 = _create_users(["U1", "U2", "U3", "U4"])
    grp = _create_group_with_members([u1, u2, u3, u4])
    all_p = [{"user_id": u.id} for u in (u1, u2, u3, u4)]

    # U1 pays 400 (each owes 100 -> U1 +300, U2 -100, U3 -100, U4 -100)
    _add_expense(grp, u1, "Cab", "400.00", "equal", all_p)
    # U2 pays 200 (each owes 50 -> U1 +250, U2 +50, U3 -150, U4 -150)
    _add_expense(grp, u2, "Snacks", "200.00", "equal", all_p)
    db.session.commit()

    bal = calculate_group_balances(grp.id)
    assert bal["net_map"][u1.id] == Decimal("250.00")
    assert bal["net_map"][u2.id] == Decimal("50.00")
    assert bal["net_map"][u3.id] == Decimal("-150.00")
    assert bal["net_map"][u4.id] == Decimal("-150.00")
    assert sum(bal["net_map"].values()) == Decimal("0.00")

    txs = simplify_debts(bal["net_map"], bal["user_map"])
    # At most N-1 = 3 transactions and preserves every member's exact net balance
    assert len(txs) <= 3
    reconstructed = {uid: Decimal("0.00") for uid in bal["net_map"]}
    for tx in txs:
        amt = Decimal(tx["amount"])
        reconstructed[tx["payer_id"]] -= amt
        reconstructed[tx["receiver_id"]] += amt
    assert reconstructed == bal["net_map"]


def test_zero_balances_and_multiple_settlements(app):
    u1, u2 = _create_users(["A", "B"])
    grp = _create_group_with_members([u1, u2])

    # Zero expenses -> zero balances -> no suggested settlements
    bal0 = calculate_group_balances(grp.id)
    assert bal0["net_map"] == {u1.id: Decimal("0.00"), u2.id: Decimal("0.00")}
    assert simplify_debts(bal0["net_map"]) == []

    _add_expense(grp, u1, "Rent", "1000.00", "equal", [{"user_id": u1.id}, {"user_id": u2.id}])
    db.session.commit()

    # Partial settlement 1
    record_settlement(grp.id, u2.id, u2.id, u1.id, "200.00", "UPI", "REF1", confirmed=True)
    bal1 = calculate_group_balances(grp.id)
    assert bal1["net_map"][u1.id] == Decimal("300.00")
    assert bal1["net_map"][u2.id] == Decimal("-300.00")

    # Partial settlement 2
    record_settlement(grp.id, u2.id, u2.id, u1.id, "300.00", "UPI", "REF2", confirmed=True)
    bal2 = calculate_group_balances(grp.id)
    assert bal2["net_map"][u1.id] == Decimal("0.00")
    assert bal2["net_map"][u2.id] == Decimal("0.00")
    assert simplify_debts(bal2["net_map"]) == []


def test_expense_modification_recalculates_balances(app):
    u1, u2 = _create_users(["A", "B"])
    grp = _create_group_with_members([u1, u2])
    exp = _add_expense(grp, u1, "Dinner", "400.00", "equal", [{"user_id": u1.id}, {"user_id": u2.id}])
    db.session.commit()

    assert calculate_group_balances(grp.id)["net_map"][u2.id] == Decimal("-200.00")

    # Modify expense amount to 600 and recalculate splits
    exp.amount = Decimal("600.00")
    ExpenseSplit.query.filter_by(expense_id=exp.id).delete()
    for sp in compute_splits("600.00", "equal", [{"user_id": u1.id}, {"user_id": u2.id}], {u1.id, u2.id}):
        db.session.add(ExpenseSplit(expense_id=exp.id, user_id=sp["user_id"], amount=sp["amount"], percentage=sp["percentage"]))
    db.session.commit()

    bal = calculate_group_balances(grp.id)
    assert bal["net_map"][u1.id] == Decimal("300.00")
    assert bal["net_map"][u2.id] == Decimal("-300.00")


def test_duplicate_participant_rejected(app):
    with pytest.raises(ValueError, match="Duplicate participants"):
        compute_splits("100.00", "equal", [{"user_id": 1}, {"user_id": 1}], {1, 2})


def test_multiple_payers_single_expense(app):
    u1, u2, u3 = _create_users(["Multi1", "Multi2", "Multi3"])
    grp = _create_group_with_members([u1, u2, u3])
    valid_ids = {u1.id, u2.id, u3.id}

    # Bill of 600.00: u1 pays 400.00, u2 pays 200.00. Split equal: each share is 200.00
    total_amt = Decimal("600.00")
    computed_p = compute_payers(total_amt, [{"user_id": u1.id, "amount": "400.00"}, {"user_id": u2.id, "amount": "200.00"}], u1.id, valid_ids)
    computed_s = compute_splits(total_amt, "equal", [{"user_id": u1.id}, {"user_id": u2.id}, {"user_id": u3.id}], valid_ids)

    exp = Expense(
        group_id=grp.id,
        paid_by=computed_p[0]["user_id"],
        title="Group Feast",
        amount=total_amt,
        category="Food & Dining",
        expense_date=date.today(),
        split_type="equal",
    )
    db.session.add(exp)
    db.session.flush()

    for p in computed_p:
        db.session.add(ExpensePayer(expense_id=exp.id, user_id=p["user_id"], amount=p["amount"]))
    for sp in computed_s:
        db.session.add(ExpenseSplit(expense_id=exp.id, user_id=sp["user_id"], amount=sp["amount"], percentage=sp["percentage"]))
    db.session.commit()

    bal = calculate_group_balances(grp.id)
    # u1: paid 400, owes 200 -> net +200
    # u2: paid 200, owes 200 -> net 0
    # u3: paid 0, owes 200 -> net -200
    assert bal["net_map"][u1.id] == Decimal("200.00")
    assert bal["net_map"][u2.id] == Decimal("0.00")
    assert bal["net_map"][u3.id] == Decimal("-200.00")
    assert sum(bal["net_map"].values()) == Decimal("0.00")

    txs = simplify_debts(bal["net_map"], bal["user_map"])
    assert len(txs) == 1
    assert txs[0]["payer_id"] == u3.id
    assert txs[0]["receiver_id"] == u1.id
    assert txs[0]["amount"] == "200.00"


def test_expense_deletion_and_cascade_cleanup(app):
    u1, u2 = _create_users(["Del1", "Del2"])
    grp = _create_group_with_members([u1, u2])
    exp = _add_expense(grp, u1, "Temporary Lunch", "300.00", "equal", [{"user_id": u1.id}, {"user_id": u2.id}])
    db.session.commit()

    exp_id = exp.id
    assert ExpenseSplit.query.filter_by(expense_id=exp_id).count() == 2
    assert calculate_group_balances(grp.id)["net_map"][u1.id] == Decimal("150.00")

    # Delete expense
    db.session.delete(exp)
    db.session.commit()

    # Verify cascade deletion (no orphaned splits)
    assert ExpenseSplit.query.filter_by(expense_id=exp_id).count() == 0
    bal_after = calculate_group_balances(grp.id)
    assert bal_after["net_map"][u1.id] == Decimal("0.00")
    assert bal_after["net_map"][u2.id] == Decimal("0.00")


def test_multiple_payers_validation(app):
    with pytest.raises(ValueError, match="Sum of payer amounts"):
        compute_payers(Decimal("500.00"), [{"user_id": 1, "amount": "200.00"}, {"user_id": 2, "amount": "200.00"}], 1, {1, 2})

    with pytest.raises(ValueError, match="not an active member"):
        compute_payers(Decimal("500.00"), [{"user_id": 99, "amount": "500.00"}], 1, {1, 2})

    with pytest.raises(ValueError, match="Duplicate payers"):
        compute_payers(Decimal("500.00"), [{"user_id": 1, "amount": "250.00"}, {"user_id": 1, "amount": "250.00"}], 1, {1, 2})

