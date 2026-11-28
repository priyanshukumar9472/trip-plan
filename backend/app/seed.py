from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
import click

from app.extensions import db
from app.models.expense import Expense
from app.models.expense_split import ExpenseSplit
from app.models.group import Group
from app.models.group_member import GroupMember
from app.models.notification import Notification
from app.models.settlement import Settlement
from app.models.user import User
from app.services.expense_service import compute_splits


def seed_demo_data():
    """
    Insert clearly labeled development-only demo data.
    Refuses to run if demo users already exist.
    """
    if User.query.filter_by(email="aarav.demo@smartsplit.local").first():
        return False, "Demo data already exists in the database."

    demo_users = [
        User(name="Aarav Sharma (Demo)", email="aarav.demo@smartsplit.local"),
        User(name="Diya Patel (Demo)", email="diya.demo@smartsplit.local"),
        User(name="Rohan Verma (Demo)", email="rohan.demo@smartsplit.local"),
        User(name="Sneha Iyer (Demo)", email="sneha.demo@smartsplit.local"),
    ]
    for u in demo_users:
        u.set_password("DemoPass123!")
        db.session.add(u)
    db.session.flush()

    aarav, diya, rohan, sneha = demo_users

    # Group 1: Hostel
    hostel = Group(
        name="Hostel Block B - Room 304",
        description="Monthly hostel groceries, WiFi, and late-night snacks",
        group_type="Hostel",
        created_by=aarav.id,
    )
    # Group 2: Trip
    trip = Group(
        name="Manali Winter Trip",
        description="Cab, homestay, and meals for the 4-day Manali trip",
        group_type="Trip",
        created_by=diya.id,
    )
    db.session.add_all([hostel, trip])
    db.session.flush()

    for idx, u in enumerate([aarav, diya, rohan, sneha]):
        db.session.add(GroupMember(group_id=hostel.id, user_id=u.id, role="admin" if idx == 0 else "member"))
        db.session.add(GroupMember(group_id=trip.id, user_id=u.id, role="admin" if u.id == diya.id else "member"))
    db.session.flush()

    hostel_ids = {u.id for u in demo_users}
    today = date.today()

    # Expense 1: Equal Split
    e1_amt = Decimal("1600.00")
    e1 = Expense(
        group_id=hostel.id,
        paid_by=aarav.id,
        title="Hostel Fiber WiFi & Router",
        description="Monthly broadband plan split equally",
        amount=e1_amt,
        category="Utilities & WiFi",
        expense_date=today - timedelta(days=12),
        split_type="equal",
    )
    db.session.add(e1)
    db.session.flush()
    for sp in compute_splits(e1_amt, "equal", [{"user_id": uid} for uid in hostel_ids], hostel_ids):
        db.session.add(ExpenseSplit(expense_id=e1.id, user_id=sp["user_id"], amount=sp["amount"], percentage=sp["percentage"]))

    # Expense 2: Unequal Split
    e2_amt = Decimal("1450.00")
    e2 = Expense(
        group_id=hostel.id,
        paid_by=rohan.id,
        title="BigBasket Weekly Groceries",
        description="Fruits, coffee, and snacks with custom shares",
        amount=e2_amt,
        category="Groceries",
        expense_date=today - timedelta(days=5),
        split_type="unequal",
    )
    db.session.add(e2)
    db.session.flush()
    unequal_payload = [
        {"user_id": aarav.id, "amount": "450.00"},
        {"user_id": diya.id, "amount": "350.00"},
        {"user_id": rohan.id, "amount": "400.00"},
        {"user_id": sneha.id, "amount": "250.00"},
    ]
    for sp in compute_splits(e2_amt, "unequal", unequal_payload, hostel_ids):
        db.session.add(ExpenseSplit(expense_id=e2.id, user_id=sp["user_id"], amount=sp["amount"], percentage=sp["percentage"]))

    # Expense 3: Percentage Split in Trip
    e3_amt = Decimal("9600.00")
    e3 = Expense(
        group_id=trip.id,
        paid_by=diya.id,
        title="Riverside Homestay Booking",
        description="2 nights stay in Old Manali",
        amount=e3_amt,
        category="Travel & Transport",
        expense_date=today - timedelta(days=20),
        split_type="percentage",
    )
    db.session.add(e3)
    db.session.flush()
    pct_payload = [
        {"user_id": aarav.id, "percentage": "25.00"},
        {"user_id": diya.id, "percentage": "30.00"},
        {"user_id": rohan.id, "percentage": "25.00"},
        {"user_id": sneha.id, "percentage": "20.00"},
    ]
    for sp in compute_splits(e3_amt, "percentage", pct_payload, hostel_ids):
        db.session.add(ExpenseSplit(expense_id=e3.id, user_id=sp["user_id"], amount=sp["amount"], percentage=sp["percentage"]))

    # Expense 4: Trip food
    e4_amt = Decimal("2200.00")
    e4 = Expense(
        group_id=trip.id,
        paid_by=sneha.id,
        title="Cafe Dinner at Mall Road",
        description="Group dinner after Solang Valley",
        amount=e4_amt,
        category="Food & Dining",
        expense_date=today - timedelta(days=18),
        split_type="equal",
    )
    db.session.add(e4)
    db.session.flush()
    for sp in compute_splits(e4_amt, "equal", [{"user_id": uid} for uid in hostel_ids], hostel_ids):
        db.session.add(ExpenseSplit(expense_id=e4.id, user_id=sp["user_id"], amount=sp["amount"], percentage=sp["percentage"]))

    # Sample Settlement
    s1 = Settlement(
        group_id=trip.id,
        payer_id=aarav.id,
        receiver_id=diya.id,
        amount=Decimal("1000.00"),
        payment_method="UPI",
        reference="UPI-DEMO-9081",
        status="completed",
        settled_at=datetime.now(timezone.utc) - timedelta(days=2),
    )
    db.session.add(s1)

    db.session.add(
        Notification(
            user_id=aarav.id,
            title="Demo Workspace Ready",
            message="Explore Hostel Block B and Manali Winter Trip sample expenses and settlements.",
            notification_type="general",
        )
    )
    db.session.commit()
    return True, "Development demo data seeded successfully."


def register_seed_commands(app):
    @app.cli.command("seed-demo")
    def seed_demo_command():
        """Seed clearly labeled development-only demo records."""
        if app.config.get("FLASK_ENV") == "production":
            click.echo("Refusing to seed demo accounts in production mode.")
            return
        ok, msg = seed_demo_data()
        click.echo(msg)
