from app.extensions import db
from app.models import utcnow


class Group(db.Model):
    __tablename__ = "groups"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    description = db.Column(db.Text, nullable=True)
    group_type = db.Column(db.String(40), nullable=False, default="Hostel", index=True)
    created_by = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = db.Column(db.DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    creator = db.relationship("User", back_populates="created_groups", foreign_keys=[created_by])
    members = db.relationship("GroupMember", back_populates="group", cascade="all, delete-orphan")
    expenses = db.relationship("Expense", back_populates="group", cascade="all, delete-orphan")
    settlements = db.relationship("Settlement", back_populates="group", cascade="all, delete-orphan")

    def to_dict(self, include_members=False):
        data = {
            "id": self.id,
            "name": self.name,
            "description": self.description or "",
            "group_type": self.group_type,
            "created_by": self.created_by,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
        if include_members:
            data["members"] = [m.to_dict() for m in self.members if m.membership_status == "active"]
        return data
