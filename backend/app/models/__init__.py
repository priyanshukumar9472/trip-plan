from datetime import datetime, timezone

from app.extensions import db


def utcnow():
    return datetime.now(timezone.utc)


def ensure_utc(dt):
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


from app.models.user import User
from app.models.group import Group
from app.models.group_member import GroupMember
from app.models.expense import Expense
from app.models.expense_payer import ExpensePayer
from app.models.expense_split import ExpenseSplit
from app.models.settlement import Settlement
from app.models.notification import Notification
from app.models.password_reset_token import PasswordResetToken
from app.models.audit_log import AuditLog
from app.models.trip import (
    Trip,
    TripMember,
    TripDestination,
    TripItinerary,
    TripActivity,
    TripBudget,
    TripSavings,
    TripSavingsContribution,
    TripExpense,
)

__all__ = [
    "db",
    "utcnow",
    "ensure_utc",
    "User",
    "Group",
    "GroupMember",
    "Expense",
    "ExpenseSplit",
    "Settlement",
    "Notification",
    "PasswordResetToken",
    "AuditLog",
    "Trip",
    "TripMember",
    "TripDestination",
    "TripItinerary",
    "TripActivity",
    "TripBudget",
    "TripSavings",
    "TripSavingsContribution",
    "TripExpense",
]
