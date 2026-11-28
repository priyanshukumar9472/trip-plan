from werkzeug.security import check_password_hash, generate_password_hash

from app.extensions import db
from app.models import utcnow


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(255), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    profile_image = db.Column(db.String(500), nullable=True)

    # Notification preferences
    notify_expense_added = db.Column(db.Boolean, default=True, nullable=False)
    notify_member_added = db.Column(db.Boolean, default=True, nullable=False)
    notify_settlement = db.Column(db.Boolean, default=True, nullable=False)
    notify_group_updates = db.Column(db.Boolean, default=True, nullable=False)

    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = db.Column(db.DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)
    is_active = db.Column(db.Boolean, default=True, nullable=False, index=True)

    # Relationships
    created_groups = db.relationship("Group", back_populates="creator", foreign_keys="Group.created_by")
    memberships = db.relationship("GroupMember", back_populates="user", cascade="all, delete-orphan")
    paid_expenses = db.relationship("Expense", back_populates="payer", foreign_keys="Expense.paid_by")
    expense_splits = db.relationship("ExpenseSplit", back_populates="user")
    notifications = db.relationship("Notification", back_populates="user", cascade="all, delete-orphan")

    def set_password(self, raw_password):
        self.password_hash = generate_password_hash(raw_password)

    def check_password(self, raw_password):
        return check_password_hash(self.password_hash, raw_password)

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "profile_image": self.profile_image,
            "is_active": self.is_active,
            "notification_preferences": {
                "expense_added": self.notify_expense_added,
                "member_added": self.notify_member_added,
                "settlement": self.notify_settlement,
                "group_updates": self.notify_group_updates,
            },
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
