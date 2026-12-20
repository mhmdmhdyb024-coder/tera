import json
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app import app

def test_health():
    client = app.test_client()
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json["status"] == "ok"

def test_public_assets_and_content():
    client = app.test_client()
    assert client.get("/").status_code == 200
    assert client.get("/style.css").status_code == 200
    assert client.get("/script.js").status_code == 200
    chapters = client.get("/data/chapters.json").get_json()
    games = client.get("/data/games.json").get_json()
    assert len(chapters) == 15
    assert len(games) == 20

def test_chat_validation():
    client = app.test_client()
    assert client.post("/api/chat", json={"message": ""}).status_code == 400
    assert client.post("/api/chat", json={"message": "سلام"}).status_code in (200, 503)
