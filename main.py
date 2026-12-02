from fastapi import FastAPI, HTTPException, Depends, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional
import joblib
import numpy as np
import sqlite3
import json
import os
import hashlib
import hmac
import secrets
from datetime import datetime, timedelta

# Load variables from a local .env file if python-dotenv is installed.
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

app = FastAPI(title="Poshan Drishti API")

# Only the frontend's own origin may call the API from a browser.
# Comma-separated list, e.g. ALLOWED_ORIGINS=http://localhost:3000,https://myapp.com
ALLOWED_ORIGINS = [o.strip() for o in os.environ.get("ALLOWED_ORIGINS", "http://localhost:3000").split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Authorization"],
)

# ── Gemini API ─────────────────────────────────────────────────
# The key is read ONLY from the environment (or a git-ignored .env file).
# Never paste a key into this file: the repo is public.
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY")

gemini_client = None
if not GEMINI_API_KEY:
    print("⚠️  GEMINI_API_KEY not set — /recommend will be unavailable. Add it to .env")
else:
    try:
        from google import genai as google_genai
        gemini_client = google_genai.Client(api_key=GEMINI_API_KEY)
        print("✅ Gemini client loaded")
    except ImportError:
        print("⚠️  google-genai not installed. Run: pip install google-genai")
    except Exception as e:
        print(f"⚠️  Could not create Gemini client: {e}")

# ── Constants ──────────────────────────────────────────────────
NUTRIENTS = ["Iron", "Vitamin_B12", "Vitamin_A", "Calcium", "Zinc", "Folate"]

RDA_TABLE = {
    "male": {
        "teen":    {"iron":28.0,"vitamin_b12":1.5,"vitamin_a":390.0,"calcium":550.0,"zinc":8.5,"folate":180.0},
        "adult":   {"iron":20.0,"vitamin_b12":1.5,"vitamin_a":390.0,"calcium":400.0,"zinc":8.5,"folate":180.0},
        "elderly": {"iron":20.0,"vitamin_b12":1.5,"vitamin_a":390.0,"calcium":400.0,"zinc":8.5,"folate":180.0},
    },
    "female": {
        "teen":    {"iron":27.0,"vitamin_b12":1.5,"vitamin_a":390.0,"calcium":550.0,"zinc":8.5,"folate":180.0},
        "adult":   {"iron":22.0,"vitamin_b12":1.5,"vitamin_a":390.0,"calcium":400.0,"zinc":8.5,"folate":180.0},
        "elderly": {"iron":20.0,"vitamin_b12":1.5,"vitamin_a":390.0,"calcium":400.0,"zinc":8.5,"folate":180.0},
    },
}

TRAINING_F    = 1.4 / 7
GROUP_IRON    = {"cereals":2.7,"pulses":5.0,"green_veg":8.0,"other_veg":0.6,"fruits":0.4,"dairy":0.2,"eggs":2.1,"meat_fish":1.8,"nuts_seeds":5.0,"fortified":2.5}
GROUP_B12     = {"dairy":0.5,"eggs":1.3,"meat_fish":1.5,"fortified":0.8}
GROUP_VITA    = {"green_veg":150.0,"other_veg":50.0,"fruits":100.0,"dairy":56.0,"eggs":140.0,"meat_fish":44.0,"fortified":150.0}
GROUP_CALCIUM = {"cereals":30.0,"pulses":73.0,"green_veg":73.0,"dairy":120.0,"eggs":60.0,"nuts_seeds":90.0,"fortified":120.0}
GROUP_ZINC    = {"cereals":1.5,"pulses":2.8,"green_veg":0.6,"meat_fish":2.0,"nuts_seeds":2.5,"eggs":1.3}
GROUP_FOLATE  = {"cereals":20.0,"pulses":80.0,"green_veg":80.0,"fruits":20.0,"eggs":44.0,"fortified":30.0}

