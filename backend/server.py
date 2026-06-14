from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import json
import logging
import asyncio
import random
import secrets
import itertools
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
import httpx

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

# -------- Venice AI client --------
VENICE_BASE_URL = os.environ.get('VENICE_BASE_URL', 'https://api.venice.ai/api/v1')
VENICE_MODEL = os.environ.get('VENICE_MODEL', 'venice-uncensored')
_venice_keys = [v for k, v in os.environ.items() if k.startswith('VENICE_API_KEY_') and v]
_venice_cycle = itertools.cycle(_venice_keys) if _venice_keys else None

async def venice_chat(system: str, user: str, temperature: float = 0.85, max_tokens: int = 400) -> Optional[str]:
    if not _venice_cycle:
        return None
    key = next(_venice_cycle)
    payload = {
        "model": VENICE_MODEL,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
        "temperature": temperature,
        "max_tokens": max_tokens,
        "venice_parameters": {"include_venice_system_prompt": False},
    }
    headers = {"Authorization": f"Bearer {key}", "Content-Type": "application/json"}
    try:
        async with httpx.AsyncClient(timeout=20.0) as c:
            r = await c.post(f"{VENICE_BASE_URL}/chat/completions", headers=headers, json=payload)
            r.raise_for_status()
            data = r.json()
            return data["choices"][0]["message"]["content"]
    except Exception as e:
        logging.warning(f"Venice AI call failed: {e}")
        return None

# -------- Seed data --------
AGENTS_SEED = [
    {"id": "farmer", "name": "Farmer Eldra", "icon": "Wheat", "location": "farm", "balance_usdc": 12.0, "status": "active", "last_action": "Tending wheat fields", "color": "#5EAA48"},
    {"id": "merchant", "name": "Merchant Bob", "icon": "Store", "location": "market", "balance_usdc": 31.0, "status": "active", "last_action": "Restocking shelves", "color": "#C44F3F"},
    {"id": "blacksmith", "name": "Blacksmith Hild", "icon": "Hammer", "location": "blacksmith", "balance_usdc": 18.0, "status": "idle", "last_action": "Waiting for iron ore", "color": "#8B5A2B"},
    {"id": "quest_giver", "name": "Sage Mirenna", "icon": "Scroll", "location": "quest_hall", "balance_usdc": 45.0, "status": "active", "last_action": "Posting new quest", "color": "#7B68EE"},
    {"id": "innkeeper", "name": "Innkeeper Fim", "icon": "Beer", "location": "inn", "balance_usdc": 22.0, "status": "active", "last_action": "Serving travelers", "color": "#D4A574"},
    {"id": "boss", "name": "Shadow Beast", "icon": "Skull", "location": "dungeon", "balance_usdc": 8.0, "status": "active", "last_action": "Lurking", "color": "#4A0E4E"},
]

SHOPS_SEED = {
    "market": [
        {"sku": "bread", "name": "Fresh Bread", "icon": "Cookie", "price": 3.0, "stock": 12, "agent": "merchant"},
        {"sku": "sword", "name": "Iron Sword", "icon": "Sword", "price": 8.0, "stock": 3, "agent": "merchant"},
        {"sku": "potion", "name": "Health Potion", "icon": "FlaskRound", "price": 5.0, "stock": 8, "agent": "merchant"},
        {"sku": "shield", "name": "Wooden Shield", "icon": "Shield", "price": 6.0, "stock": 5, "agent": "merchant"},
    ],
    "farm": [
        {"sku": "wheat", "name": "Wheat Bundle", "icon": "Wheat", "price": 2.0, "stock": 30, "agent": "farmer"},
        {"sku": "apple", "name": "Red Apple", "icon": "Apple", "price": 1.0, "stock": 20, "agent": "farmer"},
        {"sku": "egg", "name": "Farm Eggs", "icon": "Egg", "price": 2.0, "stock": 15, "agent": "farmer"},
    ],
    "blacksmith": [
        {"sku": "axe", "name": "Battle Axe", "icon": "Axe", "price": 10.0, "stock": 2, "agent": "blacksmith"},
        {"sku": "armor", "name": "Iron Armor", "icon": "Shield", "price": 14.0, "stock": 1, "agent": "blacksmith"},
        {"sku": "nail", "name": "Iron Nails", "icon": "Wrench", "price": 1.0, "stock": 50, "agent": "blacksmith"},
    ],
    "inn": [
        {"sku": "ale", "name": "Frothy Ale", "icon": "Beer", "price": 2.0, "stock": 25, "agent": "innkeeper"},
        {"sku": "stew", "name": "Hearty Stew", "icon": "Soup", "price": 4.0, "stock": 10, "agent": "innkeeper"},
        {"sku": "room", "name": "Inn Room (1 night)", "icon": "Bed", "price": 6.0, "stock": 4, "agent": "innkeeper"},
    ],
}

