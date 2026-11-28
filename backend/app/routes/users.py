from flask import Blueprint, request

from app.extensions import db
from app.services.auth_service import log_audit
from app.utils.decorators import auth_required, get_current_user
from app.utils.responses import error_response, success_response
from app.utils.validators import validate_password

users_bp = Blueprint("users", __name__, url_prefix="/api/users")


@users_bp.route("/me", methods=["GET"])
@auth_required
def get_profile():
    user = get_current_user()
    return success_response(data={"user": user.to_dict()})


@users_bp.route("/me", methods=["PATCH"])
@auth_required
def update_profile():
    user = get_current_user()
    data = request.get_json(silent=True) or {}

    if "name" in data:
        name = (data.get("name") or "").strip()
        if len(name) < 2 or len(name) > 120:
            return error_response("Name must be between 2 and 120 characters.", 400)
        user.name = name

    if "profile_image" in data:
        img = (data.get("profile_image") or "").strip()
        if len(img) > 500:
            return error_response("Profile image URL is too long.", 400)
        user.profile_image = img or None

    prefs = data.get("notification_preferences")
    if isinstance(prefs, dict):
        if "expense_added" in prefs:
            user.notify_expense_added = bool(prefs["expense_added"])
        if "member_added" in prefs:
            user.notify_member_added = bool(prefs["member_added"])
        if "settlement" in prefs:
            user.notify_settlement = bool(prefs["settlement"])
        if "group_updates" in prefs:
            user.notify_group_updates = bool(prefs["group_updates"])

    log_audit(user.id, "profile_updated", "user", user.id)
    db.session.commit()
    return success_response(data={"user": user.to_dict()}, message="Profile updated successfully.")


@users_bp.route("/me/password", methods=["PATCH"])
@auth_required
def change_password():
    user = get_current_user()
    data = request.get_json(silent=True) or {}
    current_password = data.get("current_password") or ""
    if not current_password or not user.check_password(current_password):
        return error_response("Current password is incorrect.", 400)

    try:
        new_password = validate_password(data.get("new_password"))
    except ValueError as exc:
        return error_response(str(exc), 400)

    if current_password == new_password:
        return error_response("New password must be different from current password.", 400)

    user.set_password(new_password)
    log_audit(user.id, "password_changed", "user", user.id)
    db.session.commit()
    return success_response(message="Password updated successfully.")
