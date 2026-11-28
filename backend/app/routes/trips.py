from datetime import date, datetime, timedelta
from decimal import Decimal
from flask import Blueprint, current_app, request

from app.extensions import db, limiter
from app.models.expense import Expense
from app.models.expense_split import ExpenseSplit
from app.models.group import Group
from app.models.group_member import GroupMember
from app.models.trip import (
    Trip,
    TripActivity,
    TripBudget,
    TripDestination,
    TripExpense,
    TripItinerary,
    TripMember,
    TripSavings,
    TripSavingsContribution,
)
from app.models.user import User
from app.services.ai_service import _call_gemini
from app.services.expense_service import compute_splits
from app.services.notification_service import create_notification
from app.services.travel_service import (
    DESTINATIONS_CATALOG,
    calculate_savings_plan,
    compare_destinations,
    compute_comprehensive_budget,
    generate_daywise_itinerary,
    recommend_destinations,
)
from app.utils.decorators import auth_required, get_current_user
from app.utils.responses import error_response, success_response
from app.utils.validators import parse_date, parse_decimal, validate_email

trips_bp = Blueprint("trips", __name__, url_prefix="/api/trips")


@trips_bp.route("", methods=["GET"])
@auth_required
def list_trips():
    """List all trips where the user is creator or an active member."""
    user = get_current_user()

    # Trips created by user or where user's email/id is in trip_members
    creator_trips = Trip.query.filter_by(user_id=user.id).all()
    member_trip_ids = [
        m.trip_id
        for m in TripMember.query.filter((TripMember.user_id == user.id) | (TripMember.email == user.email)).all()
    ]
    member_trips = Trip.query.filter(Trip.id.in_(member_trip_ids)).all() if member_trip_ids else []

    all_trips_dict = {t.id: t for t in creator_trips + member_trips}
    sorted_trips = sorted(all_trips_dict.values(), key=lambda t: t.created_at or datetime.min, reverse=True)

    return success_response(data={"trips": [t.to_dict(include_details=False) for t in sorted_trips]})


@trips_bp.route("/destinations", methods=["GET"])
@auth_required
def list_catalog_destinations():
    """Return verified destination catalog for exploration."""
    return success_response(data={"destinations": DESTINATIONS_CATALOG})


@trips_bp.route("/recommendations", methods=["POST"])
@auth_required
def get_recommendations():
    """
    Intelligent Destination Recommendation Engine.
    Analyzes budget, origin, group size, duration, and preferences.
    Distinguishes total group budget vs per-person budget.
    """
    data = request.get_json(silent=True) or {}
    start_location = (data.get("start_location") or "Delhi").strip()
    try:
        budget_type = (data.get("budget_type") or "total").strip().lower()
        entered_budget = float(data.get("budget") or data.get("total_budget") or 20000)
        num_travelers = max(int(data.get("num_travelers") or 2), 1)
        num_days = max(int(data.get("num_days") or 3), 1)

        if budget_type == "per_person":
            total_budget = entered_budget * num_travelers
            max_spending_per_person = entered_budget
        else:
            total_budget = entered_budget
            max_spending_per_person = entered_budget / num_travelers
    except (ValueError, TypeError):
        return error_response("Invalid numeric values for budget, travelers, or days.", 400)

    travel_pref = (data.get("travel_preference") or "Nature").strip()
    travel_mode = (data.get("travel_mode") or "Train").strip()
    accommodation_pref = (data.get("accommodation_preference") or "Standard").strip()
    query = (data.get("destination_query") or data.get("destination_city") or data.get("destination") or "").strip()

    ranked = recommend_destinations(
        start_location=start_location,
        total_budget=total_budget,
        num_travelers=num_travelers,
        num_days=num_days,
        travel_preference=travel_pref,
        travel_mode=travel_mode,
        accommodation_pref=accommodation_pref,
        max_spending_per_person=max_spending_per_person,
        specific_destination_query=query,
    )

    return success_response(data={
        "recommendations": ranked,
        "query_metadata": {
            "start_location": start_location,
            "budget_type": budget_type,
            "entered_budget": entered_budget,
            "total_budget": total_budget,
            "per_person_budget": max_spending_per_person,
            "num_travelers": num_travelers,
            "num_days": num_days,
        }
    })