FOOD_TO_GROUP = {
    "rice_cooked":"cereals","wheat_roti":"cereals","bajra_roti":"cereals",
    "jowar_roti":"cereals","poha":"cereals","idli":"cereals",
    "toor_dal":"pulses","moong_dal":"pulses","chana_dal":"pulses","rajma":"pulses","black_chana":"pulses",
    "spinach":"green_veg","methi_leaves":"green_veg","drumstick_leaves":"green_veg",
    "carrot":"other_veg","tomato":"other_veg","potato":"other_veg","onion":"other_veg","bitter_gourd":"other_veg",
    "banana":"fruits","guava":"fruits","papaya":"fruits","orange":"fruits","mango":"fruits","amla":"fruits",
    "milk_cow":"dairy","curd":"dairy","paneer":"dairy","buttermilk":"dairy",
    "egg_whole":"eggs",
    "chicken":"meat_fish","fish_rohu":"meat_fish","mutton":"meat_fish",
    "groundnuts":"nuts_seeds","sesame_seeds":"nuts_seeds","almonds":"nuts_seeds","walnuts":"nuts_seeds",
    "fortified_milk":"fortified","fortified_rice":"fortified",
}

FREQUENCY_MAP = {"Daily":7,"4-5x week":4.5,"2-3x week":2.5,"Once a week":1,"Rarely":0.25}

# ── Load Models ────────────────────────────────────────────────
models, scalers = {}, {}
for nutrient in NUTRIENTS:
    model_path  = f"models/{nutrient}_model.joblib"
    scaler_path = f"models/{nutrient}_scaler.joblib"
    if not os.path.exists(model_path):
        raise FileNotFoundError(f"Model not found: {model_path}. Run your notebook to generate model files.")
    models[nutrient]  = joblib.load(model_path)
    scalers[nutrient] = joblib.load(scaler_path)
print("✅ All 6 models loaded successfully!")

# ── SQLite ─────────────────────────────────────────────────────
DB_PATH = os.environ.get("POSHAN_DB_PATH", "nutrisense.db")
TOKEN_TTL_DAYS = 7

def get_db():
    con = sqlite3.connect(DB_PATH)
    con.row_factory = sqlite3.Row
    return con

def init_db():
    con = get_db()
    con.execute("""CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE,
        name TEXT, age INTEGER, sex TEXT, weight REAL,
        diet_type TEXT, activity TEXT, monthly_budget REAL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )""")
    con.execute("""CREATE TABLE IF NOT EXISTS assessments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT,
        food_log TEXT,
        raw_probs TEXT,
        weighted_probs TEXT,
        nutrients TEXT,
        week_number INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )""")
    con.execute("""CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT PRIMARY KEY,
        username TEXT,
        expires_at TEXT
    )""")
    # Older databases were created without a password column — add it.
    cols = {r["name"] for r in con.execute("PRAGMA table_info(users)").fetchall()}
    if "password_hash" not in cols:
        con.execute("ALTER TABLE users ADD COLUMN password_hash TEXT")
    con.commit()
    con.close()

init_db()

# ── Auth helpers ───────────────────────────────────────────────
# Passwords: PBKDF2-SHA256 with a random salt (Python standard library only).
# Sessions: random bearer token; only its SHA-256 hash is stored in the DB.
PBKDF2_ITERATIONS = 200_000

def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), PBKDF2_ITERATIONS).hex()
    return f"{salt}${digest}"

def verify_password(password: str, stored: Optional[str]) -> bool:
    if not stored or "$" not in stored:
        return False
    salt, digest = stored.split("$", 1)
    candidate = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), PBKDF2_ITERATIONS).hex()
    return hmac.compare_digest(candidate, digest)

def _token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()

def create_session(username: str) -> str:
    token = secrets.token_urlsafe(32)
    expires = (datetime.utcnow() + timedelta(days=TOKEN_TTL_DAYS)).isoformat()
    con = get_db()
    con.execute("INSERT INTO sessions (token_hash, username, expires_at) VALUES (?,?,?)",
                (_token_hash(token), username, expires))
    con.commit()
    con.close()
    return token

def current_user(authorization: Optional[str] = Header(None)) -> str:
    """FastAPI dependency: returns the username for a valid 'Bearer <token>' header."""
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Not logged in")
    token = authorization.split(" ", 1)[1].strip()
    con = get_db()
    row = con.execute("SELECT username, expires_at FROM sessions WHERE token_hash=?",
                      (_token_hash(token),)).fetchone()
    con.close()
    if not row or datetime.fromisoformat(row["expires_at"]) < datetime.utcnow():
        raise HTTPException(status_code=401, detail="Session expired or invalid. Please log in again.")
    return row["username"]

