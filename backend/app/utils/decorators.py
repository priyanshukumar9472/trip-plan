from functools import wraps
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request

from app.extensions import db
from app.models.group_member import GroupMember
from app.models.user import User
from app.utils.responses import error_response


def get_current_user():
    """Return the authenticated active User object or None."""
    identity = get_jwt_identity()
    if not identity:
        return None
    try:
        user_id = int(identity)
    except (TypeError, ValueError):
        return None
    user = db.session.get(User, user_id)
    if not user or not user.is_active:
        return None
    return user


def auth_required(fn):
    """Decorator enforcing valid JWT and active user account."""

    @wraps(fn)
    def wrapper(*args, **kwargs):
        verify_jwt_in_request()
        user = get_current_user()
        if not user:
            return error_response("Authentication required or user inactive.", 401)
        return fn(*args, **kwargs)

    return wrapper


def require_group_member(group_id, user_id, require_admin=False):
    """Check active membership (and optional admin role) in a group."""
    membership = GroupMember.query.filter_by(
        group_id=group_id,
        user_id=user_id,
        membership_status="active",
    ).first()
    if not membership:
        return None, error_response("You do not have access to this group.", 403)
    if require_admin and membership.role != "admin":
        return None, error_response("Group admin permission is required for this action.", 403)
    return membership, None
