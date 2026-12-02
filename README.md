\# 🌿 Poshan Drishti — Hidden Hunger Detector



A machine learning tool that assesses micronutrient deficiency risk based on weekly dietary intake, calibrated to Indian food patterns and ICMR-NIN 2020 standards.



\## What it does

\- Screens for 6 micronutrients: Iron, Vitamin B12, Vitamin A, Calcium, Zinc, Folate

\- Uses ML models (Random Forest / XGBoost) trained on NNMB + NFHS-5 calibrated data

\- Weights results across multiple weeks — one bad week won't over-diagnose you

\- Gives personalised, budget-aware dietary recommendations via Gemini AI

\- Built for Indian food patterns using IFCT 2017 food composition data



\## Project Structure

Poshan\_Drishti/

├── main.py              # FastAPI backend

├── models/              # Trained ML models (.joblib)

├── poshan-drishti/      # React frontend

├── Poshan\_Drishti.ipynb # ML training notebook

├── .env                 # Your Gemini API key (not pushed to GitHub)

└── .gitignore





\## Setup Instructions



\### 1. Clone the repo

```bash

git clone https://github.com/YOUR\_USERNAME/poshan-drishti.git

cd poshan-drishti

```



\### 2. Install Python dependencies

```bash

pip install fastapi uvicorn joblib numpy scikit-learn xgboost google-genai python-multipart python-dotenv pytest httpx

```



\### 3. Set your Gemini API key

Create a `.env` file in the root folder:

GEMINI\_API\_KEY=your\_key\_here

Get a free key at: https://aistudio.google.com/apikey

Never paste the key into `main.py` — `.env` is git-ignored, the code is not.



\## Security

\- Users register with a username and password (min 8 characters). Passwords are stored as salted PBKDF2-SHA256 hashes, never in plain text.

\- Registration returns a session token (valid 7 days). `/assess`, `/recommend`, `/history` and `/user/{username}` require `Authorization: Bearer <token>`, and users can only access their own data.

\- CORS only allows `http://localhost:3000` by default; set `ALLOWED_ORIGINS` in `.env` for other frontends.

\- Run the auth tests with `pytest` from the repo root.



\### 4. Start the backend

```bash

uvicorn main:app --reload

```



\### 5. Start the React frontend

```bash

cd poshan-drishti

npm install

npm start

```



\### 6. Open the app

Go to http://localhost:3000



\## Data Sources

\- IFCT 2017 — Indian Food Composition Tables, NIN/ICMR, Hyderabad

\- ICMR-NIN 2020 — Recommended Dietary Allowances for Indians

\- NNMB TR-26 — National Nutrition Monitoring Bureau Technical Report

\- NFHS-5 — National Family Health Survey 5



\## Disclaimer

This tool is for nutritional screening purposes only. It is not a substitute for medical advice, diagnosis or treatment.

