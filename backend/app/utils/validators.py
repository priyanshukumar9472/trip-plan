from datetime import date, datetime
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
import re


MONEY_QUANT = Decimal("0.01")
PCT_QUANT = Decimal("0.01")
EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

ALLOWED_GROUP_TYPES = {"Hostel", "Trip", "Roommates", "Other"}
ALLOWED_SPLIT_TYPES = {"equal", "unequal", "percentage"}
ALLOWED_CATEGORIES = {
    "Food & Dining",
    "Groceries",
    "Rent & Hostel",
    "Utilities & WiFi",
    "Travel & Transport",
    "Entertainment",
    "Shopping",
    "Medical",
    "Other",
}
ALLOWED_PAYMENT_METHODS = {"Cash", "UPI", "Bank Transfer", "Card", "Other"}


def parse_decimal(value, field_name="amount", quant=MONEY_QUANT, allow_zero=False):
    """Parse a numeric/string input into a fixed-precision Decimal."""
    if value is None or isinstance(value, bool):
        raise ValueError(f"{field_name} is required.")
    try:
        dec = Decimal(str(value).strip())
    except (InvalidOperation, ValueError):
        raise ValueError(f"{field_name} must be a valid decimal number.")

    if dec.is_nan() or dec.is_infinite():
        raise ValueError(f"{field_name} must be a finite number.")

    # Check excessive decimal places (>2)
    if dec.as_tuple().exponent < -2:
        raise ValueError(f"{field_name} cannot have more than 2 decimal places.")

    dec = dec.quantize(quant, rounding=ROUND_HALF_UP)
    if allow_zero:
        if dec < Decimal("0.00"):
            raise ValueError(f"{field_name} cannot be negative.")
    else:
        if dec <= Decimal("0.00"):
            raise ValueError(f"{field_name} must be greater than zero.")
    return dec


def validate_email(email):
    """Normalize and validate an email address."""
    if not email or not isinstance(email, str):
        raise ValueError("Email is required.")
    cleaned = email.strip().lower()
    if len(cleaned) > 255 or not EMAIL_REGEX.match(cleaned):
        raise ValueError("Please provide a valid email address.")
    return cleaned


def validate_password(password):
    """Validate password complexity requirements."""
    if not password or not isinstance(password, str):
        raise ValueError("Password is required.")
    if len(password) < 8:
        raise ValueError("Password must be at least 8 characters long.")
    if len(password) > 128:
        raise ValueError("Password must be 128 characters or fewer.")
    if not re.search(r"[A-Za-z]", password) or not re.search(r"\d", password):
        raise ValueError("Password must contain at least one letter and one number.")
    return password


def parse_date(value, default_today=False):
    """Parse an ISO date string (YYYY-MM-DD) into a Python date."""
    if value is None or str(value).strip() == "":
        if default_today:
            return datetime.utcnow().date()
        raise ValueError("Date is required.")
    if isinstance(value, date) and not isinstance(value, datetime):
        return value
    raw = str(value).strip()[:10]
    try:
        return datetime.strptime(raw, "%Y-%m-%d").date()
    except ValueError:
        raise ValueError("Date must be in YYYY-MM-DD format.")
