from datetime import date, timedelta
from decimal import Decimal
import pytest

from app.extensions import db
from app.models.user import User
from app.models.trip import Trip, TripBudget, TripSavings, TripExpense
from app.models.expense import Expense
from app.models.group import Group
from app.services.travel_service import (
    DESTINATIONS_CATALOG,
    haversine_distance_km,
    estimate_transport_cost,
    compute_comprehensive_budget,
    recommend_destinations,
    generate_daywise_itinerary,
    calculate_savings_plan,
    compare_destinations,
)


def create_auth_user(client, email="traveler@test.local", password="Password123!"):
    resp = client.post(
        "/api/auth/register",
        json={"name": "Test Traveler", "email": email, "password": password},
    )
    assert resp.status_code == 201
    return resp.get_json()["data"]["user"]


def test_haversine_distance():
    # Delhi to Manali: roughly ~400-500 km
    dist = haversine_distance_km(28.6139, 77.2090, 32.2396, 77.1887)
    assert 380 <= dist <= 450


def test_estimate_transport_cost():
    t_train = estimate_transport_cost(400, "Train", 3)
    assert t_train["total_transport_cost"] > 0
    assert t_train["per_person_transport"] > 0
    assert t_train["travel_mode"] == "Train"


def test_recommend_destinations_budget_fit():
    recs = recommend_destinations(
        start_location="Delhi",
        total_budget=45000,
        num_travelers=3,
        num_days=4,
        travel_preference="Mountains",
        travel_mode="Train",
        accommodation_pref="Standard",
    )
    assert len(recs) >= 3
    # Top recommendation should have high score and fit within budget
    assert recs[0]["recommendation_score"] > 60
    assert recs[0]["budget_details"]["is_within_budget"] is True
    assert "destination" in recs[0]
    assert "budget_details" in recs[0]
    assert recs[0]["budget_details"]["total_estimated_cost"] > 0


def test_savings_plan_calculation():
    plan = calculate_savings_plan(
        target_amount=18000,
        target_date=date.today() + timedelta(days=90),
        num_travelers=3,
    )
    assert plan["target_amount"] == 18000.0
    assert plan["per_person_target"] == 6000.0
    assert plan["per_person_targets"]["monthly"] > 0
    assert plan["per_person_targets"]["daily"] > 0


def test_destination_comparison():
    comp = compare_destinations(
        start_location="Delhi",
        destination_ids=["manali", "jaipur", "rishikesh"],
        num_travelers=2,
        num_days=3,
        travel_mode="Train",
        accommodation_pref="Standard",
    )
    assert len(comp["destinations"]) == 3
    assert comp["most_economical"] is not None
    assert "analysis_verdict" in comp


