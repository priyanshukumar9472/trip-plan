from app.extensions import db
from app.models import utcnow


class Settlement(db.Model):
    __tablename__ = "settlements"
    __table_args__ = (
        db.CheckConstraint("amount > 0", name="ck_settlements_amount_positive"),
        db.CheckConstraint("payer_id != receiver_id", name="ck_settlements_distinct_users"),
        db.Index("ix_settlements_group_status", "group_id", "status"),
    )

    id = db.Column(db.Integer, primary_key=True)
    group_id = db.Column(db.Integer, db.ForeignKey("groups.id", ondelete="CASCADE"), nullable=False, index=True)
    payer_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)
    receiver_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)
    amount = db.Column(db.Numeric(12, 2), nullable=False)
    payment_method = db.Column(db.String(40), nullable=False, default="UPI")
    reference = db.Column(db.String(120), nullable=True)
    status = db.Column(db.String(20), nullable=False, default="completed")
    settled_at = db.Column(db.DateTime(timezone=True), nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)

    group = db.relationship("Group", back_populates="settlements")
    payer = db.relationship("User", foreign_keys=[payer_id])
    receiver = db.relationship("User", foreign_keys=[receiver_id])

    def to_dict(self):
        return {
            "id": self.id,
            "group_id": self.group_id,
            "group_name": self.group.name if self.group else None,
            "payer_id": self.payer_id,
            "payer_name": self.payer.name if self.payer else None,
            "receiver_id": self.receiver_id,
            "receiver_name": self.receiver.name if self.receiver else None,
            "amount": f"{self.amount:.2f}",
            "amount_num": float(self.amount),
            "payment_method": self.payment_method,
            "reference": self.reference or "",
            "status": self.status,
            "settled_at": self.settled_at.isoformat() if self.settled_at else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
