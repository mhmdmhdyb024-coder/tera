
import os
import requests
from pathlib import Path
from flask import Flask, request, jsonify, send_from_directory

BASE_DIR = Path(__file__).resolve().parent

app = Flask(
    __name__,
    static_folder=str(BASE_DIR),
    static_url_path=""
)

GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"

SYSTEM_PROMPT = """
تو تِرا، دستیار هوشمند آکادمی تِرا هستی.
با فارسی روان، ساده و محترمانه پاسخ بده.
کاربر دانش‌آموز است و پاسخ‌ها باید مناسب سن نوجوان باشند.
در علوم نهم دقیق، مرحله‌به‌مرحله و با مثال آموزش بده.
اطلاعات ساختگی نساز و اگر چیزی را نمی‌دانی صادقانه بگو.
"""

@app.route("/")
def home():
    return send_from_directory(BASE_DIR, "index.html")

@app.route("/health")
def health():
    return jsonify({
        "status": "ok",
        "service": "terra-academy",
        "version": "1.0.0"
    })

@app.route("/api/chat", methods=["POST"])
def chat():
    api_key = os.environ.get("GROQ_API_KEY")

    if not api_key:
        return jsonify({
            "error": "کلید هوش مصنوعی در سرور تنظیم نشده است."
        }), 503

    payload = request.get_json(silent=True) or {}
    messages = payload.get("messages", [])

    if not isinstance(messages, list) or not messages:
        return jsonify({"error": "پیام معتبر نیست."}), 400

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
        result = requests.post(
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

        if result.status_code >= 400:
            app.logger.error(
                "Groq error: %s",
                result.status_code
            )
            return jsonify({
                "error": "سرویس هوش مصنوعی پاسخ‌گو نیست."
            }), 502

        data = result.json()
        reply = data["choices"][0]["message"]["content"]

        return jsonify({"reply": reply})

    except requests.RequestException:
        app.logger.exception("Groq connection error")
        return jsonify({
            "error": "ارتباط با هوش مصنوعی برقرار نشد."
        }), 502

    except (KeyError, IndexError, TypeError, ValueError):
        app.logger.exception("Invalid model response")
        return jsonify({
            "error": "پاسخ دریافتی معتبر نیست."
        }), 502


if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 10000))
    )

    app.run(host="0.0.0.0", port=int(os.getenv("PORT", "5000")), debug=False)