def mock_tx_hash() -> str:
    return "0x" + secrets.token_hex(32)

def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()

# -------- API endpoints --------

@api_router.get("/")
async def root():
    return {"app": "Crypto Village Agent Economy", "status": "alive"}

@api_router.post("/seed")
async def seed():
    await db.agents.delete_many({})
    await db.shops.delete_many({})
    await db.transactions.delete_many({})
    await db.messages.delete_many({})
    await db.quests.delete_many({})
    await db.player.delete_many({})
    for a in AGENTS_SEED:
        await db.agents.insert_one({**a, "updated_at": now_iso()})
    for loc, items in SHOPS_SEED.items():
        for item in items:
            await db.shops.insert_one({"id": str(uuid.uuid4()), "location": loc, **item})
    await db.player.insert_one({
        "id": "player",
        "name": "Adventurer",
        "wallet_address": "0x" + secrets.token_hex(20),
        "balance_usdc": 25.0,
        "inventory": [],
        "completed_quests": 0,
        "earnings_usdc": 0.0,
        "created_at": now_iso(),
    })
    return {"ok": True}

@api_router.get("/agents")
async def get_agents():
    return [{k: v for k, v in a.items() if k != "_id"} async for a in db.agents.find({})]

@api_router.get("/shop/{location}")
async def get_shop(location: str):
    items = [{k: v for k, v in s.items() if k != "_id"} async for s in db.shops.find({"location": location})]
    return {"location": location, "items": items}

@api_router.get("/player")
async def get_player():
    p = await db.player.find_one({"id": "player"}, {"_id": 0})
    if not p:
        raise HTTPException(404, "Player not seeded")
    return p

@api_router.get("/transactions")
async def get_transactions(limit: int = 30):
    txs = [{k: v for k, v in t.items() if k != "_id"} async for t in db.transactions.find({}).sort("ts", -1).limit(limit)]
    return txs

@api_router.get("/messages")
async def get_messages(limit: int = 20):
    msgs = [{k: v for k, v in m.items() if k != "_id"} async for m in db.messages.find({}).sort("ts", -1).limit(limit)]
    msgs.reverse()
    return msgs

@api_router.get("/economy/stats")
async def economy_stats():
    agents = [{k: v for k, v in a.items() if k != "_id"} async for a in db.agents.find({})]
    total_a2a = 0.0
    a2a_count = 0
    async for t in db.transactions.find({"kind": "a2a"}):
        total_a2a += t.get("amount", 0)
        a2a_count += 1
    return {"agents": agents, "a2a_volume": total_a2a, "a2a_count": a2a_count}

class BuyRequest(BaseModel):
    location: str
    sku: str
    qty: int = 1

