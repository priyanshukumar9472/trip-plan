from app.extensions import db
from app.models import utcnow


class GroupMember(db.Model):
    __tablename__ = "group_members"
    __table_args__ = (
        db.UniqueConstraint("group_id", "user_id", name="uq_group_members_group_user"),
        db.Index("ix_group_members_group_status", "group_id", "membership_status"),
    )

    id = db.Column(db.Integer, primary_key=True)
    group_id = db.Column(db.Integer, db.ForeignKey("groups.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)
    role = db.Column(db.String(20), nullable=False, default="member")
    joined_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)
    membership_status = db.Column(db.String(20), nullable=False, default="active")

    group = db.relationship("Group", back_populates="members")
    user = db.relationship("User", back_populates="memberships")

    def to_dict(self):
        return {
            "id": self.id,
            "group_id": self.group_id,
            "user_id": self.user_id,
            "name": self.user.name if self.user else None,
            "email": self.user.email if self.user else None,
            "profile_image": self.user.profile_image if self.user else None,
            "role": self.role,
            "membership_status": self.membership_status,
            "joined_at": self.joined_at.isoformat() if self.joined_at else None,
        }
