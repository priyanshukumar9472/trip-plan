from app.extensions import db
from app.models import utcnow


class Expense(db.Model):
    __tablename__ = "expenses"
    __table_args__ = (
        db.CheckConstraint("amount > 0", name="ck_expenses_amount_positive"),
        db.Index("ix_expenses_group_date", "group_id", "expense_date"),
    )

    id = db.Column(db.Integer, primary_key=True)
    group_id = db.Column(db.Integer, db.ForeignKey("groups.id", ondelete="CASCADE"), nullable=False, index=True)
    paid_by = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)
    title = db.Column(db.String(160), nullable=False)
    description = db.Column(db.Text, nullable=True)
    amount = db.Column(db.Numeric(12, 2), nullable=False)
    category = db.Column(db.String(60), nullable=False, default="Other", index=True)
    expense_date = db.Column(db.Date, nullable=False, index=True)
    split_type = db.Column(db.String(20), nullable=False, default="equal")
    settlement_status = db.Column(db.String(30), nullable=False, default="unsettled", index=True)
    receipt_path = db.Column(db.String(500), nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = db.Column(db.DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    group = db.relationship("Group", back_populates="expenses")
    payer = db.relationship("User", back_populates="paid_expenses", foreign_keys=[paid_by])
    payers = db.relationship("ExpensePayer", back_populates="expense", cascade="all, delete-orphan")
    splits = db.relationship("ExpenseSplit", back_populates="expense", cascade="all, delete-orphan")

    def to_dict(self):
        payer_list = [p.to_dict() for p in self.payers] if self.payers else []
        return {
            "id": self.id,
            "group_id": self.group_id,
            "group_name": self.group.name if self.group else None,
            "paid_by": self.paid_by,
            "paid_by_name": self.payer.name if self.payer else None,
            "payers": payer_list,
            "is_multiple_payers": len(payer_list) > 1,
            "title": self.title,
            "description": self.description or "",
            "amount": f"{self.amount:.2f}",
            "amount_num": float(self.amount),
            "category": self.category,
            "expense_date": self.expense_date.isoformat() if self.expense_date else None,
            "split_type": self.split_type,
            "settlement_status": self.settlement_status,
            "receipt_path": self.receipt_path,
            "splits": [s.to_dict() for s in self.splits],
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
