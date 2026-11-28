from flask import Blueprint, request

from app.extensions import db
from app.models.notification import Notification
from app.utils.decorators import auth_required, get_current_user
from app.utils.responses import error_response, success_response

notifications_bp = Blueprint("notifications", __name__, url_prefix="/api/notifications")


@notifications_bp.route("", methods=["GET"])
@auth_required
def list_notifications():
    user = get_current_user()
    limit = min(max(request.args.get("limit", 30, type=int), 1), 100)
    items = (
        Notification.query.filter_by(user_id=user.id)
        .order_by(Notification.created_at.desc())
        .limit(limit)
        .all()
    )
    unread_count = Notification.query.filter_by(user_id=user.id, is_read=False).count()
    return success_response(
        data={
            "notifications": [n.to_dict() for n in items],
            "unread_count": unread_count,
        }
    )


@notifications_bp.route("/<int:notif_id>/read", methods=["PATCH"])
@auth_required
def mark_read(notif_id):
    user = get_current_user()
    notif = Notification.query.filter_by(id=notif_id, user_id=user.id).first()
    if not notif:
        return error_response("Notification not found.", 404)
    notif.is_read = True
    db.session.commit()
    return success_response(data={"notification": notif.to_dict()})


@notifications_bp.route("/read-all", methods=["PATCH"])
@auth_required
def mark_all_read():
    user = get_current_user()
    Notification.query.filter_by(user_id=user.id, is_read=False).update({"is_read": True})
    db.session.commit()
    return success_response(message="All notifications marked as read.")
