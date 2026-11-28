from datetime import date
import os
import re
import uuid

from flask import current_app
from PIL import Image
from werkzeug.utils import secure_filename

ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}


def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


def save_receipt_file(file_storage):
    """Validate and save an uploaded receipt image safely."""
    if not file_storage or not file_storage.filename:
        raise ValueError("No receipt file provided.")
    if not allowed_file(file_storage.filename):
        raise ValueError("Unsupported file type. Allowed formats: PNG, JPG, JPEG, WEBP.")

    # Verify actual image integrity with Pillow
    try:
        file_storage.stream.seek(0)
        img = Image.open(file_storage.stream)
        img.verify()
        file_storage.stream.seek(0)
    except Exception:
        raise ValueError("Uploaded file is not a valid image.")

    upload_dir = current_app.config["UPLOAD_FOLDER"]
    os.makedirs(upload_dir, exist_ok=True)
    safe_orig = secure_filename(file_storage.filename)
    ext = safe_orig.rsplit(".", 1)[1].lower()
    unique_name = f"receipt_{uuid.uuid4().hex}.{ext}"
    full_path = os.path.join(upload_dir, unique_name)
    file_storage.save(full_path)
    return unique_name, full_path


def _parse_ocr_text(raw_text):
    """Extract merchant, total amount, tax, date, and line items from OCR text."""
    lines = [ln.strip() for ln in raw_text.splitlines() if ln.strip()]
    merchant = lines[0][:100] if lines else ""

    # Amount detection: prioritize lines mentioning total/grand total/net payable
    total_amount = None
    tax_amount = None
    money_pattern = re.compile(r"(?:₹|rs\.?|inr|\$)?\s*(\d{1,6}(?:[.,]\d{2})?)", re.IGNORECASE)

    for ln in reversed(lines):
        low = ln.lower()
        matches = money_pattern.findall(ln)
        if not matches:
            continue
        val_str = matches[-1].replace(",", "")
        try:
            val = float(val_str)
        except ValueError:
            continue
        if total_amount is None and any(k in low for k in ("grand total", "net total", "total", "amount due", "payable")):
            total_amount = f"{val:.2f}"
        if tax_amount is None and any(k in low for k in ("gst", "tax", "cgst", "sgst", "vat")):
            tax_amount = f"{val:.2f}"

    # Date detection
    detected_date = None
    date_patterns = [
        r"(\d{4}-\d{2}-\d{2})",
        r"(\d{2}/\d{2}/\d{4})",
        r"(\d{2}-\d{2}-\d{4})",
    ]
    for pat in date_patterns:
        m = re.search(pat, raw_text)
        if m:
            raw_d = m.group(1)
            if len(raw_d) == 10 and raw_d[4] == "-":
                detected_date = raw_d
                break
            sep = "/" if "/" in raw_d else "-"
            parts = raw_d.split(sep)
            if len(parts) == 3 and len(parts[2]) == 4:
                detected_date = f"{parts[2]}-{parts[1]}-{parts[0]}"
                break

    items = []
    for ln in lines[1:12]:
        if any(k in ln.lower() for k in ("total", "gst", "tax", "thank", "invoice", "receipt")):
            continue
        if len(ln) >= 3:
            items.append(ln[:80])

    return {
        "merchant": merchant,
        "amount": total_amount,
        "tax": tax_amount,
        "date": detected_date or date.today().isoformat(),
        "items": items[:8],
    }


def scan_receipt_image(file_storage):
    """
    Save uploaded receipt and attempt real OCR via Tesseract if available.
    Never returns fabricated OCR results. Falls back cleanly to manual entry if OCR is unavailable.
    """
    filename, full_path = save_receipt_file(file_storage)

    tesseract_cmd = current_app.config.get("TESSERACT_CMD", "").strip()
    try:
        import pytesseract

        if tesseract_cmd:
            pytesseract.pytesseract.tesseract_cmd = tesseract_cmd

        img = Image.open(full_path)
        raw_text = pytesseract.image_to_string(img)
        if raw_text and raw_text.strip():
            extracted = _parse_ocr_text(raw_text)
            return {
                "ocr_available": True,
                "receipt_path": filename,
                "extracted": extracted,
                "raw_text": raw_text[:1000],
                "message": "Receipt scanned. Please verify and edit all extracted details before saving.",
            }
        return {
            "ocr_available": True,
            "receipt_path": filename,
            "extracted": {
                "merchant": "",
                "amount": None,
                "tax": None,
                "date": date.today().isoformat(),
                "items": [],
            },
            "raw_text": "",
            "message": "Receipt uploaded, but no readable text was detected. Please enter details manually.",
        }
    except Exception:
        return {
            "ocr_available": False,
            "receipt_path": filename,
            "extracted": {
                "merchant": "",
                "amount": None,
                "tax": None,
                "date": date.today().isoformat(),
                "items": [],
            },
            "message": (
                "Receipt uploaded safely, but local OCR (Tesseract) is not installed or configured on the server. "
                "Please enter the expense details manually below."
            ),
        }