def test_trip_creation_and_smartsplit_bridge(client):
    user = create_auth_user(client)

    # 1. Create a trip plan
    start_d = (date.today() + timedelta(days=14)).isoformat()
    end_d = (date.today() + timedelta(days=17)).isoformat()

    create_resp = client.post(
        "/api/trips",
        json={
            "title": "Himachal Backpacking",
            "start_location": "Delhi",
            "destination_city": "Manali",
            "total_budget": "21000",
            "num_travelers": 3,
            "start_date": start_d,
            "end_date": end_d,
            "travel_preference": "Mountains",
            "travel_mode": "Train",
            "accommodation_preference": "Standard",
        },
    )
    assert create_resp.status_code == 201
    trip_data = create_resp.get_json()["data"]["trip"]
    trip_id = trip_data["id"]

    assert trip_data["title"] == "Himachal Backpacking"
    assert trip_data["group_id"] is not None  # Automatically linked to SmartSplit group!

    # 2. Get Trip details
    detail_resp = client.get(f"/api/trips/{trip_id}")
    assert detail_resp.status_code == 200
    details = detail_resp.get_json()["data"]["trip"]

    assert len(details["budgets"]) == 5  # 5 distinct expense categories as per requirement
    assert len(details["itineraries"]) == 4  # 4 days itinerary
    assert details["savings"] is not None  # Future trip savings plan initialized

    # 3. Record a member savings deposit
    save_resp = client.post(
        f"/api/trips/{trip_id}/savings/contributions",
        json={"amount": "2500.00", "notes": "First savings installment"},
    )
    assert save_resp.status_code == 201
    assert float(save_resp.get_json()["data"]["savings"]["current_saved"]) == 2500.0

    # 4. Seamless SmartSplit Expense Bridge: Record expense on trip
    exp_resp = client.post(
        f"/api/trips/{trip_id}/expenses",
        json={
            "title": "Solang Valley Snow Gear",
            "amount": "1500.00",
            "budget_category": "activities",
            "expense_date": start_d,
        },
    )
    assert exp_resp.status_code == 201
    exp_data = exp_resp.get_json()["data"]["expense"]
    assert exp_data["title"] == "Solang Valley Snow Gear"
    assert float(exp_data["amount"]) == 1500.0

    # 5. Verify that budget category actual_spent increased
    refreshed_resp = client.get(f"/api/trips/{trip_id}")
    refreshed_details = refreshed_resp.get_json()["data"]["trip"]
    activities_budget = next(b for b in refreshed_details["budgets"] if b["category"] == "activities")
    assert activities_budget["actual_spent_num"] == 1500.0


def test_travel_ai_assistant_endpoint(client):
    create_auth_user(client, email="ai_traveler@test.local")

    res = client.post(
        "/api/trips/ai-assistant",
        json={"message": "Can we plan a 3-day trip under ₹5,000 per person?"},
    )
    assert res.status_code == 200
    reply = res.get_json()["data"]["reply"]
    assert "₹5,000" in reply or "5000" in reply


def test_specific_destination_and_blank_optional_destination():
    # 1. Blank optional destination: should suggest based on budget & preference
    recs_blank = recommend_destinations(
        start_location="Delhi",
        total_budget=30000,
        num_travelers=2,
        num_days=3,
        travel_preference="Mountains",
        specific_destination_query="",  # blank optional
    )
    assert len(recs_blank) >= 3
    assert recs_blank[0]["budget_details"]["is_within_budget"] is True
    assert recs_blank[0]["budget_details"]["total_estimated_cost"] > 0

    # 2. Specific destination: Kedarnath
    recs_kedar = recommend_destinations(
        start_location="Delhi",
        total_budget=30000,
        num_travelers=2,
        num_days=4,
        travel_preference="Religious places",
        specific_destination_query="Kedarnath",
    )
    assert len(recs_kedar) >= 1
    assert recs_kedar[0]["destination"]["name"] == "Kedarnath"
    assert recs_kedar[0]["budget_details"]["distance_km"] > 0
    assert recs_kedar[0]["budget_details"]["total_estimated_cost"] > 0

    # 3. Specific destination: Goa
    recs_goa = recommend_destinations(
        start_location="Mumbai",
        total_budget=25000,
        num_travelers=2,
        num_days=4,
        travel_preference="Beaches",
        specific_destination_query="Goa",
    )
    assert len(recs_goa) >= 1
    assert recs_goa[0]["destination"]["name"] == "Goa"


def test_budget_planning_calculations_and_remaining_headroom():
    delhi_to_jaipur_dest = next(d for d in DESTINATIONS_CATALOG if d["name"] == "Jaipur")
    budget_calc = compute_comprehensive_budget(
        start_location="Delhi",
        destination_dict=delhi_to_jaipur_dest,
        num_travelers=2,
        num_days=3,
        travel_mode="Train",
        accommodation_pref="Standard",
        total_budget=20000,
    )
    assert budget_calc["total_budget"] == 20000.0
    assert budget_calc["total_estimated_cost"] > 0
    assert budget_calc["remaining_budget"] == round(20000.0 - budget_calc["total_estimated_cost"], 2)
    assert len(budget_calc["categories"]) == 5  # Transport, Accommodation, Food, Activities, Miscellaneous