def require_same_user(requested: str, logged_in: str):
    if requested != logged_in:
        raise HTTPException(status_code=403, detail="You can only access your own data")

# ── Helper functions ───────────────────────────────────────────
def get_rda(age, sex):
    sex = sex.lower()
    ag  = "teen" if age < 18 else "elderly" if age >= 60 else "adult"
    return RDA_TABLE.get(sex, RDA_TABLE["male"])[ag]

def compute_nutrients(fg):
    f = TRAINING_F
    return {
        "iron":        sum(fg.get(g, 0) * v * f for g, v in GROUP_IRON.items()),
        "vitamin_b12": sum(fg.get(g, 0) * v * f for g, v in GROUP_B12.items()),
        "vitamin_a":   sum(fg.get(g, 0) * v * f for g, v in GROUP_VITA.items()),
        "calcium":     sum(fg.get(g, 0) * v * f for g, v in GROUP_CALCIUM.items()),
        "zinc":        sum(fg.get(g, 0) * v * f for g, v in GROUP_ZINC.items()),
        "folate":      sum(fg.get(g, 0) * v * f for g, v in GROUP_FOLATE.items()),
    }

def build_feature_vector(age, sex, weight, food_log):
    fg = {"cereals":0.0,"pulses":0.0,"green_veg":0.0,"other_veg":0.0,
          "fruits":0.0,"dairy":0.0,"eggs":0.0,"meat_fish":0.0,"nuts_seeds":0.0,"fortified":0.0}
    for item in food_log:
        group = FOOD_TO_GROUP.get(item["food"])
        if group:
            fg[group] += FREQUENCY_MAP.get(item["frequency"], 1)
    fg        = {k: min(v, 7.0) for k, v in fg.items()}
    nutrients = compute_nutrients(fg)
    rda       = get_rda(age, sex)
    nar       = {n: min(nutrients[n] / max(rda[n], 0.001), 2.0) for n in nutrients}
    mar       = sum(nar.values()) / len(nar)
    dds       = len(set(item["food"] for item in food_log))
    sex_enc   = 1 if sex.lower() == "female" else 0
    fv = np.array([[
        mar, dds,
        fg["cereals"], fg["pulses"], fg["green_veg"], fg["other_veg"],
        fg["fruits"], fg["dairy"], fg["eggs"], fg["meat_fish"],
        fg["nuts_seeds"], fg["fortified"],
        age, sex_enc, weight
    ]])
    return fv, nutrients

def get_weighted_probs(username, current_probs):
    """
    Weighted average across up to 4 assessments.
    Weights: current=0.50, last week=0.25, 2 weeks ago=0.15, 3 weeks ago=0.10
    Prevents a single bad week from spiking the risk score.
    """
    con  = get_db()
    rows = con.execute(
        "SELECT raw_probs FROM assessments WHERE username=? ORDER BY created_at DESC LIMIT 3",
        (username,)
    ).fetchall()
    con.close()

    weights   = [0.50, 0.25, 0.15, 0.10]
    all_probs = [current_probs] + [json.loads(r["raw_probs"]) for r in rows]
    weighted  = {}

    for nutrient in NUTRIENTS:
        total_w  = 0
        total_wv = 0
        for i, probs in enumerate(all_probs):
            if i < len(weights):
                total_wv += weights[i] * probs.get(nutrient, 0)
                total_w  += weights[i]
        weighted[nutrient] = round(total_wv / total_w, 4) if total_w > 0 else 0

    return weighted

# ── Pydantic Models ────────────────────────────────────────────
class FoodItem(BaseModel):
    food: str
    frequency: str
    portion: str

class UserProfile(BaseModel):
    username: str = Field(min_length=3, max_length=40)
    password: str = Field(min_length=8, max_length=128)
    name: str
    age: int
    sex: str
    weight: float
    diet_type: str
    activity: str
    monthly_budget: float