@trips_bp.route("/compare", methods=["POST"])
@auth_required
def compare_selected_destinations():
    """Side-by-side comparison of 2-4 destinations."""
    data = request.get_json(silent=True) or {}
    start_location = (data.get("start_location") or "Delhi").strip()
    dest_ids = data.get("destination_ids") or ["manali", "goa", "rishikesh"]
    try:
        num_travelers = max(int(data.get("num_travelers") or 2), 1)
        num_days = max(int(data.get("num_days") or 3), 1)
    except (ValueError, TypeError):
        return error_response("Invalid travelers or days count.", 400)

    travel_mode = (data.get("travel_mode") or "Train").strip()
    accommodation_pref = (data.get("accommodation_preference") or "Standard").strip()

    result = compare_destinations(
        start_location=start_location,
        destination_ids=dest_ids,
        num_travelers=num_travelers,
        num_days=num_days,
        travel_mode=travel_mode,
        accommodation_pref=accommodation_pref,
    )
    return success_response(data=result)


@trips_bp.route("", methods=["POST"])
@auth_required
def create_trip():
    """
    Create a new trip, seed its budget, itinerary, savings, and link a SmartSplit group.
    """
    user = get_current_user()
    data = request.get_json(silent=True) or {}

    title = (data.get("title") or "").strip()
    if len(title) < 2:
        return error_response("Trip title must be at least 2 characters.", 400)

    start_location = (data.get("start_location") or "").strip()
    destination_city = (data.get("destination_city") or "").strip()
    if not start_location or not destination_city:
        return error_response("Both starting location and destination city are required.", 400)

    try:
        start_date = parse_date(data.get("start_date"))
        end_date = parse_date(data.get("end_date"))
        if end_date < start_date:
            return error_response("End date cannot be earlier than start date.", 400)
        num_days = max((end_date - start_date).days + 1, 1)
    except ValueError as exc:
        return error_response(str(exc), 400)

    try:
        num_travelers = max(int(data.get("num_travelers") or 1), 1)
        budget_type = (data.get("budget_type") or "total").strip().lower()
        if budget_type == "per_person" and data.get("budget_per_person"):
            budget_per_person = parse_decimal(data.get("budget_per_person"), field_name="budget_per_person")
            budget_total = (budget_per_person * Decimal(num_travelers)).quantize(Decimal("0.01"))
        else:
            budget_total = parse_decimal(data.get("budget_total", "20000"), field_name="budget_total")
            budget_per_person = (budget_total / Decimal(num_travelers)).quantize(Decimal("0.01"))
    except ValueError as exc:
        return error_response(str(exc), 400)
    travel_pref = (data.get("travel_preference") or "Nature").strip()
    travel_mode = (data.get("travel_mode") or "Train").strip()
    accom_pref = (data.get("accommodation_preference") or "Standard").strip()
    food_pref = (data.get("food_preference") or "Any").strip()

    # Find matching destination catalog entry or fallback
    dest_match = next((d for d in DESTINATIONS_CATALOG if d["name"].lower() == destination_city.lower()), None)
    if not dest_match:
        dest_match = {
            "name": destination_city,
            "state_country": data.get("destination_state_country") or "India",
            "category": travel_pref,
            "latitude": 28.6139,
            "longitude": 77.2090,
            "description": f"Custom trip to {destination_city}",
            "daily_rates": {
                "budget": {"accommodation": 1200, "food": 500, "local_transit": 300, "activities": 400},
                "standard": {"accommodation": 2800, "food": 950, "local_transit": 600, "activities": 800},
                "premium": {"accommodation": 6500, "food": 2000, "local_transit": 1200, "activities": 1800},
            },
            "popular_attractions": [],
            "image_url": "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=800&q=80",
        }

    # 1. Automatically link or create a SmartSplit Group so expenses flow directly to ledger
    group = Group(
        name=f"Trip: {title}",
        description=f"Trip to {destination_city} ({start_date.isoformat()} to {end_date.isoformat()})",
        group_type="Trip",
        created_by=user.id,
    )
    db.session.add(group)
    db.session.flush()

    # Add creator as admin of the group
    db.session.add(
        GroupMember(
            group_id=group.id,
            user_id=user.id,
            role="admin",
            membership_status="active",
        )
    )

    # 2. Create Trip entity
    trip = Trip(
        user_id=user.id,
        group_id=group.id,
        title=title,
        description=(data.get("description") or "").strip()[:1000] or None,
        start_location=start_location,
        destination_city=destination_city,
        destination_state_country=dest_match.get("state_country"),
        budget_total=budget_total,
        budget_per_person=budget_per_person,
        num_travelers=num_travelers,
        start_date=start_date,
        end_date=end_date,
        num_days=num_days,
        travel_preference=travel_pref,
        travel_mode=travel_mode,
        accommodation_preference=accom_pref,
        food_preference=food_pref,
        cover_image=dest_match.get("image_url"),
        status="planning",
    )
    db.session.add(trip)
    db.session.flush()

    # 3. Add creator as primary organizer in TripMember
    creator_member = TripMember(
        trip_id=trip.id,
        user_id=user.id,
        name=user.name,
        email=user.email,
        role="organizer",
        target_contribution=budget_per_person,
        actual_contribution=Decimal("0.00"),
    )
    db.session.add(creator_member)

    # 4. Add additional invited trip members if provided
    members_payload = data.get("members") or []
    for m in members_payload:
        m_email = (m.get("email") or "").strip().lower()
        m_name = (m.get("name") or "").strip() or m_email.split("@")[0]
        if m_email and m_email != user.email:
            existing_user = User.query.filter_by(email=m_email, is_active=True).first()
            uid = existing_user.id if existing_user else None
            custom_target = Decimal(str(m.get("target_contribution") or budget_per_person))
            db.session.add(
                TripMember(
                    trip_id=trip.id,
                    user_id=uid,
                    name=m_name,
                    email=m_email,
                    role="traveler",
                    target_contribution=custom_target,
                    actual_contribution=Decimal("0.00"),
                )
            )
            # Add to SmartSplit group if registered user
            if uid:
                db.session.add(GroupMember(group_id=group.id, user_id=uid, role="member", membership_status="active"))

    # 5. Seed TripDestination
    t_dest = TripDestination(
        trip_id=trip.id,
        name=dest_match["name"],
        state_country=dest_match["state_country"],
        category=dest_match["category"],
        latitude=dest_match["latitude"],
        longitude=dest_match["longitude"],
        description=dest_match.get("description"),
        estimated_daily_cost_budget=Decimal(str(dest_match["daily_rates"]["budget"]["accommodation"])),
        estimated_daily_cost_standard=Decimal(str(dest_match["daily_rates"]["standard"]["accommodation"])),
        estimated_daily_cost_premium=Decimal(str(dest_match["daily_rates"]["premium"]["accommodation"])),
        best_time_to_visit=dest_match.get("best_time_to_visit"),
        popular_attractions=dest_match.get("popular_attractions"),
        image_url=dest_match.get("image_url"),
        recommendation_score=95.0,
        recommendation_reason="Primary chosen destination for this travel plan.",
        is_selected=True,
    )
    db.session.add(t_dest)

    # 6. Seed comprehensive budget allocation categories
    budget_calc = compute_comprehensive_budget(
        start_location=start_location,
        destination_dict=dest_match,
        num_travelers=num_travelers,
        num_days=num_days,
        travel_mode=travel_mode,
        accommodation_pref=accom_pref,
        total_budget=float(budget_total),
    )
    for cat_item in budget_calc["categories"]:
        db.session.add(
            TripBudget(
                trip_id=trip.id,
                category=cat_item["category"],
                allocated_amount=Decimal(str(cat_item["allocated"])),
                actual_spent=Decimal("0.00"),
                notes=f"Auto-calculated {cat_item['name']} allocation",
            )
        )

    # 7. Seed automatic day-wise itinerary
    itinerary_items = generate_daywise_itinerary(dest_match, num_days=num_days, start_date=start_date)
    for it_data in itinerary_items:
        it_obj = TripItinerary(
            trip_id=trip.id,
            day_number=it_data["day_number"],
            date=datetime.strptime(it_data["date"], "%Y-%m-%d").date(),
            title=it_data["title"],
            theme_notes=it_data.get("theme_notes"),
            accommodation_notes=it_data.get("accommodation_notes"),
        )
        db.session.add(it_obj)
        db.session.flush()

        for act in it_data.get("activities", []):
            db.session.add(
                TripActivity(
                    itinerary_id=it_obj.id,
                    time_slot=act["time_slot"],
                    title=act["title"],
                    description=act.get("description"),
                    location_name=act.get("location_name"),
                    latitude=act.get("latitude"),
                    longitude=act.get("longitude"),
                    estimated_cost=Decimal(str(act.get("estimated_cost", 0))),
                    activity_type=act.get("activity_type", "Sightseeing"),
                    order_index=act.get("order_index", 1),
                )
            )

    # 8. Seed future trip savings target
    savings_calc = calculate_savings_plan(
        target_amount=float(budget_total),
        target_date=start_date,
        num_travelers=num_travelers,
    )
    trip_savings = TripSavings(
        trip_id=trip.id,
        target_amount=budget_total,
        current_saved=Decimal("0.00"),
        target_date=start_date,
        monthly_target=Decimal(str(savings_calc["group_targets"]["monthly"])),
        weekly_target=Decimal(str(savings_calc["group_targets"]["weekly"])),
        daily_target=Decimal(str(savings_calc["group_targets"]["daily"])),
    )
    db.session.add(trip_savings)

    db.session.commit()
    return success_response(
        data={"trip": trip.to_dict(include_details=True)},
        message="Trip plan created successfully!",
        status_code=201,
    )


