from app.extensions import db
from app.models.notification import Notification
from app.models.user import User


def create_notification(user_id, title, message, notification_type="general"):
    """Create an in-app notification if user preferences allow it."""
    user = db.session.get(User, user_id)
    if not user or not user.is_active:
        return None

    pref_map = {
        "expense_added": user.notify_expense_added,
        "member_added": user.notify_member_added,
        "settlement": user.notify_settlement,
        "group_update": user.notify_group_updates,
    }
    if notification_type in pref_map and not pref_map[notification_type]:
        return None

    notif = Notification(
        user_id=user_id,
        title=title[:140],
        message=message,
        notification_type=notification_type,
    )
    db.session.add(notif)
    return notif


def notify_group_members(memberships, actor_user_id, title, message, notification_type="general"):
    """Send in-app notification to all active group members except the actor."""
    for m in memberships:
        if m.membership_status == "active" and m.user_id != actor_user_id:
            create_notification(m.user_id, title, message, notification_type)