class AssessmentRequest(BaseModel):
    username: str
    food_log: List[FoodItem]

# ── Endpoints ──────────────────────────────────────────────────
@app.get("/")
def root():
    return {"message": "Poshan Drishti API is running!", "models_loaded": len(models)}

class LoginRequest(BaseModel):
    username: str
    password: str

@app.post("/user/register")
def register_user(profile: UserProfile):
    """
    New username  -> creates the account.
    Existing user -> updates the profile ONLY if the password matches
                     (so nobody can overwrite someone else's profile).
    Returns a bearer token for the other endpoints.
    """
    con = get_db()
    try:
        existing = con.execute("SELECT password_hash FROM users WHERE username=?",
                               (profile.username,)).fetchone()
        fields = (profile.name, profile.age, profile.sex, profile.weight,
                  profile.diet_type, profile.activity, profile.monthly_budget)
        if existing is None:
            con.execute("""INSERT INTO users
                (username, name, age, sex, weight, diet_type, activity, monthly_budget, password_hash)
                VALUES (?,?,?,?,?,?,?,?,?)""",
                (profile.username, *fields, hash_password(profile.password)))
        else:
            if not verify_password(profile.password, existing["password_hash"]):
                raise HTTPException(status_code=409,
                                    detail="Username already taken, or wrong password")
            con.execute("""UPDATE users SET name=?, age=?, sex=?, weight=?, diet_type=?,
                activity=?, monthly_budget=? WHERE username=?""",
                (*fields, profile.username))
        con.commit()
    finally:
        con.close()
    token = create_session(profile.username)
    return {"status": "success", "message": f"Welcome, {profile.name}!", "token": token}

@app.post("/user/login")
def login(req: LoginRequest):
    con = get_db()
    row = con.execute("SELECT password_hash FROM users WHERE username=?", (req.username,)).fetchone()
    con.close()
    if not row or not verify_password(req.password, row["password_hash"]):
        raise HTTPException(status_code=401, detail="Wrong username or password")
    return {"token": create_session(req.username)}

@app.get("/user/{username}")
def get_user(username: str, me: str = Depends(current_user)):
    require_same_user(username, me)
    con = get_db()
    row = con.execute("SELECT * FROM users WHERE username=?", (username,)).fetchone()
    con.close()
    if not row:
        raise HTTPException(status_code=404, detail="User not found")
    user = dict(row)
    user.pop("password_hash", None)
    return user

@app.post("/assess")
def run_assessment(request: AssessmentRequest, me: str = Depends(current_user)):
    require_same_user(request.username, me)
    con  = get_db()
    user = con.execute("SELECT * FROM users WHERE username=?", (request.username,)).fetchone()
    con.close()
    if not user:
        raise HTTPException(status_code=404, detail="User not found. Please register first.")

    food_log = [item.dict() for item in request.food_log]
    age, sex, weight = user["age"], user["sex"], user["weight"]

    fv, nutrients = build_feature_vector(age, sex, weight, food_log)

    # Raw predictions from this week's data
    raw_probs = {}
    for nutrient in NUTRIENTS:
        scaled              = scalers[nutrient].transform(fv)
        prob                = float(models[nutrient].predict_proba(scaled)[0][1])
        raw_probs[nutrient] = round(prob, 4)

    # Apply historical weighting — core feature
    weighted_probs = get_weighted_probs(request.username, raw_probs)

    # Risk levels derived from WEIGHTED probs (not raw)
    risk_results = {}
    for nutrient in NUTRIENTS:
        prob  = weighted_probs[nutrient]
        level = "High" if prob >= 0.65 else "Moderate" if prob >= 0.35 else "Low"
        risk_results[nutrient] = {
            "level":    level,
            "prob":     round(prob, 4),
            "raw_prob": raw_probs[nutrient],
        }

    # Save to DB
    con = get_db()
    week_num = con.execute(
        "SELECT COUNT(*) as cnt FROM assessments WHERE username=?", (request.username,)
    ).fetchone()["cnt"] + 1
    con.execute("""INSERT INTO assessments
        (username, food_log, raw_probs, weighted_probs, nutrients, week_number)
        VALUES (?,?,?,?,?,?)""",
        (request.username, json.dumps(food_log), json.dumps(raw_probs),
         json.dumps(weighted_probs), json.dumps(nutrients), week_num))
    con.commit()
    con.close()

    return {
        "risk_results":          risk_results,
        "nutrients":             nutrients,
        "rda":                   get_rda(age, sex),
        "week_number":           week_num,
        "historical_weighting":  week_num > 1,
    }