@api_router.post("/shop/buy")
async def buy_item(req: BuyRequest):
    item = await db.shops.find_one({"location": req.location, "sku": req.sku})
    if not item:
        raise HTTPException(404, "Item not found")
    if item.get("stock", 0) < req.qty:
        raise HTTPException(400, "Out of stock")
    player = await db.player.find_one({"id": "player"})
    total = item["price"] * req.qty
    if player["balance_usdc"] < total:
        raise HTTPException(400, "Insufficient USDC balance")
    # Decrement stock
    await db.shops.update_one({"location": req.location, "sku": req.sku}, {"$inc": {"stock": -req.qty}})
    # Update player
    inv = player.get("inventory", [])
    found = False
    for it in inv:
        if it["sku"] == req.sku:
            it["qty"] += req.qty
            found = True
            break
    if not found:
        inv.append({"sku": req.sku, "name": item["name"], "icon": item["icon"], "qty": req.qty})
    await db.player.update_one({"id": "player"}, {"$set": {"inventory": inv}, "$inc": {"balance_usdc": -total}})
    # Credit agent
    await db.agents.update_one({"id": item["agent"]}, {"$inc": {"balance_usdc": total}, "$set": {"last_action": f"Sold {item['name']}", "status": "busy", "updated_at": now_iso()}})
    # Record tx
    tx = {
        "id": str(uuid.uuid4()),
        "kind": "buy",
        "from_agent": "player",
        "to_agent": item["agent"],
        "amount": total,
        "item": item["name"],
        "tx_hash": mock_tx_hash(),
        "ts": now_iso(),
    }
    await db.transactions.insert_one(tx.copy())
    return {"ok": True, "tx": tx, "new_balance": player["balance_usdc"] - total}

FALLBACK_LINES = {
    "market": [
        "Welcome, traveler! Fresh bread today, swords forged true. What strikes your fancy?",
        "Ah, a customer! My wares are the finest in three villages. Coin in hand, eyes on goods!",
        "Step right up! Iron Sword for the brave, Health Potion for the wise — your pick!",
        "Lucky day, friend — the Farmer just delivered fresh grain. Bread's still warm!",
    ],
    "farm": [
        "Tch — careful of the wheat, lad. But aye, I've bundles to sell if your coin is honest.",
        "Sunshine and soil, that's all you need. Apples ripe, eggs warm, wheat golden!",
        "Just sold ten bundles to the Merchant — but I've more for a friendly face like yours.",
        "Aye, farming pays in USDC these days. Strange times. What'll you have?",
    ],
    "blacksmith": [
        "Hrmph — my forge hotter than dragon-breath. State your business, traveler.",
        "Iron Armor, Battle Axe, ready for the brave. Or are you just here to gawk?",
        "Hild forges only the finest. Try the axe — it sang last battle, it'll sing again.",
        "Need nails? Need a blade? My hammer doesn't sleep, and neither do my prices.",
    ],
    "inn": [
        "Ho there! Frothy ale by the hearth, hearty stew on the fire. Sit, friend, sit!",
        "Room for the night? Stew for the belly? Fim has all and asks little in return!",
        "Travelers from all corners drink here. The ale tells better stories than the bards!",
        "Pull up a stool! The fire is warm and the gossip warmer.",
    ],
    "quest_hall": [
        "A darkness stirs beyond the village. Will you bear the weight of a quest, traveler?",
        "The stars have spoken — and they speak of YOU. Approach, and let us write your saga.",
        "Many heroes have come; few return. Yet here you stand. Bold, or merely foolish?",
    ],
    "dungeon": [
        "*hissss* … flesh-thing… you should not be here…",
        "*low growl* … your blade is small, traveler … smaller still your courage …",
        "The shadows know your name, mortal. Turn back, or be devoured.",
    ],
}

