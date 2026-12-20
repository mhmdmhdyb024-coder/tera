import os, json, logging
from pathlib import Path
from flask import Flask, jsonify, request, send_from_directory
from werkzeug.exceptions import BadRequest
import requests

BASE = Path(__file__).resolve().parent
app = Flask(__name__, static_folder=None)
app.config["MAX_CONTENT_LENGTH"] = 64 * 1024
logging.basicConfig(level=logging.INFO)

def load_json(name):
    with (BASE / "data" / name).open(encoding="utf-8") as f:
        return json.load(f)

@app.get("/")
def index():
    return send_from_directory(BASE, "index.html")

@app.get("/<path:filename>")
def public_files(filename):
    # Only serve explicitly public project assets; never expose Python/config files.
    allowed = {"style.css", "script.js", "favicon.ico"}
    if filename in allowed:
        return send_from_directory(BASE, filename)
    if filename.startswith("data/") and ".." not in filename:
        return send_from_directory(BASE, filename)
    return jsonify(error="Not found"), 404

@app.get("/health")
def health():
    return jsonify(status="ok", service="terra-academy", version="1.0.0")

@app.get("/api/content")
def content():
    return jsonify(chapters=load_json("chapters.json"), games=load_json("games.json"))

@app.post("/api/chat")
def chat():
    if not request.is_json:
        return jsonify(error="درخواست باید JSON باشد."), 415
    try:
        payload = request.get_json()
    except BadRequest:
        return jsonify(error="JSON نامعتبر است."), 400
    message = payload.get("message") if isinstance(payload, dict) else None
    history = payload.get("history", []) if isinstance(payload, dict) else []
    if not isinstance(message, str) or not message.strip() or len(message) > 1500:
        return jsonify(error="متن پیام باید بین ۱ تا ۱۵۰۰ نویسه باشد."), 400
    if not isinstance(history, list) or len(history) > 12:
        return jsonify(error="تاریخچه نامعتبر است."), 400
    clean = []
    for item in history:
        if not isinstance(item, dict) or item.get("role") not in ("user", "assistant") or not isinstance(item.get("content"), str):
            return jsonify(error="ساختار تاریخچه نامعتبر است."), 400
        clean.append({"role": item["role"], "content": item["content"][:1500]})
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        return jsonify(error="دستیار آنلاین پیکربندی نشده است؛ GROQ_API_KEY تنظیم نشده."), 503
    try:
        response = requests.post(
            "https://api.groq.com/openai/v1/chat/completions",
            headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
            json={"model": os.getenv("GROQ_MODEL", "openai/gpt-oss-20b"),
                  "messages": [{"role":"system","content":"تو دستیار آموزشی تِرا برای دانش‌آموزان علوم پایه نهم ایران هستی. فارسی روان، دقیق و ایمن پاسخ بده. مفاهیم را مرحله‌ای توضیح بده و پاسخ را متناسب با سن دانش‌آموز نگه دار."}] + clean + [{"role":"user","content":message.strip()}],
                  "temperature":0.5, "max_tokens":900},
            timeout=(8, 35)
        )
        if response.status_code >= 400:
            app.logger.warning("Groq returned HTTP %s", response.status_code)
            return jsonify(error="سرویس هوش مصنوعی موقتاً پاسخ‌گو نیست."), 502
        data = response.json()
        reply = data["choices"][0]["message"]["content"]
        if not isinstance(reply, str) or not reply.strip():
            raise ValueError("empty response")
        return jsonify(reply=reply[:8000])
    except requests.Timeout:
        return jsonify(error="زمان پاسخ‌گویی سرویس به پایان رسید."), 504
    except (requests.RequestException, ValueError, KeyError, IndexError):
        app.logger.exception("Chat provider failure")
        return jsonify(error="ارتباط با سرویس هوش مصنوعی برقرار نشد."), 502

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", "5000")), debug=False)
