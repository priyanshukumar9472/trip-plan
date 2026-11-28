from flask import Blueprint, request

from app.extensions import limiter
from app.services.ai_service import (
    chat_with_assistant,
    generate_budget_suggestions,
    generate_spending_insights,
)
from app.utils.decorators import auth_required, get_current_user
from app.utils.responses import error_response, success_response

ai_bp = Blueprint("ai", __name__, url_prefix="/api/ai")


@ai_bp.route("/insights", methods=["POST"])
@auth_required
@limiter.limit("20 per minute")
def insights():
    user = get_current_user()
    result = generate_spending_insights(user.id)
    return success_response(data=result)


@ai_bp.route("/chat", methods=["POST"])
@auth_required
@limiter.limit("30 per minute")
def chat():
    user = get_current_user()
    data = request.get_json(silent=True) or {}
    message = data.get("message")
    history = data.get("history", [])
    try:
        result = chat_with_assistant(user.id, message, history)
    except ValueError as exc:
        return error_response(str(exc), 400)
    return success_response(data=result)


@ai_bp.route("/budget-suggestions", methods=["POST"])
@auth_required
@limiter.limit("20 per minute")
def budget_suggestions():
    user = get_current_user()
    result = generate_budget_suggestions(user.id)
    return success_response(data=result)