@api_router.get("/dialogue/{location}")
async def get_dialogue(location: str):
    loc_map = {
        "market": ("Merchant Bob", "a jolly human merchant in a bustling village market"),
        "farm": ("Farmer Eldra", "a hard-working elven farmer tending golden wheat fields"),
        "blacksmith": ("Blacksmith Hild", "a stout dwarven blacksmith with a soot-stained beard"),
        "inn": ("Innkeeper Fim", "a cheerful halfling innkeeper serving warm meals"),
        "quest_hall": ("Sage Mirenna", "an ancient wizened seer who posts quests"),
        "dungeon": ("Shadow Beast", "a fearsome dungeon boss"),
    }
    if location not in loc_map:
        raise HTTPException(404, "Unknown location")
    name, persona = loc_map[location]
    text = await venice_chat(
        system="You write short, vivid RPG NPC greetings in 1-2 sentences. No markdown, no quotes, just the spoken line.",
        user=f"You are {name}, {persona}. Greet a traveler entering your shop and mention something they could buy or do here. Speak in-character. Max 35 words.",
        temperature=0.95,
        max_tokens=120,
    )
    if not text:
        text = random.choice(FALLBACK_LINES.get(location, [f"Welcome, traveler! I am {name}."]))
    text = text.strip().strip('"').strip("'")
    return {"location": location, "speaker": name, "text": text}

class QuestGenReq(BaseModel):
    difficulty: Optional[str] = "Normal"

@api_router.post("/quests/generate")
async def gen_quest(req: QuestGenReq):
    text = await venice_chat(
        system="You are a master fantasy quest writer. Respond ONLY with valid JSON, no markdown fences, no commentary. Keys: title (short epic name), lore (1 atmospheric paragraph, 40-60 words), objective (one-line goal), reward (integer USDC between 8 and 25). No other keys.",
        user=f"Generate one fresh fantasy quest of {req.difficulty} difficulty for an RPG village adventurer. Make it unique and atmospheric.",
        temperature=1.0,
        max_tokens=300,
    )
    parsed = None
    if text:
        s = text.strip()
        if s.startswith("```"):
            s = s.strip("`")
            if s.startswith("json"):
                s = s[4:]
        try:
            parsed = json.loads(s)
        except Exception:
            # Try to extract JSON object
            try:
                start = s.index("{")
                end = s.rindex("}") + 1
                parsed = json.loads(s[start:end])
            except Exception:
                parsed = None
    if not parsed:
        fallback_quests = [
            {"title": "The Cursed Wheat", "lore": "Farmer Eldra's fields whisper at night. Crows turn to stone, ravens to dust. Find the source of the blight beneath the eastern barrow and burn it from the world.", "objective": "Destroy the cursed altar beneath the barrow", "reward": 14},
            {"title": "Iron from the Deep", "lore": "Blacksmith Hild's forge cools without ore. The mineshaft has gone silent — too silent. Descend into the iron veins and return with three lumps of raw mythril.", "objective": "Retrieve 3 mythril ingots from the deep mine", "reward": 18},
            {"title": "The Innkeeper's Missing Ale", "lore": "Three barrels of Fim's finest ale vanished between cellar and tap. Bandits? Ghosts? Worse? Follow the trail of foam through the moonlit woods to recover them.", "objective": "Recover the stolen ale barrels from the woods", "reward": 10},
            {"title": "Echoes in the Stone", "lore": "A strange resonance pulses from the dungeon below the eastern hills. Sage Mirenna senses ancient magic, awakening hungry. Slay what stirs there before it stirs the village.", "objective": "Defeat the Shadow Beast in the Dungeon", "reward": 20},
            {"title": "Silver for the Sage", "lore": "Mirenna requires silver dust to scry a coming storm — but the moon-vein has been claimed by goblins. Drive them from the silver pools and return with a pouch of dust.", "objective": "Retrieve silver dust from the goblin-held pools", "reward": 12},
        ]
        parsed = random.choice(fallback_quests)
    quest = {
        "id": str(uuid.uuid4()),
        "title": parsed.get("title", "Untitled Quest"),
        "lore": parsed.get("lore", ""),
        "objective": parsed.get("objective", ""),
        "reward": float(parsed.get("reward", 12)),
        "status": "available",
        "created_at": now_iso(),
    }
    await db.quests.insert_one(quest.copy())
    return quest