@trips_bp.route("/<int:trip_id>", methods=["GET"])
@auth_required
def get_trip_details(trip_id):
    """Get full details of a specific trip including budgets, savings, itineraries, and map points."""
    user = get_current_user()
    trip = db.session.get(Trip, trip_id)
    if not trip:
        return error_response("Trip not found.", 404)

    # Access check: creator or member
    is_creator = trip.user_id == user.id
    is_member = any(m.user_id == user.id or m.email == user.email for m in trip.members)
    if not is_creator and not is_member:
        return error_response("You do not have access to this trip plan.", 403)

    return success_response(data={"trip": trip.to_dict(include_details=True)})


@trips_bp.route("/<int:trip_id>", methods=["PATCH"])
@auth_required
def update_trip(trip_id):
    """Update high-level trip metadata (title, dates, status)."""
    user = get_current_user()
    trip = db.session.get(Trip, trip_id)
    if not trip:
        return error_response("Trip not found.", 404)
    if trip.user_id != user.id:
        return error_response("Only the trip organizer can update trip details.", 403)

    data = request.get_json(silent=True) or {}
    if "title" in data:
        t = (data.get("title") or "").strip()
        if len(t) >= 2:
            trip.title = t
    if "description" in data:
        trip.description = (data.get("description") or "").strip()[:1000] or None
    if "status" in data:
        trip.status = data.get("status")

    db.session.commit()
    return success_response(data={"trip": trip.to_dict(include_details=True)}, message="Trip updated successfully.")


