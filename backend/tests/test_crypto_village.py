"""Backend tests for Crypto Village MVP - all /api endpoints"""
import os
import time
import pytest
import requests
import re

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://crypto-village.preview.emergentagent.com').rstrip('/')
API = f"{BASE_URL}/api"

TX_HASH_RE = re.compile(r"^0x[0-9a-fA-F]{64}$")


@pytest.fixture(scope="session")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# -------- Basic health --------
def test_root(session):
    r = session.get(f"{API}/")
    assert r.status_code == 200
    data = r.json()
    assert data.get("status") == "alive"


# -------- Agents --------
def test_get_agents_returns_six(session):
    r = session.get(f"{API}/agents")
    assert r.status_code == 200
    agents = r.json()
    assert isinstance(agents, list)
    assert len(agents) == 6
    ids = {a["id"] for a in agents}
    assert ids == {"farmer", "merchant", "blacksmith", "quest_giver", "innkeeper", "boss"}
    # verify no mongo _id
    for a in agents:
        assert "_id" not in a
        assert "balance_usdc" in a


# -------- Player --------
def test_get_player(session):
    r = session.get(f"{API}/player")
    assert r.status_code == 200
    p = r.json()
    assert p["id"] == "player"
    assert "wallet_address" in p and p["wallet_address"].startswith("0x")
    assert isinstance(p["balance_usdc"], (int, float))
    assert isinstance(p["inventory"], list)


# -------- Shop --------
def test_get_shop_market(session):
    r = session.get(f"{API}/shop/market")
    assert r.status_code == 200
    data = r.json()
    assert data["location"] == "market"
    skus = {i["sku"] for i in data["items"]}
    assert {"bread", "sword", "potion", "shield"}.issubset(skus)


def test_get_shop_unknown_location(session):
    r = session.get(f"{API}/shop/nowhere")
    assert r.status_code == 200
    assert r.json()["items"] == []


# -------- Dialogue (fallback is acceptable) --------
def test_get_dialogue_market(session):
    r = session.get(f"{API}/dialogue/market")
    assert r.status_code == 200
    d = r.json()
    assert d["location"] == "market"
    assert d["speaker"] == "Merchant Bob"
    assert isinstance(d["text"], str) and len(d["text"]) > 0


def test_get_dialogue_unknown(session):
    r = session.get(f"{API}/dialogue/nowhere")
    assert r.status_code == 404


# -------- Transactions & Messages (populated by background loop) --------
def test_transactions_and_messages_populate(session):
    # Wait a bit to allow background loop
    time.sleep(10)
    tx = session.get(f"{API}/transactions").json()
    msgs = session.get(f"{API}/messages").json()
    assert isinstance(tx, list)
    assert isinstance(msgs, list)
    # After 10s we expect at least one a2a transaction
    a2a = [t for t in tx if t.get("kind") == "a2a"]
    assert len(a2a) >= 1, "Background economy loop did not insert any a2a tx in 10s"
    # tx_hash format
    for t in tx:
        assert TX_HASH_RE.match(t.get("tx_hash", "")), f"bad tx_hash: {t.get('tx_hash')}"
    assert len(msgs) >= 1


# -------- Buy flow with verification --------
def test_buy_bread_updates_balance_and_inventory(session):
    before = session.get(f"{API}/player").json()
    bal_before = before["balance_usdc"]
    inv_bread_before = next((i["qty"] for i in before["inventory"] if i["sku"] == "bread"), 0)

    r = session.post(f"{API}/shop/buy", json={"location": "market", "sku": "bread", "qty": 1})
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["ok"] is True
    assert TX_HASH_RE.match(data["tx"]["tx_hash"])
    assert data["tx"]["kind"] == "buy"
    assert data["tx"]["amount"] == 3.0

    after = session.get(f"{API}/player").json()
    assert round(after["balance_usdc"], 2) == round(bal_before - 3.0, 2)
    inv_bread_after = next((i["qty"] for i in after["inventory"] if i["sku"] == "bread"), 0)
    assert inv_bread_after == inv_bread_before + 1


def test_buy_invalid_item(session):
    r = session.post(f"{API}/shop/buy", json={"location": "market", "sku": "unicorn", "qty": 1})
    assert r.status_code == 404


# -------- Quest gen / accept / complete --------
def test_quest_generate_accept_complete(session):
    # Generate
    r = session.post(f"{API}/quests/generate", json={"difficulty": "Normal"})
    assert r.status_code == 200
    q = r.json()
    qid = q["id"]
    assert q["status"] == "available"
    assert isinstance(q["reward"], (int, float)) and q["reward"] > 0
    assert isinstance(q["title"], str) and len(q["title"]) > 0
    assert isinstance(q["lore"], str) and len(q["lore"]) > 0

    # List
    quests = session.get(f"{API}/quests").json()
    assert any(x["id"] == qid for x in quests)

    # Accept
    r = session.post(f"{API}/quests/{qid}/accept")
    assert r.status_code == 200
    after_accept = next(x for x in session.get(f"{API}/quests").json() if x["id"] == qid)
    assert after_accept["status"] == "active"

    # Complete
    bal_before = session.get(f"{API}/player").json()["balance_usdc"]
    r = session.post(f"{API}/quests/{qid}/complete")
    assert r.status_code == 200
    data = r.json()
    reward = data["reward"]
    assert TX_HASH_RE.match(data["tx"]["tx_hash"])

    bal_after = session.get(f"{API}/player").json()["balance_usdc"]
    assert round(bal_after, 2) == round(bal_before + reward, 2)

    # Cannot complete twice
    r = session.post(f"{API}/quests/{qid}/complete")
    assert r.status_code == 400


def test_quest_complete_missing(session):
    r = session.post(f"{API}/quests/does-not-exist/complete")
    assert r.status_code == 404


# -------- Negotiate --------
def test_negotiate_accept_and_decline(session):
    q = session.post(f"{API}/quests/generate", json={"difficulty": "Normal"}).json()
    qid = q["id"]
    original_reward = q["reward"]

    # within 1.25x -> accept
    offer_ok = round(original_reward * 1.20, 2)
    r = session.post(f"{API}/quests/negotiate", json={"quest_id": qid, "offer": offer_ok, "player_message": "I'd risk much more!"})
    assert r.status_code == 200
    data = r.json()
    assert data["accepted"] is True
    assert data["new_reward"] == offer_ok
    assert isinstance(data["reply"], str) and len(data["reply"]) > 0

    # beyond 1.25x -> decline
    q2 = session.post(f"{API}/quests/generate", json={}).json()
    qid2 = q2["id"]
    offer_high = round(q2["reward"] * 2.0, 2)
    r = session.post(f"{API}/quests/negotiate", json={"quest_id": qid2, "offer": offer_high})
    assert r.status_code == 200
    data = r.json()
    assert data["accepted"] is False
    assert data["new_reward"] == q2["reward"]


# -------- Economy stats --------
def test_economy_stats(session):
    r = session.get(f"{API}/economy/stats")
    assert r.status_code == 200
    data = r.json()
    assert len(data["agents"]) == 6
    assert "a2a_volume" in data and "a2a_count" in data
    assert isinstance(data["a2a_count"], int)
