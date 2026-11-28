from datetime import datetime, timedelta, timezone
import hashlib
import logging
import secrets
import smtplib
from email.message import EmailMessage

from flask import current_app

from app.extensions import db
from app.models import AuditLog, PasswordResetToken, User, ensure_utc, utcnow

logger = logging.getLogger(__name__)


def log_audit(user_id, action, entity_type, entity_id=None, details=None):
    """Write an entry to audit_logs."""
    entry = AuditLog(
        user_id=user_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        details=details,
    )
    db.session.add(entry)


def _hash_token(raw_token):
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def is_mail_configured():
    cfg = current_app.config
    return bool(cfg.get("MAIL_SERVER") and cfg.get("MAIL_USERNAME") and cfg.get("MAIL_PASSWORD"))


def create_password_reset(email):
    """
    Initiate password reset for an active user.

    Never exposes secret reset tokens in API responses.
    Sends email if SMTP is configured; otherwise logs a development-only hint on server console.
    """
    user = User.query.filter_by(email=email.strip().lower(), is_active=True).first()
    mail_ready = is_mail_configured()

    if not user:
        return {
            "email_configured": mail_ready,
            "email_sent": False,
            "message": (
                "If an account with that email exists, password reset instructions have been processed."
                if mail_ready
                else "Email delivery is not configured in this environment. No email was sent."
            ),
        }

    # Invalidate previous unused tokens for this user
    PasswordResetToken.query.filter_by(user_id=user.id, used_at=None).delete()

    raw_token = secrets.token_urlsafe(32)
    token_hash = _hash_token(raw_token)
    expires_at = utcnow() + timedelta(minutes=30)

    reset_entry = PasswordResetToken(
        user_id=user.id,
        token_hash=token_hash,
        expires_at=expires_at,
    )
    db.session.add(reset_entry)
    log_audit(user.id, "password_reset_requested", "user", user.id)
    db.session.commit()

    frontend_url = current_app.config.get("FRONTEND_URL", "http://localhost:5173").rstrip("/")
    reset_link = f"{frontend_url}/reset-password?token={raw_token}"

    if mail_ready:
        try:
            msg = EmailMessage()
            msg["Subject"] = "SmartSplit Password Reset"
            msg["From"] = current_app.config.get("MAIL_DEFAULT_SENDER") or current_app.config["MAIL_USERNAME"]
            msg["To"] = user.email
            msg.set_content(
                f"Hello {user.name},\n\n"
                f"Use the link below within 30 minutes to reset your SmartSplit password:\n"
                f"{reset_link}\n\n"
                f"If you did not request this, you can safely ignore this message."
            )
            with smtplib.SMTP(current_app.config["MAIL_SERVER"], current_app.config["MAIL_PORT"], timeout=10) as server:
                if current_app.config.get("MAIL_USE_TLS", True):
                    server.starttls()
                server.login(current_app.config["MAIL_USERNAME"], current_app.config["MAIL_PASSWORD"])
                server.send_message(msg)
            return {
                "email_configured": True,
                "email_sent": True,
                "message": "If an account with that email exists, a password reset email has been sent.",
            }
        except Exception as exc:
            logger.error("SMTP delivery failed during password reset: %s", type(exc).__name__)
            return {
                "email_configured": True,
                "email_sent": False,
                "message": "Email server is configured but delivery failed. Please check SMTP settings.",
            }

    # Development fallback: never return raw token in JSON response; log to backend console only in development
    if current_app.config.get("FLASK_ENV") == "development":
        logger.warning("[DEV ONLY] Password reset link for %s: %s", user.email, reset_link)
        return {
            "email_configured": False,
            "email_sent": False,
            "message": (
                "Email provider is not configured (MAIL_SERVER missing). "
                "No email was sent. In development mode, check the backend server console for the reset link."
            ),
        }

    return {
        "email_configured": False,
        "email_sent": False,
        "message": "Email delivery is not configured on this server. Contact the administrator to enable SMTP.",
    }


def consume_password_reset_token(raw_token, new_password):
    """Verify and consume a single-use password reset token."""
    if not raw_token or not isinstance(raw_token, str):
        raise ValueError("Reset token is required.")

    token_hash = _hash_token(raw_token.strip())
    entry = PasswordResetToken.query.filter_by(token_hash=token_hash).first()
    if not entry:
        raise ValueError("Invalid or expired password reset token.")
    if entry.used_at is not None:
        raise ValueError("This password reset token has already been used.")
    if ensure_utc(entry.expires_at) < datetime.now(timezone.utc):
        raise ValueError("This password reset token has expired.")

    user = db.session.get(User, entry.user_id)
    if not user or not user.is_active:
        raise ValueError("Account is inactive or unavailable.")

    user.set_password(new_password)
    entry.used_at = utcnow()
    log_audit(user.id, "password_reset_completed", "user", user.id)
    db.session.commit()
    return user