@api_router.get("/quests")
async def list_quests():
    quests = [{k: v for k, v in q.items() if k != "_id"} async for q in db.quests.find({}).sort("created_at", -1).limit(20)]
    return quests

@api_router.post("/quests/{quest_id}/accept")
async def accept_quest(quest_id: str):
    q = await db.quests.find_one({"id": quest_id})
    if not q:
        raise HTTPException(404, "Quest not found")
    await db.quests.update_one({"id": quest_id}, {"$set": {"status": "active", "accepted_at": now_iso()}})
    return {"ok": True}

@api_router.post("/quests/{quest_id}/complete")
async def complete_quest(quest_id: str):
    q = await db.quests.find_one({"id": quest_id})
    if not q:
        raise HTTPException(404, "Quest not found")
    if q.get("status") == "completed":
        raise HTTPException(400, "Already completed")
    reward = q.get("reward", 10.0)
    await db.quests.update_one({"id": quest_id}, {"$set": {"status": "completed", "completed_at": now_iso()}})
    await db.player.update_one({"id": "player"}, {"$inc": {"balance_usdc": reward, "completed_quests": 1, "earnings_usdc": reward}})
    await db.agents.update_one({"id": "quest_giver"}, {"$inc": {"balance_usdc": -reward}, "$set": {"last_action": f"Paid {reward} USDC reward", "status": "busy", "updated_at": now_iso()}})
    tx = {
        "id": str(uuid.uuid4()),
        "kind": "quest_reward",
        "from_agent": "quest_giver",
        "to_agent": "player",
        "amount": reward,
        "item": q.get("title", "Quest reward"),
        "tx_hash": mock_tx_hash(),
        "ts": now_iso(),
    }
    await db.transactions.insert_one(tx.copy())
    return {"ok": True, "tx": tx, "reward": reward}

class NegotiateReq(BaseModel):
    quest_id: str
    offer: float
    player_message: Optional[str] = ""

@api_router.post("/quests/negotiate")
async def negotiate(req: NegotiateReq):
    q = await db.quests.find_one({"id": req.quest_id})
    if not q:
        raise HTTPException(404, "Quest not found")
    current = q.get("reward", 10.0)
    # Agent logic: accept up to +25% raise, decline if offer is too greedy
    accept_cap = current * 1.25
    accepted = req.offer <= accept_cap
    text = await venice_chat(
        system="You are Sage Mirenna, a wise but shrewd quest-giver. Reply in 1-2 sentences max, in-character, no markdown, no quotes.",
        user=f"The adventurer says: '{req.player_message or 'I want more reward.'}' and proposes {req.offer} USDC instead of {current} USDC. {'Accept the deal gracefully.' if accepted else 'Decline firmly but politely.'}",
        temperature=0.9,
        max_tokens=120,
    )
    if not text:
        text = "Very well, traveler — gold flows where courage leads." if accepted else "Nay, the coffers do not stretch that far."
    text = text.strip().strip('"').strip("'")
    if accepted:
        await db.quests.update_one({"id": req.quest_id}, {"$set": {"reward": req.offer}})
    return {"accepted": accepted, "reply": text, "new_reward": req.offer if accepted else current}

# -------- Background autonomous agent economy --------
AGENT_PAIRS = [
    ("merchant", "farmer", "wheat", 2.0, 5),
    ("blacksmith", "farmer", "apple", 1.0, 3),
    ("innkeeper", "farmer", "egg", 2.0, 4),
    ("merchant", "blacksmith", "nail", 1.0, 6),
    ("innkeeper", "merchant", "bread", 3.0, 2),
    ("quest_giver", "blacksmith", "shield", 6.0, 1),
]

