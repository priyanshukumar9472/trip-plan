import os
from flask import Blueprint, current_app, request, send_from_directory

from app.services.receipt_service import scan_receipt_image
from app.utils.decorators import auth_required
from app.utils.responses import error_response, success_response

receipts_bp = Blueprint("receipts", __name__, url_prefix="/api/receipts")


@receipts_bp.route("/scan", methods=["POST"])
@auth_required
def scan_receipt():
    if "file" not in request.files:
        return error_response("No file part named 'file' found in request.", 400)
    file_storage = request.files["file"]
    try:
        result = scan_receipt_image(file_storage)
    except ValueError as exc:
        return error_response(str(exc), 400)
    return success_response(data=result, message=result["message"])


@receipts_bp.route("/uploads/<path:filename>", methods=["GET"])
@auth_required
def serve_receipt(filename):
    safe_name = os.path.basename(filename)
    upload_dir = current_app.config["UPLOAD_FOLDER"]
    full = os.path.join(upload_dir, safe_name)
    if not os.path.isfile(full):
        return error_response("Receipt file not found.", 404)
    return send_from_directory(upload_dir, safe_name)
