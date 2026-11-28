from decimal import Decimal
from app.extensions import db
from app.models import utcnow, ensure_utc


class Trip(db.Model):
    __tablename__ = "trips"
    __table_args__ = (
        db.Index("ix_trips_user_status", "user_id", "status"),
        db.Index("ix_trips_dates", "start_date", "end_date"),
    )

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    group_id = db.Column(db.Integer, db.ForeignKey("groups.id", ondelete="SET NULL"), nullable=True, index=True)
    title = db.Column(db.String(160), nullable=False)
    description = db.Column(db.Text, nullable=True)

    start_location = db.Column(db.String(120), nullable=False)
    destination_city = db.Column(db.String(120), nullable=False)
    destination_state_country = db.Column(db.String(120), nullable=True)

    budget_total = db.Column(db.Numeric(12, 2), nullable=False, default=0.00)
    budget_per_person = db.Column(db.Numeric(12, 2), nullable=False, default=0.00)
    num_travelers = db.Column(db.Integer, nullable=False, default=1)

    start_date = db.Column(db.Date, nullable=False)
    end_date = db.Column(db.Date, nullable=False)
    num_days = db.Column(db.Integer, nullable=False, default=1)

    travel_preference = db.Column(db.String(60), nullable=False, default="Nature")
    travel_mode = db.Column(db.String(40), nullable=False, default="Train")
    accommodation_preference = db.Column(db.String(40), nullable=False, default="Standard")
    food_preference = db.Column(db.String(60), nullable=False, default="Any")

    cover_image = db.Column(db.String(500), nullable=True)
    status = db.Column(db.String(30), nullable=False, default="planning", index=True)

    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = db.Column(db.DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    # Relationships
    creator = db.relationship("User", foreign_keys=[user_id])
    group = db.relationship("Group", foreign_keys=[group_id])
    members = db.relationship("TripMember", back_populates="trip", cascade="all, delete-orphan", order_by="TripMember.id")
    destinations = db.relationship("TripDestination", back_populates="trip", cascade="all, delete-orphan", order_by="TripDestination.id")
    itineraries = db.relationship("TripItinerary", back_populates="trip", cascade="all, delete-orphan", order_by="TripItinerary.day_number")
    budgets = db.relationship("TripBudget", back_populates="trip", cascade="all, delete-orphan")
    savings = db.relationship("TripSavings", back_populates="trip", uselist=False, cascade="all, delete-orphan")
    trip_expenses = db.relationship("TripExpense", back_populates="trip", cascade="all, delete-orphan")

    def to_dict(self, include_details=False):
        data = {
            "id": self.id,
            "user_id": self.user_id,
            "group_id": self.group_id,
            "title": self.title,
            "description": self.description or "",
            "start_location": self.start_location,
            "destination_city": self.destination_city,
            "destination_state_country": self.destination_state_country or "",
            "budget_total": f"{self.budget_total:.2f}",
            "budget_total_num": float(self.budget_total),
            "budget_per_person": f"{self.budget_per_person:.2f}",
            "budget_per_person_num": float(self.budget_per_person),
            "num_travelers": self.num_travelers,
            "start_date": self.start_date.isoformat() if self.start_date else None,
            "end_date": self.end_date.isoformat() if self.end_date else None,
            "num_days": self.num_days,
            "travel_preference": self.travel_preference,
            "travel_mode": self.travel_mode,
            "accommodation_preference": self.accommodation_preference,
            "food_preference": self.food_preference,
            "cover_image": self.cover_image,
            "status": self.status,
            "member_count": len(self.members) if self.members else self.num_travelers,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
        if include_details:
            data["members"] = [m.to_dict() for m in self.members]
            data["destinations"] = [d.to_dict() for d in self.destinations]
            data["itineraries"] = [it.to_dict() for it in self.itineraries]
            data["budgets"] = [b.to_dict() for b in self.budgets]
            data["savings"] = self.savings.to_dict() if self.savings else None
            data["expenses"] = [te.to_dict() for te in self.trip_expenses]
        return data


class TripMember(db.Model):
    __tablename__ = "trip_members"
    __table_args__ = (
        db.UniqueConstraint("trip_id", "email", name="uq_trip_members_trip_email"),
        db.Index("ix_trip_members_user", "user_id"),
    )

    id = db.Column(db.Integer, primary_key=True)
    trip_id = db.Column(db.Integer, db.ForeignKey("trips.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(30), nullable=False, default="traveler")  # organizer, traveler
    target_contribution = db.Column(db.Numeric(12, 2), nullable=False, default=0.00)
    actual_contribution = db.Column(db.Numeric(12, 2), nullable=False, default=0.00)
    joined_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)

    trip = db.relationship("Trip", back_populates="members")
    user = db.relationship("User")

    def to_dict(self):
        return {
            "id": self.id,
            "trip_id": self.trip_id,
            "user_id": self.user_id,
            "name": self.name,
            "email": self.email,
            "role": self.role,
            "target_contribution": f"{self.target_contribution:.2f}",
            "target_contribution_num": float(self.target_contribution),
            "actual_contribution": f"{self.actual_contribution:.2f}",
            "actual_contribution_num": float(self.actual_contribution),
            "joined_at": self.joined_at.isoformat() if self.joined_at else None,
        }


class TripDestination(db.Model):
    __tablename__ = "trip_destinations"
    __table_args__ = (
        db.Index("ix_trip_destinations_category", "category"),
    )

    id = db.Column(db.Integer, primary_key=True)
    trip_id = db.Column(db.Integer, db.ForeignKey("trips.id", ondelete="CASCADE"), nullable=True, index=True)
    name = db.Column(db.String(140), nullable=False)
    state_country = db.Column(db.String(120), nullable=False)
    category = db.Column(db.String(60), nullable=False)  # Mountains, Beaches, Adventure, Historical places, etc.
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    description = db.Column(db.Text, nullable=True)

    estimated_daily_cost_budget = db.Column(db.Numeric(10, 2), nullable=False, default=1200.00)
    estimated_daily_cost_standard = db.Column(db.Numeric(10, 2), nullable=False, default=2500.00)
    estimated_daily_cost_premium = db.Column(db.Numeric(10, 2), nullable=False, default=5500.00)

    best_time_to_visit = db.Column(db.String(120), nullable=True)
    popular_attractions = db.Column(db.JSON, nullable=True, default=list)
    image_url = db.Column(db.String(500), nullable=True)

    recommendation_score = db.Column(db.Float, nullable=False, default=0.0)
    recommendation_reason = db.Column(db.Text, nullable=True)
    is_selected = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)

    trip = db.relationship("Trip", back_populates="destinations")

    def to_dict(self):
        return {
            "id": self.id,
            "trip_id": self.trip_id,
            "name": self.name,
            "state_country": self.state_country,
            "category": self.category,
            "latitude": self.latitude,
            "longitude": self.longitude,
            "description": self.description or "",
            "estimated_daily_cost_budget": float(self.estimated_daily_cost_budget),
            "estimated_daily_cost_standard": float(self.estimated_daily_cost_standard),
            "estimated_daily_cost_premium": float(self.estimated_daily_cost_premium),
            "best_time_to_visit": self.best_time_to_visit or "",
            "popular_attractions": self.popular_attractions or [],
            "image_url": self.image_url or "",
            "recommendation_score": round(self.recommendation_score, 1),
            "recommendation_reason": self.recommendation_reason or "",
            "is_selected": self.is_selected,
        }


class TripItinerary(db.Model):
    __tablename__ = "trip_itineraries"
    __table_args__ = (
        db.UniqueConstraint("trip_id", "day_number", name="uq_trip_itinerary_day"),
    )

    id = db.Column(db.Integer, primary_key=True)
    trip_id = db.Column(db.Integer, db.ForeignKey("trips.id", ondelete="CASCADE"), nullable=False, index=True)
    day_number = db.Column(db.Integer, nullable=False)
    date = db.Column(db.Date, nullable=False)
    title = db.Column(db.String(160), nullable=False)
    theme_notes = db.Column(db.Text, nullable=True)
    accommodation_notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = db.Column(db.DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    trip = db.relationship("Trip", back_populates="itineraries")
    activities = db.relationship("TripActivity", back_populates="itinerary", cascade="all, delete-orphan", order_by="TripActivity.order_index")

    def to_dict(self):
        return {
            "id": self.id,
            "trip_id": self.trip_id,
            "day_number": self.day_number,
            "date": self.date.isoformat() if self.date else None,
            "title": self.title,
            "theme_notes": self.theme_notes or "",
            "accommodation_notes": self.accommodation_notes or "",
            "activities": [a.to_dict() for a in self.activities],
        }


class TripActivity(db.Model):
    __tablename__ = "trip_activities"
    __table_args__ = (
        db.Index("ix_trip_activities_slot", "itinerary_id", "time_slot"),
    )

    id = db.Column(db.Integer, primary_key=True)
    itinerary_id = db.Column(db.Integer, db.ForeignKey("trip_itineraries.id", ondelete="CASCADE"), nullable=False, index=True)
    time_slot = db.Column(db.String(20), nullable=False)  # morning, afternoon, evening
    title = db.Column(db.String(160), nullable=False)
    description = db.Column(db.Text, nullable=True)
    location_name = db.Column(db.String(140), nullable=True)
    latitude = db.Column(db.Float, nullable=True)
    longitude = db.Column(db.Float, nullable=True)
    estimated_cost = db.Column(db.Numeric(10, 2), nullable=False, default=0.00)
    activity_type = db.Column(db.String(40), nullable=False, default="Sightseeing")
    order_index = db.Column(db.Integer, nullable=False, default=0)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)

    itinerary = db.relationship("TripItinerary", back_populates="activities")

    def to_dict(self):
        return {
            "id": self.id,
            "itinerary_id": self.itinerary_id,
            "time_slot": self.time_slot,
            "title": self.title,
            "description": self.description or "",
            "location_name": self.location_name or "",
            "latitude": self.latitude,
            "longitude": self.longitude,
            "estimated_cost": f"{self.estimated_cost:.2f}",
            "estimated_cost_num": float(self.estimated_cost),
            "activity_type": self.activity_type,
            "order_index": self.order_index,
        }


class TripBudget(db.Model):
    __tablename__ = "trip_budgets"
    __table_args__ = (
        db.UniqueConstraint("trip_id", "category", name="uq_trip_budgets_category"),
    )

    id = db.Column(db.Integer, primary_key=True)
    trip_id = db.Column(db.Integer, db.ForeignKey("trips.id", ondelete="CASCADE"), nullable=False, index=True)
    category = db.Column(db.String(60), nullable=False)  # transportation, accommodation, food, local_transport, sightseeing, activities, shopping, emergency_reserve
    allocated_amount = db.Column(db.Numeric(12, 2), nullable=False, default=0.00)
    actual_spent = db.Column(db.Numeric(12, 2), nullable=False, default=0.00)
    notes = db.Column(db.String(255), nullable=True)
    updated_at = db.Column(db.DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    trip = db.relationship("Trip", back_populates="budgets")

    def to_dict(self):
        allocated = Decimal(str(self.allocated_amount))
        spent = Decimal(str(self.actual_spent))
        remaining = allocated - spent
        utilization_pct = float(round((spent / allocated * 100), 1)) if allocated > 0 else 0.0
        return {
            "id": self.id,
            "trip_id": self.trip_id,
            "category": self.category,
            "allocated_amount": f"{allocated:.2f}",
            "allocated_amount_num": float(allocated),
            "actual_spent": f"{spent:.2f}",
            "actual_spent_num": float(spent),
            "remaining": f"{remaining:.2f}",
            "remaining_num": float(remaining),
            "utilization_pct": utilization_pct,
            "notes": self.notes or "",
        }


class TripSavings(db.Model):
    __tablename__ = "trip_savings"

    id = db.Column(db.Integer, primary_key=True)
    trip_id = db.Column(db.Integer, db.ForeignKey("trips.id", ondelete="CASCADE"), unique=True, nullable=False, index=True)
    target_amount = db.Column(db.Numeric(12, 2), nullable=False, default=0.00)
    current_saved = db.Column(db.Numeric(12, 2), nullable=False, default=0.00)
    target_date = db.Column(db.Date, nullable=False)

    monthly_target = db.Column(db.Numeric(10, 2), nullable=False, default=0.00)
    weekly_target = db.Column(db.Numeric(10, 2), nullable=False, default=0.00)
    daily_target = db.Column(db.Numeric(10, 2), nullable=False, default=0.00)

    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = db.Column(db.DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    trip = db.relationship("Trip", back_populates="savings")
    contributions = db.relationship("TripSavingsContribution", back_populates="savings", cascade="all, delete-orphan", order_by="TripSavingsContribution.contribution_date.desc()")

    def to_dict(self):
        target = Decimal(str(self.target_amount))
        saved = Decimal(str(self.current_saved))
        remaining = max(target - saved, Decimal("0.00"))
        progress_pct = float(round((saved / target * 100), 1)) if target > 0 else 0.0
        return {
            "id": self.id,
            "trip_id": self.trip_id,
            "target_amount": f"{target:.2f}",
            "target_amount_num": float(target),
            "current_saved": f"{saved:.2f}",
            "current_saved_num": float(saved),
            "remaining_to_save": f"{remaining:.2f}",
            "remaining_to_save_num": float(remaining),
            "progress_pct": progress_pct,
            "target_date": self.target_date.isoformat() if self.target_date else None,
            "monthly_target": f"{self.monthly_target:.2f}",
            "monthly_target_num": float(self.monthly_target),
            "weekly_target": f"{self.weekly_target:.2f}",
            "weekly_target_num": float(self.weekly_target),
            "daily_target": f"{self.daily_target:.2f}",
            "daily_target_num": float(self.daily_target),
            "contributions": [c.to_dict() for c in self.contributions],
        }


class TripSavingsContribution(db.Model):
    __tablename__ = "trip_savings_contributions"

    id = db.Column(db.Integer, primary_key=True)
    savings_id = db.Column(db.Integer, db.ForeignKey("trip_savings.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    amount = db.Column(db.Numeric(10, 2), nullable=False)
    contribution_date = db.Column(db.Date, nullable=False)
    notes = db.Column(db.String(255), nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)

    savings = db.relationship("TripSavings", back_populates="contributions")
    user = db.relationship("User")

    def to_dict(self):
        return {
            "id": self.id,
            "savings_id": self.savings_id,
            "user_id": self.user_id,
            "user_name": self.user.name if self.user else "Member",
            "amount": f"{self.amount:.2f}",
            "amount_num": float(self.amount),
            "contribution_date": self.contribution_date.isoformat() if self.contribution_date else None,
            "notes": self.notes or "",
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class TripExpense(db.Model):
    __tablename__ = "trip_expenses"
    __table_args__ = (
        db.UniqueConstraint("trip_id", "expense_id", name="uq_trip_expense_link"),
    )

    id = db.Column(db.Integer, primary_key=True)
    trip_id = db.Column(db.Integer, db.ForeignKey("trips.id", ondelete="CASCADE"), nullable=False, index=True)
    expense_id = db.Column(db.Integer, db.ForeignKey("expenses.id", ondelete="CASCADE"), nullable=False, index=True)
    budget_category = db.Column(db.String(60), nullable=False, default="activities")
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow, nullable=False)

    trip = db.relationship("Trip", back_populates="trip_expenses")
    expense = db.relationship("Expense")

    def to_dict(self):
        return {
            "id": self.id,
            "trip_id": self.trip_id,
            "expense_id": self.expense_id,
            "budget_category": self.budget_category,
            "expense": self.expense.to_dict() if self.expense else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
