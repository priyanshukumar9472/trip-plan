# SmartSplit AI — Smart Trip Planner & Budget Intelligence

> An intelligent group travel planning and expense management platform that helps travelers discover budget-friendly destinations, simulate itemized trip expenses, generate day-wise itineraries, track future trip savings funds, and split real-world expenses with mathematical zero-rounding guarantees.

---

## 🌟 Key Capabilities

### 1. 🧭 Smart Trip Planning & Recommendation Wizard
- **Intelligent Destination Recommender:** Analyzes starting location, group size, trip duration, preferred vibe (Mountains, Beaches, Adventure, Heritage, Pilgrimage, Nature, Shopping), travel mode (Train, Bus, Car, Bike, Flight), and lodging tier (Budget, Standard, Premium).
- **Verified Benchmark Modeling:** Calculates travel distance (Haversine geodesic formula) and per-km transit rates with realistic regional lodging benchmarks. Never invents live prices or flight schedules.
- **Explainable AI Ranking:** Ranks destinations by affordability, preference match, and distance feasibility, explaining *why* each place is recommended.

### 2. 💰 Itemized Smart Budget Calculator
- Automatically calculates 8 comprehensive cost categories:
  1. **Transportation** (roundtrip fuel/fares)
  2. **Accommodation** (room count based on 2 travelers/room)
  3. **Food & Dining** (per-person daily baselines)
  4. **Local Transit** (taxis/autos/scooters)
  5. **Sightseeing & Entry Passes**
  6. **Adventure & Activities**
  7. **Shopping & Souvenirs**
  8. **Emergency Reserve** (mandatory 10% safety buffer)
- Displays total group budget, per-person cost, remaining budget, and utilization percentage.
- Allows manual budget adjustments per category at any time.

### 3. 📅 Automatic Day-Wise Itinerary Generator
- Generates unhurried morning, afternoon, and evening travel schedules.
- Groups verified tourist attractions, viewpoints, and food hubs by geographical proximity to avoid excessive travel.
- Provides estimated activity entry fees and allows travelers to view and customize daily plans.

### 4. 🗺️ Interactive OpenStreetMap & Route Visualization
- 100% free, open-source Leaflet map integration without requiring paid Google Maps API keys.
- Plots starting city (Blue), destination hub (Emerald), and daily attractions (Amber) with clickable popups, fee information, and connecting route polylines.

### 5. 🐖 Future Trip Savings Fund
- Calculates required total savings, monthly contribution target, weekly target, and daily target.
- Member-by-member visual progress bars and contribution logging.

### 6. ⚖️ Seamless SmartSplit Ledger Integration
- When a trip is created, an associated SmartSplit Group is automatically initialized.
- Recording trip expenses seamlessly updates the core financial ledger (using the **Hamilton / Largest Remainder** method to guarantee zero lost cents) and deducts from the trip's category budget in real time.
- Debts between trip members are minimized using our **Minimum Cash-Flow Debt Simplification Algorithm** (greedy max-heap matching reducing $N$ debts to at most $N-1$ direct settlements).

### 7. 🤖 SmartSplit Travel AI Assistant
- Conversational travel assistant powered by the Google Gemini API (`google-genai` SDK) with instant rule-based fallback when offline.
- Answers queries such as:
  - *"Which destination is best within ₹10,000?"*
  - *"Can we plan a 3-day trip under ₹5,000 per person?"*
  - *"How much should each member save monthly?"*
  - *"How can we reduce our trip expenses?"*

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 6, Tailwind CSS v4, React Router 7, Leaflet (OpenStreetMap), Recharts, Lucide Icons, Axios |
| **Backend** | Python 3.14, Flask 3.1, Flask-SQLAlchemy 3.1, Flask-JWT-Extended, Flask-CORS, Flask-Limiter |
| **Database** | SQLite (development) / PostgreSQL (production) with SQLAlchemy ORM |
| **AI & OCR** | Google Gemini (`google-genai`), Tesseract OCR, Pillow |
| **Security** | HttpOnly JWT cookies, CSRF protection headers, Bcrypt password hashing, rate limiting |

---

## 🚀 Quickstart & Local Hosting

### Prerequisites
- Python 3.10+
- Node.js 18+ and npm

### 1. Backend Setup
```bash
cd backend
python -m venv venv
# Windows:
.\venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

pip install -r requirements.txt
python run.py
```
*Backend runs on `http://127.0.0.1:5000`.*

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
*Frontend runs on `http://localhost:5173` (with Vite proxy forwarding `/api/*` to the Flask backend).*

---

## 🔑 Seeded Demo Credentials

| Email | Password | Role |
|---|---|---|
| `aarav.demo@smartsplit.local` | `DemoPass123!` | Organizer / Admin |
| `diya.demo@smartsplit.local` | `DemoPass123!` | Traveler / Member |
| `rohan.demo@smartsplit.local` | `DemoPass123!` | Traveler / Member |
| `sneha.demo@smartsplit.local` | `DemoPass123!` | Traveler / Member |

---

## 🧪 Running Automated Tests

### Backend Test Suite (Pytest)
```bash
cd backend
python -m pytest tests/ -v
```
*Runs all 19 integration, financial logic, and trip planner tests.*

### Frontend Tests (Node test runner)
```bash
cd frontend
npm test
```
*Tests the voice transcript and natural language expense parser.*

---

## 📑 API Endpoints Reference

### Trips & Travel Planner
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/trips` | List all user trips |
| `POST` | `/api/trips` | Create new trip with budgets, itineraries, and linked group |
| `GET` | `/api/trips/<id>` | Comprehensive trip details |
| `PATCH` | `/api/trips/<id>` | Update trip title, description, or status |
| `DELETE` | `/api/trips/<id>` | Delete a trip |
| `POST` | `/api/trips/recommendations` | AI Destination recommendation engine |
| `POST` | `/api/trips/compare` | Side-by-side destination comparison matrix |
| `POST` | `/api/trips/<id>/expenses` | Record trip expense synced to SmartSplit ledger |
| `POST` | `/api/trips/<id>/savings/contributions` | Log member deposit to trip savings fund |
| `POST` | `/api/trips/<id>/members` | Invite new traveler to trip roster |
| `PATCH` | `/api/trips/<id>/budgets/<b_id>` | Manually adjust category budget allocation |
| `POST` | `/api/trips/ai-assistant` | Travel AI assistant question answering |

---

## 📄 License
MIT License. Developed for hackathons and group travel financial transparency.
