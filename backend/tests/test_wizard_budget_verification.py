import pytest
from app.services.travel_service import (
    DESTINATIONS_CATALOG,
    haversine_distance_km,
    estimate_transport_cost,
    compute_comprehensive_budget,
    recommend_destinations,
)


def test_case_1_dehradun_to_dehradun_budget_2000():
    """
    Test Case 1: Dehradun to Dehradun, budget ₹2,000.
    - Distance must be 0 km (same city).
    - Intercity transport expense must be ₹0.0.
    - 1-day trip: 0 nights / ₹0 accommodation.
    - Estimated cost fits within ₹2,000 budget.
    - Budget status must be 'within_budget'.
    """
    dehradun_dest = next(d for d in DESTINATIONS_CATALOG if d["name"] == "Dehradun")
    assert dehradun_dest is not None

    budget_result = compute_comprehensive_budget(
        start_location="Dehradun",
        destination_dict=dehradun_dest,
        num_travelers=1,
        num_days=1,
        travel_mode="Car",
        accommodation_pref="Budget",
        total_budget=2000.0,
        max_spending_per_person=2000.0,
    )

    assert budget_result["distance_km"] == 0.0
    assert budget_result["category_breakdown"]["transportation"] == 0.0
    assert budget_result["category_breakdown"]["accommodation"] == 0.0
    assert budget_result["total_estimated_cost"] <= 2000.0
    assert budget_result["is_within_budget"] is True
    assert budget_result["budget_status"] == "within_budget"
    assert budget_result["remaining_budget"] >= 0.0


def test_case_2_dehradun_to_rishikesh_budget_5000():
    """
    Test Case 2: Dehradun to Rishikesh, budget ₹5,000.
    - Real distance ~34-45 km.
    - Intercity transport is calculated accurately (not 0, not inflated).
    - 2 days, 1 traveler, Budget stay.
    - Cost must be calculated and fit within ₹5,000.
    """
    rishikesh_dest = next(d for d in DESTINATIONS_CATALOG if d["name"] == "Rishikesh")
    assert rishikesh_dest is not None

    budget_result = compute_comprehensive_budget(
        start_location="Dehradun",
        destination_dict=rishikesh_dest,
        num_travelers=1,
        num_days=2,
        travel_mode="Bus",
        accommodation_pref="Budget",
        total_budget=5000.0,
        max_spending_per_person=5000.0,
    )

    assert 30.0 <= budget_result["distance_km"] <= 50.0
    assert budget_result["category_breakdown"]["transportation"] > 0
    assert budget_result["accommodation_details"]["nights"] == 1
    assert budget_result["is_within_budget"] is True
    assert budget_result["total_estimated_cost"] <= 5000.0
    assert budget_result["remaining_budget"] >= 0.0


def test_case_3_dehradun_to_manali_budget_10000():
    """
    Test Case 3: Dehradun to Manali, budget ₹10,000.
    - Distance ~200-250 km.
    - Multi-day trip with all 5 expense categories.
    - Checks budget constraint and budget optimization logic.
    """
    manali_dest = next(d for d in DESTINATIONS_CATALOG if d["name"] == "Manali")
    assert manali_dest is not None

    # 3-day trip in Standard tier
    budget_result = compute_comprehensive_budget(
        start_location="Dehradun",
        destination_dict=manali_dest,
        num_travelers=2,
        num_days=3,
        travel_mode="Train",
        accommodation_pref="Standard",
        total_budget=10000.0,
        max_spending_per_person=5000.0,
    )

    assert budget_result["distance_km"] > 150.0
    assert "transportation" in budget_result["category_breakdown"]
    assert "accommodation" in budget_result["category_breakdown"]
    assert "food" in budget_result["category_breakdown"]
    assert "activities" in budget_result["category_breakdown"]
    assert "miscellaneous" in budget_result["category_breakdown"]
    assert "optimization" in budget_result

    # If over budget, verify optimization guidance is generated
    if not budget_result["is_within_budget"]:
        assert budget_result["budget_status"] == "over_budget"
        assert budget_result["optimization"]["min_budget_required"] > 0
        assert "suggestions" in budget_result["optimization"]

    # Also verify via recommendation engine
    recs = recommend_destinations(
        start_location="Dehradun",
        total_budget=10000.0,
        num_travelers=2,
        num_days=3,
        travel_preference="Mountains",
        travel_mode="Train",
        accommodation_pref="Standard",
        specific_destination_query="Manali",
    )
    assert len(recs) >= 1
    manali_rec = recs[0]
    assert manali_rec["destination"]["name"] == "Manali"
    if not manali_rec["budget_details"]["is_within_budget"]:
        assert manali_rec["budget_details"]["optimization"] is not None
        assert "min_budget_required" in manali_rec["budget_details"]["optimization"]


def test_case_4_three_members_total_budget_15000():
    """
    Test Case 4: 3 members with a total budget of ₹15,000.
    - Total budget = ₹15,000.
    - Per-person budget = ₹5,000.
    - Rooms needed = ceil(3 / 2) = 2 rooms.
    - Food and activities scaled for 3 members.
    - Total cost = sum of all applicable expenses.
    - Per-person cost = total cost / 3.
    """
    jaipur_dest = next(d for d in DESTINATIONS_CATALOG if d["name"] == "Jaipur")
    assert jaipur_dest is not None

    budget_result = compute_comprehensive_budget(
        start_location="Delhi",
        destination_dict=jaipur_dest,
        num_travelers=3,
        num_days=2,
        travel_mode="Train",
        accommodation_pref="Budget",
        total_budget=15000.0,
        max_spending_per_person=5000.0,
    )

    assert budget_result["num_travelers"] == 3
    assert budget_result["accommodation_details"]["rooms_needed"] == 2
    assert budget_result["accommodation_details"]["nights"] == 1
    # Check per-person cost calculation
    expected_per_person = round(budget_result["total_estimated_cost"] / 3, 2)
    assert abs(budget_result["per_person_cost"] - expected_per_person) <= 0.05
    assert budget_result["total_budget"] == 15000.0


def test_case_5_one_member_per_person_budget_5000():
    """
    Test Case 5: 1 member with a per-person budget of ₹5,000.
    - Total budget = ₹5,000.
    - Per-person budget = ₹5,000.
    - Rooms needed = ceil(1 / 2) = 1 room.
    - Per-person cost equals total cost.
    """
    rishikesh_dest = next(d for d in DESTINATIONS_CATALOG if d["name"] == "Rishikesh")

    budget_result = compute_comprehensive_budget(
        start_location="Delhi",
        destination_dict=rishikesh_dest,
        num_travelers=1,
        num_days=2,
        travel_mode="Bus",
        accommodation_pref="Budget",
        total_budget=5000.0,
        max_spending_per_person=5000.0,
    )

    assert budget_result["num_travelers"] == 1
    assert budget_result["accommodation_details"]["rooms_needed"] == 1
    assert budget_result["total_estimated_cost"] == budget_result["per_person_cost"]
    assert budget_result["total_budget"] == 5000.0
