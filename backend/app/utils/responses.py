from flask import jsonify


def success_response(data=None, message=None, status_code=200, meta=None):
    """Return a consistent JSON success envelope."""
    payload = {"success": True}
    if message:
        payload["message"] = message
    if data is not None:
        payload["data"] = data
    if meta is not None:
        payload["meta"] = meta
    return jsonify(payload), status_code


def error_response(message, status_code=400, errors=None, code=None):
    """Return a consistent JSON error envelope."""
    payload = {
        "success": False,
        "error": message,
    }
    if code:
        payload["code"] = code
    if errors:
        payload["errors"] = errors
    return jsonify(payload), status_code
