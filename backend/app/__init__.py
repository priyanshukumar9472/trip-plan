import logging
import os

from dotenv import load_dotenv
from flask import Flask
from werkzeug.exceptions import HTTPException, RequestEntityTooLarge

from app.config import CONFIG_MAP
from app.extensions import cors, db, jwt, limiter, migrate
from app.utils.responses import error_response, success_response


def create_app(config_name=None):
    """Application factory for SmartSplit backend."""
    load_dotenv()

    env_name = config_name or os.getenv("FLASK_ENV", "development")
    cfg_class = CONFIG_MAP.get(env_name, CONFIG_MAP["development"])

    app = Flask(__name__)
    app.config.from_object(cfg_class)

    if env_name == "production":
        for key in ("SECRET_KEY", "JWT_SECRET_KEY", "SQLALCHEMY_DATABASE_URI"):
            if not app.config.get(key):
                raise RuntimeError(f"Missing required production configuration: {key}")

    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)

    # Configure safe logging (never log secrets)
    logging.basicConfig(
        level=logging.INFO if not app.config.get("DEBUG") else logging.DEBUG,
        format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    )

    # Initialize extensions
    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    limiter.init_app(app)

    allowed_origins = [
        o.strip() for o in app.config.get("FRONTEND_URL", "http://localhost:5173").split(",") if o.strip()
    ]
    cors.init_app(
        app,
        resources={r"/api/*": {"origins": allowed_origins}},
        supports_credentials=True,
        allow_headers=["Content-Type", "Authorization", "X-CSRF-TOKEN"],
        methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    )

    # Register models and ensure tables/columns are synchronized
    with app.app_context():
        from app import models  # noqa: F401
        db.create_all()
        try:
            from sqlalchemy import text
            with db.engine.connect() as conn:
                if db.engine.dialect.name == "sqlite":
                    cols = [r[1] for r in conn.execute(text("PRAGMA table_info(expenses)")).fetchall()]
                    if "settlement_status" not in cols:
                        conn.execute(text("ALTER TABLE expenses ADD COLUMN settlement_status VARCHAR(30) DEFAULT 'unsettled'"))
                        conn.commit()
                    idx_names = [r[1] for r in conn.execute(text("PRAGMA index_list(expenses)")).fetchall()]
                    if "ix_expenses_settlement_status" not in idx_names:
                        conn.execute(text("CREATE INDEX IF NOT EXISTS ix_expenses_settlement_status ON expenses (settlement_status)"))
                        conn.commit()
                elif db.engine.dialect.name == "postgresql":
                    conn.execute(text("ALTER TABLE expenses ADD COLUMN IF NOT EXISTS settlement_status VARCHAR(30) DEFAULT 'unsettled'"))
                    conn.execute(text("CREATE INDEX IF NOT EXISTS ix_expenses_settlement_status ON expenses (settlement_status)"))
                    conn.commit()
        except Exception as exc:
            app.logger.warning("Database schema sync check notice: %s", exc)

    # Register blueprints
    from app.routes.ai import ai_bp
    from app.routes.analytics import analytics_bp
    from app.routes.auth import auth_bp
    from app.routes.expenses import expenses_bp
    from app.routes.groups import groups_bp
    from app.routes.notifications import notifications_bp
    from app.routes.receipts import receipts_bp
    from app.routes.settlements import settlements_bp
    from app.routes.trips import trips_bp
    from app.routes.users import users_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(users_bp)
    app.register_blueprint(groups_bp)
    app.register_blueprint(expenses_bp)
    app.register_blueprint(settlements_bp)
    app.register_blueprint(analytics_bp)
    app.register_blueprint(ai_bp)
    app.register_blueprint(receipts_bp)
    app.register_blueprint(notifications_bp)
    app.register_blueprint(trips_bp)

    # Health check endpoint
    @app.route("/api/health", methods=["GET"])
    def health():
        return success_response(
            data={
                "status": "healthy",
                "service": "SmartSplit API",
                "ai_configured": bool(app.config.get("GEMINI_API_KEY")),
                "mail_configured": bool(
                    app.config.get("MAIL_SERVER")
                    and app.config.get("MAIL_USERNAME")
                    and app.config.get("MAIL_PASSWORD")
                ),
            }
        )

    # JWT error handlers
    @jwt.unauthorized_loader
    def handle_missing_jwt(reason):
        return error_response("Authentication required. Please log in.", 401, code="auth_required")

    @jwt.invalid_token_loader
    def handle_invalid_jwt(reason):
        return error_response("Invalid authentication token.", 401, code="invalid_token")

    @jwt.expired_token_loader
    def handle_expired_jwt(jwt_header, jwt_payload):
        return error_response("Your session has expired. Please log in again.", 401, code="token_expired")

    # Centralized HTTP & exception handlers
    @app.errorhandler(RequestEntityTooLarge)
    def handle_file_too_large(e):
        return error_response("Uploaded file exceeds the maximum allowed size (5 MB).", 413)

    @app.errorhandler(429)
    def handle_rate_limit(e):
        return error_response("Too many requests. Please wait a moment and try again.", 429)

    @app.errorhandler(HTTPException)
    def handle_http_exception(e):
        return error_response(e.description or "Request error.", e.code or 400)

    @app.errorhandler(Exception)
    def handle_unexpected_exception(e):
        app.logger.exception("Unhandled server error: %s", type(e).__name__)
        return error_response("An unexpected internal error occurred.", 500)

    # CLI commands
    from app.seed import register_seed_commands

    register_seed_commands(app)

    return app