A2A_INTENT_LINES = {
    "wheat": ["Need {qty} wheat, price?", "I'll take {qty} bundles at {ppu} USDC/unit.", "Deal — sending {amt} USDC."],
    "apple": ["Got {qty} apples ready?", "{qty} apples at {ppu} USDC each works.", "Confirmed — {amt} USDC sent."],
    "egg": ["Need {qty} fresh eggs.", "{qty} dozen at {ppu} USDC/dozen.", "Paid {amt} USDC."],
    "nail": ["Need {qty} iron nails for repairs.", "{qty} nails at {ppu} USDC each.", "Settled — {amt} USDC."],
    "bread": ["Sending {qty} loaves your way.", "{ppu} USDC per loaf, {qty} loaves.", "Received — {amt} USDC."],
    "shield": ["Need {qty} shield for the quest reward.", "{qty} shield at {ppu} USDC.", "Done — {amt} USDC paid."],
}

async def simulate_a2a_step():
    """Pick a random pair and simulate a trade."""
    buyer_id, seller_id, item_sku, ppu, qty = random.choice(AGENT_PAIRS)
    qty = random.randint(max(1, qty - 1), qty + 2)
    amount = round(ppu * qty, 2)
    buyer = await db.agents.find_one({"id": buyer_id})
    seller = await db.agents.find_one({"id": seller_id})
    if not buyer or not seller:
        return
    if buyer.get("balance_usdc", 0) < amount:
        # top up via deus-ex-machina trickle (keeps demo alive)
        await db.agents.update_one({"id": buyer_id}, {"$inc": {"balance_usdc": amount + 2}})
    # Apply balances
    await db.agents.update_one({"id": buyer_id}, {"$inc": {"balance_usdc": -amount}, "$set": {"last_action": f"Bought {qty} {item_sku}", "status": "busy", "updated_at": now_iso()}})
    await db.agents.update_one({"id": seller_id}, {"$inc": {"balance_usdc": amount}, "$set": {"last_action": f"Sold {qty} {item_sku}", "status": "active", "updated_at": now_iso()}})
    # Insert messages
    lines = A2A_INTENT_LINES.get(item_sku, ["Trade request.", "Deal accepted.", "Payment sent."])
    base_ts = datetime.now(timezone.utc).timestamp()
    msgs = [
        {"id": str(uuid.uuid4()), "from_agent": buyer_id, "to_agent": seller_id, "content": lines[0].format(qty=qty, ppu=ppu, amt=amount), "ts": datetime.fromtimestamp(base_ts, timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "from_agent": seller_id, "to_agent": buyer_id, "content": lines[1].format(qty=qty, ppu=ppu, amt=amount), "ts": datetime.fromtimestamp(base_ts + 0.4, timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "from_agent": buyer_id, "to_agent": seller_id, "content": lines[2].format(qty=qty, ppu=ppu, amt=amount), "ts": datetime.fromtimestamp(base_ts + 0.8, timezone.utc).isoformat()},
    ]
    for m in msgs:
        await db.messages.insert_one(m.copy())
    # Insert tx
    tx = {
        "id": str(uuid.uuid4()),
        "kind": "a2a",
        "from_agent": buyer_id,
        "to_agent": seller_id,
        "amount": amount,
        "item": f"{qty} {item_sku}",
        "tx_hash": mock_tx_hash(),
        "ts": now_iso(),
    }
    await db.transactions.insert_one(tx.copy())

async def economy_loop():
    # Wait briefly for app to settle
    await asyncio.sleep(2)
    # Ensure seeded
    if await db.agents.count_documents({}) == 0:
        await seed()
    while True:
        try:
            await simulate_a2a_step()
        except Exception as e:
            logging.warning(f"sim step failed: {e}")
        await asyncio.sleep(random.uniform(4.5, 8.5))

@app.on_event("startup")
async def on_startup():
    if await db.agents.count_documents({}) == 0:
        await seed()
    asyncio.create_task(economy_loop())

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
