from io import BytesIO
from PIL import Image


def _register_and_login(client, name, email, password="Password123!"):
    res = client.post(
        "/api/auth/register",
        json={"name": name, "email": email, "password": password},
    )
    assert res.status_code == 201
    return res.get_json()["data"]["user"]


def test_auth_and_unauthorized_access_blocked(client):
    # Protected endpoints fail when unauthenticated
    assert client.get("/api/groups").status_code == 401
    assert client.get("/api/analytics/overview").status_code == 401

    user = _register_and_login(client, "Priya", "priya@example.com")
    assert user["email"] == "priya@example.com"

    me_res = client.get("/api/auth/me")
    assert me_res.status_code == 200
    assert me_res.get_json()["data"]["user"]["name"] == "Priya"

    # Logout clears session
    assert client.post("/api/auth/logout").status_code == 200
    assert client.get("/api/auth/me").status_code == 401

    # Re-login works
    login_res = client.post(
        "/api/auth/login",
        json={"email": "priya@example.com", "password": "Password123!"},
    )
    assert login_res.status_code == 200


def test_end_to_end_group_expense_settlement_analytics_ai(client):
    # User 1 registers and creates a group
    u1 = _register_and_login(client, "Aarav", "aarav@example.com")

    # Logout and register User 2
    client.post("/api/auth/logout")
    u2 = _register_and_login(client, "Diya", "diya@example.com")

    # User 2 cannot access User 1's future group; log back in as User 1
    client.post("/api/auth/logout")
    client.post("/api/auth/login", json={"email": "aarav@example.com", "password": "Password123!"})

    grp_res = client.post(
        "/api/groups",
        json={"name": "Goa Trip", "group_type": "Trip", "description": "Beach trip"},
    )
    assert grp_res.status_code == 201
    group_id = grp_res.get_json()["data"]["group"]["id"]

    # Add Diya to group
    add_res = client.post(
        f"/api/groups/{group_id}/members",
        json={"email": "diya@example.com", "role": "member"},
    )
    assert add_res.status_code == 201

    # Add equal expense paid by Aarav
    exp_res = client.post(
        "/api/expenses",
        json={
            "group_id": group_id,
            "title": "Scooter Rental",
            "amount": "1000.00",
            "category": "Travel & Transport",
            "paid_by": u1["id"],
            "split_type": "equal",
            "participants": [{"user_id": u1["id"]}, {"user_id": u2["id"]}],
        },
    )
    assert exp_res.status_code == 201
    expense_id = exp_res.get_json()["data"]["expense"]["id"]

    # Check suggested settlements
    sugg_res = client.get(f"/api/groups/{group_id}/suggested-settlements")
    assert sugg_res.status_code == 200
    sugg = sugg_res.get_json()["data"]["suggested_settlements"]
    assert len(sugg) == 1
    assert sugg[0]["payer_id"] == u2["id"]
    assert sugg[0]["receiver_id"] == u1["id"]
    assert sugg[0]["amount"] == "500.00"

    # Attempt removing Diya while unsettled -> blocked!
    rem_blocked = client.delete(f"/api/groups/{group_id}/members/{u2['id']}")
    assert rem_blocked.status_code == 400

    # Settlement without explicit confirmation -> blocked!
    unconfirmed = client.post(
        "/api/settlements",
        json={
            "group_id": group_id,
            "payer_id": u2["id"],
            "receiver_id": u1["id"],
            "amount": "500.00",
            "payment_method": "UPI",
            "confirmed": False,
        },
    )
    assert unconfirmed.status_code == 400

    # Record confirmed settlement
    settle_res = client.post(
        "/api/settlements",
        json={
            "group_id": group_id,
            "payer_id": u2["id"],
            "receiver_id": u1["id"],
            "amount": "500.00",
            "payment_method": "UPI",
            "reference": "UPI12345",
            "confirmed": True,
        },
    )
    assert settle_res.status_code == 201

    # Now Diya can be removed cleanly with history preserved (archived inactive)
    rem_ok = client.delete(f"/api/groups/{group_id}/members/{u2['id']}")
    assert rem_ok.status_code == 200

    # Analytics & AI fallback
    ov = client.get("/api/analytics/overview")
    assert ov.status_code == 200
    assert ov.get_json()["data"]["total_balance"] == "0.00"

    ai_res = client.post("/api/ai/insights")
    assert ai_res.status_code == 200
    assert ai_res.get_json()["data"]["ai_configured"] is False

    chat_res = client.post("/api/ai/chat", json={"message": "What is my balance?"})
    assert chat_res.status_code == 200
    assert "0.00" in chat_res.get_json()["data"]["reply"]

    # Receipt upload test (valid PNG image, OCR fallback)
    img = Image.new("RGB", (100, 100), color="white")
    buf = BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    rcpt_res = client.post(
        "/api/receipts/scan",
        data={"file": (buf, "receipt.png")},
        content_type="multipart/form-data",
    )
    assert rcpt_res.status_code == 200
    assert rcpt_res.get_json()["data"]["receipt_path"].endswith(".png")

    # Edit expense check
    patch_res = client.patch(f"/api/expenses/{expense_id}", json={"title": "Scooter & Fuel"})
    assert patch_res.status_code == 200
    assert patch_res.get_json()["data"]["expense"]["title"] == "Scooter & Fuel"


def test_cross_group_authorization_enforced(client):
    _register_and_login(client, "Owner", "owner@example.com")
    grp_res = client.post("/api/groups", json={"name": "Private Group", "group_type": "Roommates"})
    gid = grp_res.get_json()["data"]["group"]["id"]

    client.post("/api/auth/logout")
    _register_and_login(client, "Outsider", "outsider@example.com")

    assert client.get(f"/api/groups/{gid}").status_code == 403
    assert client.get(f"/api/groups/{gid}/balances").status_code == 403
    assert client.post("/api/expenses", json={"group_id": gid, "title": "Hack", "amount": "10"}).status_code == 403


def test_forgot_password_without_smtp(client):
    _register_and_login(client, "ResetUser", "reset@example.com")
    res = client.post("/api/auth/forgot-password", json={"email": "reset@example.com"})
    assert res.status_code == 200
    data = res.get_json()["data"]
    assert data["email_configured"] is False
    assert data["email_sent"] is False