@trips_bp.route("/<int:trip_id>", methods=["DELETE"])
@auth_required
def delete_trip(trip_id):
    """Delete a trip plan."""
    user = get_current_user()
    trip = db.session.get(Trip, trip_id)
    if not trip:
        return error_response("Trip not found.", 404)
    if trip.user_id != user.id:
        return error_response("Only the trip creator can delete this trip.", 403)

    db.session.delete(trip)
    db.session.commit()
    return success_response(message="Trip plan deleted successfully.")


@trips_bp.route("/<int:trip_id>/budgets/<int:budget_id>", methods=["PATCH"])
@auth_required
def update_trip_budget(trip_id, budget_id):
    """Allow manual budget adjustment per category."""
    user = get_current_user()
    trip = db.session.get(Trip, trip_id)
    if not trip:
        return error_response("Trip not found.", 404)

    budget_entry = db.session.get(TripBudget, budget_id)
    if not budget_entry or budget_entry.trip_id != trip_id:
        return error_response("Budget category not found.", 404)

    data = request.get_json(silent=True) or {}
    try:
        new_allocated = parse_decimal(data.get("allocated_amount"), field_name="allocated_amount")
        budget_entry.allocated_amount = new_allocated
        if "notes" in data:
            budget_entry.notes = (data.get("notes") or "").strip()[:255]
    except ValueError as exc:
        return error_response(str(exc), 400)

    # Recalculate trip total budget
    all_budgets = TripBudget.query.filter_by(trip_id=trip_id).all()
    trip.budget_total = sum((b.allocated_amount for b in all_budgets), Decimal("0.00"))
    trip.budget_per_person = (trip.budget_total / Decimal(trip.num_travelers)).quantize(Decimal("0.01"))

    db.session.commit()
    return success_response(
        data={"budget": budget_entry.to_dict(), "trip_total": float(trip.budget_total)},
        message="Budget updated.",
    )


