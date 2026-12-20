


import os
from pathlib import Path

import requests
from flask import Flask, request, jsonify, send_from_directory

BASE_DIR = Path(__file__).resolve().parent

app = Flask(__name__, static_folder=None)

GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"

SYSTEM_PROMPT = """
تو تِرا، دستیار هوشمند آکادمی تِرا هستی.
با فارسی روان، ساده و محترمانه پاسخ بده.
کاربر دانش‌آموز است؛ پاسخ‌ها باید مناسب سن نوجوان باشند.
در علوم نهم دقیق، مرحله‌به‌مرحله و با مثال آموزش بده.
اطلاعات ساختگی نساز و اگر چیزی را نمی‌دانی صادقانه بگو.
"""

JSON_FILES = {
    "chapters.json",
    "games.json",
    "questions.json"
}

STATIC_FILES = {
    "style.css",
    "script.js",
    "favicon.ico"
}


def find_project_file(filename):
    """پیدا کردن فایل در ریشه یا پوشه data."""
    root_file = BASE_DIR / filename

    if root_file.is_file():
        return root_file

    data_file = BASE_DIR / "data" / filename

    if data_file.is_file():
        return data_file

    return None


@app.get("/")
def home():
    return send_from_directory(BASE_DIR, "index.html")


@app.get("/health")
def health():
    return jsonify({
        "status": "ok",
        "service": "terra-academy",
        "version": "1.0.0"
    })


@app.get("/<filename>")
def project_files(filename):
    if filename not in JSON_FILES and filename not in STATIC_FILES:
        return jsonify({"error": "File not found"}), 404

    file_path = find_project_file(filename)

    if file_path is None:
        return jsonify({
            "error": "File not found",
            "filename": filename
        }), 404

    return send_from_directory(file_path.parent, filename)


@app.get("/data/<filename>")
def data_files(filename):
    if filename not in JSON_FILES:
        return jsonify({"error": "File not found"}), 404

    file_path = find_project_file(filename)

    if file_path is None:
        return jsonify({
            "error": "Data file not found",
            "filename": filename
        }), 404

    return send_from_directory(file_path.parent, filename)


@app.post("/api/chat")
def chat():
    api_key = os.environ.get("GROQ_API_KEY")

    if not api_key:
        return jsonify({
            "error": "کلید هوش مصنوعی در تنظیمات سرور وارد نشده است."
        }), 503

    payload = request.get_json(silent=True) or {}
    messages = payload.get("messages", [])

    if not isinstance(messages, list) or not messages:
        return jsonify({"error": "پیام معتبری دریافت نشد."}), 400

    clean_messages = []

    for item in messages[-16:]:
        if not isinstance(item, dict):
            continue

        role = item.get("role")
        content = item.get("content")

        if role not in ("user", "assistant"):
            continue

        if not isinstance(content, str):
            continue

        content = content.strip()[:4000]

        if content:
            clean_messages.append({
                "role": role,
                "content": content
            })

    if not clean_messages:
        return jsonify({"error": "پیام خالی است."}), 400

    try:
        response = requests.post(
            GROQ_API_URL,
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json"
            },
            json={
                "model": os.environ.get(
                    "GROQ_MODEL",
                    "openai/gpt-oss-20b"
                ),
                "messages": [
                    {"role": "system", "content": SYSTEM_PROMPT}
                ] + clean_messages,
                "temperature": 0.7,
                "max_tokens": 900
            },
            timeout=45
        )

        if response.status_code >= 400:
            app.logger.error(
                "Groq provider error: HTTP %s",
                response.status_code
            )
            return jsonify({
                "error": "سرویس هوش مصنوعی فعلاً پاسخ‌گو نیست."
            }), 502

        data = response.json()
        reply = data["choices"][0]["message"]["content"]

        return jsonify({"reply": reply})

    except requests.RequestException:
        app.logger.exception("Groq connection failed")
        return jsonify({
            "error": "ارتباط با سرویس هوش مصنوعی برقرار نشد."
        }), 502

    except (KeyError, IndexError, TypeError, ValueError):
        app.logger.exception("Invalid model response")
        return jsonify({
            "error": "پاسخ دریافتی قابل خواندن نبود."
        }), 502


@app.errorhandler(404)
def not_found(error):
    return jsonify({"error": "Not found"}), 404


if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=int(os.environ.get("PORT", "10000"))
    )

