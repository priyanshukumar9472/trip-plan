from flask import Blueprint, request
from flask_jwt_extended import create_access_token, set_access_cookies, unset_jwt_cookies

from app.extensions import db, limiter
from app.models.user import User
from app.services.auth_service import consume_password_reset_token, create_password_reset, log_audit
from app.utils.decorators import auth_required, get_current_user
from app.utils.responses import error_response, success_response
from app.utils.validators import validate_email, validate_password

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.route("/register", methods=["POST"])
@limiter.limit("10 per minute")
def register():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    if len(name) < 2 or len(name) > 120:
        return error_response("Name must be between 2 and 120 characters.", 400)

    try:
        email = validate_email(data.get("email"))
        password = validate_password(data.get("password"))
    except ValueError as exc:
        return error_response(str(exc), 400)

    if User.query.filter_by(email=email).first():
        return error_response("An account with this email already exists.", 409)

    user = User(name=name, email=email)
    user.set_password(password)
    db.session.add(user)
    db.session.flush()
    log_audit(user.id, "user_registered", "user", user.id)
    db.session.commit()

    access_token = create_access_token(identity=str(user.id))
    resp, status = success_response(
        data={"user": user.to_dict()},
        message="Account created successfully.",
        status_code=201,
    )
    set_access_cookies(resp, access_token)
    return resp, status


@auth_bp.route("/login", methods=["POST"])
@limiter.limit("15 per minute")
def login():
    data = request.get_json(silent=True) or {}
    try:
        email = validate_email(data.get("email"))
    except ValueError as exc:
        return error_response(str(exc), 400)

    password = data.get("password") or ""
    if not password:
        return error_response("Password is required.", 400)

    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password):
        return error_response("Invalid email or password.", 401)

    if not user.is_active:
        return error_response("This account has been deactivated.", 403)

    log_audit(user.id, "user_logged_in", "user", user.id)
    db.session.commit()

    access_token = create_access_token(identity=str(user.id))
    resp, status = success_response(
        data={"user": user.to_dict()},
        message="Logged in successfully.",
        status_code=200,
    )
    set_access_cookies(resp, access_token)
    return resp, status


@auth_bp.route("/logout", methods=["POST"])
def logout():
    resp, status = success_response(message="Logged out successfully.", status_code=200)
    unset_jwt_cookies(resp)
    return resp, status


@auth_bp.route("/forgot-password", methods=["POST"])
@limiter.limit("5 per minute")
def forgot_password():
    data = request.get_json(silent=True) or {}
    try:
        email = validate_email(data.get("email"))
    except ValueError as exc:
        return error_response(str(exc), 400)

    result = create_password_reset(email)
    return success_response(data=result, message=result["message"], status_code=200)


@auth_bp.route("/reset-password", methods=["POST"])
@limiter.limit("10 per minute")
def reset_password():
    data = request.get_json(silent=True) or {}
    token = data.get("token")
    try:
        new_password = validate_password(data.get("password"))
        consume_password_reset_token(token, new_password)
    except ValueError as exc:
        return error_response(str(exc), 400)

    return success_response(message="Password has been reset successfully. You can now log in.", status_code=200)


@auth_bp.route("/me", methods=["GET"])
@auth_required
def me():
    user = get_current_user()
    return success_response(data={"user": user.to_dict()}, status_code=200)