@trips_bp.route("/<int:trip_id>/savings/contributions", methods=["POST"])
@auth_required
def record_savings_contribution(trip_id):
    """
    Record member savings deposit towards future trip fund.
    Updates savings progress bar and member actual contribution.
    """
    user = get_current_user()
    trip = db.session.get(Trip, trip_id)
    if not trip or not trip.savings:
        return error_response("Trip savings plan not found.", 404)

    data = request.get_json(silent=True) or {}
    try:
        amount = parse_decimal(data.get("amount"), field_name="amount")
    except ValueError as exc:
        return error_response(str(exc), 400)

    contrib_date = date.today()
    if data.get("contribution_date"):
        try:
            contrib_date = parse_date(data.get("contribution_date"))
        except ValueError as exc:
            return error_response(str(exc), 400)

    notes = (data.get("notes") or "").strip()[:255]

    contribution = TripSavingsContribution(
        savings_id=trip.savings.id,
        user_id=user.id,
        amount=amount,
        contribution_date=contrib_date,
        notes=notes or None,
    )
    db.session.add(contribution)

    # Increment current_saved on trip_savings
    trip.savings.current_saved += amount

    # Update member's actual contribution if member record exists
    member = TripMember.query.filter_by(trip_id=trip_id, user_id=user.id).first()
    if member:
        member.actual_contribution += amount

    db.session.commit()
    return success_response(
        data={"savings": trip.savings.to_dict()},
        message=f"Added ₹{amount:.2f} to trip savings fund!",
        status_code=201,
    )