@app.get("/history/{username}")
def get_history(username: str, me: str = Depends(current_user)):
    require_same_user(username, me)
    con  = get_db()
    rows = con.execute(
        "SELECT * FROM assessments WHERE username=? ORDER BY created_at DESC LIMIT 10",
        (username,)
    ).fetchall()
    con.close()
    history = []
    for row in rows:
        history.append({
            "week_number":    row["week_number"],
            "weighted_probs": json.loads(row["weighted_probs"]),
            "nutrients":      json.loads(row["nutrients"]),
            "created_at":     row["created_at"],
        })
    return {"history": history}

@app.post("/recommend")
def get_recommendations(request: AssessmentRequest, me: str = Depends(current_user)):
    require_same_user(request.username, me)
    if not gemini_client:
        raise HTTPException(status_code=503, detail="Gemini API not configured. Set GEMINI_API_KEY environment variable.")

    con      = get_db()
    user_row = con.execute("SELECT * FROM users WHERE username=?", (request.username,)).fetchone()
    con.close()
    if not user_row:
        raise HTTPException(status_code=404, detail="User not found")
    user = dict(user_row)

    con = get_db()
    row = con.execute(
        "SELECT * FROM assessments WHERE username=? ORDER BY created_at DESC LIMIT 1",
        (request.username,)
    ).fetchone()
    con.close()
    if not row:
        raise HTTPException(status_code=404, detail="No assessment found. Run /assess first.")

    weighted_probs = json.loads(row["weighted_probs"])
    nutrients      = json.loads(row["nutrients"])
    at_risk        = [n for n, p in weighted_probs.items() if p >= 0.65]
    moderate       = [n for n, p in weighted_probs.items() if 0.35 <= p < 0.65]
    rda            = get_rda(user["age"], user["sex"])

    prompt = f"""You are a clinical nutritionist specializing in Indian diets and hidden hunger.

Patient profile:
- Name: {user['name']}, Age: {user['age']}, Sex: {user['sex']}
- Diet: {user['diet_type']} | Activity: {user['activity']}
- Monthly food budget: Rs.{user['monthly_budget']}

Weekly assessment results (weighted across recent history):
- High Risk nutrients: {', '.join(at_risk) if at_risk else 'None'}
- Moderate Risk nutrients: {', '.join(moderate) if moderate else 'None'}

Estimated daily nutrient intakes vs RDA:
- Iron: {nutrients['iron']:.1f} mg (RDA: {rda['iron']} mg)
- Vitamin B12: {nutrients['vitamin_b12']:.2f} mcg (RDA: {rda['vitamin_b12']} mcg)
- Vitamin A: {nutrients['vitamin_a']:.0f} mcg (RDA: {rda['vitamin_a']} mcg)
- Calcium: {nutrients['calcium']:.0f} mg (RDA: {rda['calcium']} mg)
- Zinc: {nutrients['zinc']:.1f} mg (RDA: {rda['zinc']} mg)
- Folate: {nutrients['folate']:.0f} mcg (RDA: {rda['folate']} mcg)

Give practical, budget-aware dietary recommendations using affordable Indian foods.
For each HIGH RISK nutrient: give 3-4 specific food suggestions with frequency.
For MODERATE risk: give 1-2 suggestions each.
Keep it concise, simple and actionable. Use bullet points.
End with one general wellness tip.
Do not give medical advice or suggest supplements unless diet is insufficient.
"""
    try:
        response = gemini_client.models.generate_content(
            model="gemini-2.0-flash",
            contents=prompt
        )
        return {"recommendation": response.text}
    except Exception as e:
        print(f"Gemini error: {e}")  # full detail stays in the server log
        raise HTTPException(status_code=502, detail="AI recommendation service failed. Try again later.")
