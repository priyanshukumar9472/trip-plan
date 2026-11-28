from app.extensions import db
from app.models import utcnow


class ExpenseSplit(db.Model):
    __tablename__ = "expense_splits"
    __table_args__ = (
        db.UniqueConstraint("expense_id", "user_id", name="uq_expense_splits_expense_user"),
        db.CheckConstraint("amount >= 0", name="ck_expense_splits_amount_non_negative"),
    )

    id = db.Column(db.Integer, primary_key=True)
    expense_id = db.Column(db.Integer, db.ForeignKey("expenses.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)
    amount = db.Column(db.Numeric(12, 2), nullable=False)
    percentage = db.Column(db.Numeric(5, 2), nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)

    expense = db.relationship("Expense", back_populates="splits")
    user = db.relationship("User", back_populates="expense_splits")

    def to_dict(self):
        return {
            "id": self.id,
            "expense_id": self.expense_id,
            "user_id": self.user_id,
            "user_name": self.user.name if self.user else None,
            "amount": f"{self.amount:.2f}",
            "amount_num": float(self.amount),
            "percentage": f"{self.percentage:.2f}" if self.percentage is not None else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