@trips_bp.route("/<int:trip_id>/members", methods=["POST"])
@auth_required
def add_trip_member(trip_id):
    """Add a group member to the trip plan."""
    user = get_current_user()
    trip = db.session.get(Trip, trip_id)
    if not trip:
        return error_response("Trip not found.", 404)

    data = request.get_json(silent=True) or {}
    try:
        email = validate_email(data.get("email"))
    except ValueError as exc:
        return error_response(str(exc), 400)

    name = (data.get("name") or "").strip() or email.split("@")[0]
    target_contrib = Decimal(str(data.get("target_contribution") or trip.budget_per_person))

    existing = TripMember.query.filter_by(trip_id=trip_id, email=email).first()
    if existing:
        return error_response("Member with this email is already part of the trip.", 409)

    existing_user = User.query.filter_by(email=email, is_active=True).first()
    uid = existing_user.id if existing_user else None

    member = TripMember(
        trip_id=trip.id,
        user_id=uid,
        name=name,
        email=email,
        role="traveler",
        target_contribution=target_contrib,
        actual_contribution=Decimal("0.00"),
    )
    db.session.add(member)

    # Synchronize with SmartSplit group if user exists
    if trip.group_id and uid:
        gm = GroupMember.query.filter_by(group_id=trip.group_id, user_id=uid).first()
        if not gm:
            db.session.add(GroupMember(group_id=trip.group_id, user_id=uid, role="member", membership_status="active"))

    db.session.commit()
    return success_response(data={"member": member.to_dict()}, message=f"{name} added to trip.")


@trips_bp.route("/<int:trip_id>/expenses", methods=["POST"])
@auth_required
def add_trip_expense(trip_id):
    """
    Seamless bridge: Record an expense directly linked to this trip.
    Creates a standard SmartSplit Expense and updates TripBudget actual_spent!
    """
    user = get_current_user()
    trip = db.session.get(Trip, trip_id)
    if not trip or not trip.group_id:
        return error_response("Trip or linked group not found.", 404)

    data = request.get_json(silent=True) or {}
    title = (data.get("title") or "").strip()
    if len(title) < 2:
        return error_response("Expense title must be at least 2 characters.", 400)

    category = (data.get("budget_category") or "activities").strip().lower()
    try:
        amount = parse_decimal(data.get("amount"), field_name="amount")
        expense_date = parse_date(data.get("expense_date"), default_today=True)
    except ValueError as exc:
        return error_response(str(exc), 400)

    # Map budget category to SmartSplit allowed categories
    cat_map = {
        "transportation": "Travel & Transport",
        "accommodation": "Rent & Hostel",
        "food": "Food & Dining",
        "local_transport": "Travel & Transport",
        "sightseeing": "Entertainment",
        "activities": "Entertainment",
        "shopping": "Shopping",
        "emergency_reserve": "Other",
    }
    split_cat = cat_map.get(category, "Other")

    active_members = GroupMember.query.filter_by(group_id=trip.group_id, membership_status="active").all()
    valid_ids = {m.user_id for m in active_members}
    if user.id not in valid_ids:
        # Auto-enroll organizer if not yet in group
        db.session.add(GroupMember(group_id=trip.group_id, user_id=user.id, role="member", membership_status="active"))
        db.session.flush()
        valid_ids.add(user.id)

    computed_splits = compute_splits(amount, "equal", [{"user_id": uid} for uid in valid_ids], valid_ids)

    # Create SmartSplit Expense
    expense = Expense(
        group_id=trip.group_id,
        paid_by=user.id,
        title=title,
        description=f"Trip expense for {trip.title} ({category})",
        amount=amount,
        category=split_cat,
        expense_date=expense_date,
        split_type="equal",
    )
    db.session.add(expense)
    db.session.flush()

    for sp in computed_splits:
        db.session.add(
            ExpenseSplit(
                expense_id=expense.id,
                user_id=sp["user_id"],
                amount=sp["amount"],
                percentage=sp["percentage"],
            )
        )

    # Link to TripExpense
    trip_exp = TripExpense(trip_id=trip.id, expense_id=expense.id, budget_category=category)
    db.session.add(trip_exp)

    # Update TripBudget actual_spent for this category
    tb = TripBudget.query.filter_by(trip_id=trip.id, category=category).first()
    if tb:
        tb.actual_spent += amount

    db.session.commit()
    return success_response(
        data={"expense": expense.to_dict(), "trip_expense": trip_exp.to_dict()},
        message="Trip expense recorded and synchronized with SmartSplit group ledger!",
        status_code=201,
    )


@trips_bp.route("/ai-assistant", methods=["POST"])
@auth_required
@limiter.limit("25 per minute")
def travel_ai_assistant():
    """
    AI Travel Assistant that answers natural language trip queries.
    Uses Gemini API when configured; otherwise provides instant deterministic rule-based advice.
    Never invents booking availability or hotel prices.
    """
    user = get_current_user()
    data = request.get_json(silent=True) or {}
    message = (data.get("message") or "").strip()
    if not message:
        return error_response("Message is required.", 400)

    api_key = current_app.config.get("GEMINI_API_KEY", "").strip()

    # Context snapshot of available destinations
    dest_summary = [
        f"- {d['name']} ({d['category']}): Budget ~₹{d['daily_rates']['budget']['accommodation'] + d['daily_rates']['budget']['food']}/day, Best time: {d['best_time_to_visit']}"
        for d in DESTINATIONS_CATALOG
    ]
    context_text = "\n".join(dest_summary)

    if api_key:
        prompt = (
            "You are SmartSplit Travel AI, an intelligent, realistic trip planning advisor for Indian students and travelers.\n"
            "Rules:\n"
            "1) Use only realistic, verifiable cost benchmarks (in INR ₹). Never invent live hotel rates or train availability.\n"
            "2) Keep recommendations practical, concise, and budget-friendly.\n"
            "3) If recommending a destination, explain the estimated costs and best travel mode.\n\n"
            f"Verified Destination Benchmarks:\n{context_text}\n\n"
            f"User Question: {message}"
        )
        reply, err = _call_gemini(prompt)
        if reply:
            return success_response(data={"reply": reply, "ai_provider": "gemini"})

    # Deterministic Rule-Based Fallback
    q_low = message.lower()
    if "10000" in q_low or "10,000" in q_low:
        reply = (
            "For a budget within ₹10,000, excellent choices include:\n"
            "1. **Rishikesh**: ~₹7,500 total for 3 days (Train from Delhi/North, river rafting, cafe stays).\n"
            "2. **Jaipur**: ~₹8,200 for 3 days (Historical forts, local bazaars, budget heritage hostels).\n"
            "3. **Varanasi**: ~₹6,800 for 3 days (Ghats, morning boat ride, budget spiritual travel)."
        )
    elif "5000" in q_low or "5,000" in q_low:
        reply = (
            "Yes! You can plan a 3-day trip under ₹5,000 per person by:\n"
            "- Choosing destinations within 300 km via Sleeper Train or State Transport bus.\n"
            "- Booking shared hostel dorms (~₹600-900/night).\n"
            "- Dining at local mess/cafes (~₹350/day).\n"
            "Top recommendations: **Rishikesh**, **Jaipur**, or **Varanasi**."
        )
    elif "save" in q_low or "monthly" in q_low:
        reply = (
            "To calculate savings: Divide your total target by the number of months remaining.\n"
            "For example, a ₹20,000 trip for 4 friends in 3 months requires each member to save ~₹1,667 monthly (₹55 daily).\n"
            "Use our **Savings Tracker** on your Trip page to log contributions with progress bars!"
        )
    elif "reduce" in q_low or "cut" in q_low:
        reply = (
            "Top ways to reduce group trip expenses:\n"
            "1. **Off-peak travel**: Travel on Tuesdays/Thursdays to save on transport.\n"
            "2. **Quad-sharing**: Book 4-person homestay rooms or hostel dorms.\n"
            "3. **Local transit passes**: Rent shared scooters or use metro/autos rather than point-to-point taxis.\n"
            "4. **SmartSplit equal splits**: Track grocery and shared meal bills to prevent single-person burdens."
        )
    else:
        reply = (
            f"Based on our verified travel benchmarks: We recommend exploring **Manali** for mountains and snow, "
            f"**Goa** for beaches and water sports, **Rishikesh** for rafting and outdoor adventure, and **Jaipur** for royal heritage. "
            f"All budget estimates in SmartSplit include transport, lodging, meals, and a 10% emergency reserve."
        )

    return success_response(data={"reply": reply, "ai_provider": "rule-based-engine"})
