# SmartSplit AI — Smart Trip Planner & Budget Intelligence

[![React 19](https://img.shields.io/badge/React-19.x-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Flask 3.1](https://img.shields.io/badge/Flask-3.1-000000?logo=flask&logoColor=white)](https://flask.palletsprojects.com/)
[![Python 3.10+](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![Vite 6](https://img.shields.io/badge/Vite-6.x-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![SQLite](https://img.shields.io/badge/SQLite-Local_Dev-003B57?logo=sqlite&logoColor=white)](https://www.sqlite.org/)
[![Pytest](https://img.shields.io/badge/Tests-24%2F24%20Passing-brightgreen?logo=pytest&logoColor=white)](https://docs.pytest.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> **SmartSplit AI** is a production-grade full-stack platform combining **Smart Group Travel Planning** with an **Audited Financial Expense Sharing Engine**. It enables travelers and groups to discover destinations based on budget constraints, generate day-wise proximity itineraries, simulate itemized trip expenses, save into group travel funds, and split real-world bills with multi-payer support and mathematical zero-rounding guarantees.

---

## 📑 Table of Contents
1. [Key Features](#-key-features)
2. [Full Codebase Structure](#-full-codebase-structure)
3. [Architecture & Data Flow](#-architecture--data-flow)
4. [Mathematical & Algorithmic Foundations](#-mathematical--algorithmic-foundations)
5. [Database Schema & Entity Relationship](#-database-schema--entity-relationship)
6. [API Endpoints Reference](#-api-endpoints-reference)
7. [Local Quickstart Guide](#-local-quickstart-guide)
8. [Production Deployment Guide](#-production-deployment-guide)
9. [Automated Testing Suite](#-automated-testing-suite)
10. [Demo Credentials](#-demo-credentials)

---

## 🌟 Key Features

### 1. 🧭 Smart Trip Planning & Recommendation Wizard
- **Preference-Driven Recommendation**: Analyzes starting city, duration, budget, vibes (*Mountains, Beaches, Adventure, Heritage, Religious, Nature, Shopping*), travel mode (*Train, Bus, Flight, Car, Bike*), and lodging tier (*Budget, Standard, Premium*).
- **Optional Destination Flexibility**: Users can enter a specific destination (e.g., *Manali, Goa, Kedarnath, Jaipur*) or leave it blank to receive algorithmically ranked destination recommendations.
- **Geodesic Distance & Realistic Benchmarks**: Calculates real-world transit distance using the Haversine formula against verified regional lodging and transit cost benchmarks. Never invents live prices or flight schedules.
- **Explainable Ranking**: Each destination recommendation provides an explicit score and human-readable explanation of why it fits the budget and travel style.

### 2. 💰 8-Tier Itemized Smart Budget Calculator
- Automatically calculates estimated expenses across 8 core categories:
  1. **Transportation**: Round-trip transit costs scaled to selected travel mode and party size.
  2. **Accommodation**: Benchmark room rates based on double-occupancy standards.
  3. **Food & Dining**: Tiered per-person daily culinary baselines.
  4. **Local Transit**: Intradestination cab/auto/scooter allowances.
  5. **Sightseeing & Entry Passes**: Verified attraction ticket rates.
  6. **Adventure & Activities**: Regional excursion estimates.
  7. **Shopping & Souvenirs**: Discretionary expenditure allowances.
  8. **Emergency Reserve**: Mandatory 10% safety buffer.
- Features real-time **Headroom / Over-Budget Warnings** and per-category manual budget overrides.

### 3. 📅 Proximity-Optimized Day-Wise Itineraries
- Automatically structures morning, afternoon, and evening travel schedules.
- Clusters verified attractions geographically to minimize in-city travel friction.
- Displays interactive open-source maps via **Leaflet (OpenStreetMap)** with color-coded destination pins, activity fee popups, and route polylines.

### 4. 🐖 Future Trip Savings Fund
- Calculates required total savings, daily, weekly, and monthly targets per member.
- Real-time visual progress bars tracking member deposits and fund health.

### 5. ⚖️ Deterministic Expense Engine & Multi-Payer Bill Splitting
- **Hamilton / Largest Remainder Splitting**: Distributes bill amounts in exact integer paise, eliminating rounding drift ($0.01$ errors).
- **Multi-Payer Bill Support**: An expense can be paid by one person or co-funded by multiple members in exact amounts.
- **Flexible Distribution**: Supports equal splits, exact custom amounts, and percentage splits.
- **Minimum Cash-Flow Debt Simplification**: Employs a greedy max-heap algorithm reducing $N$ debts to at most $N-1$ direct settlement transfers.
- **Interactive Settle-Up**: Group members can record partial or full settlements directly from the ledger.

### 6. 🤖 SmartSplit Travel AI Assistant
- Conversational travel assistant powered by the official **Google Gemini API** (`google-genai` SDK) with instant rule-based fallback when offline.
- Capable of answering complex budget questions, itinerary optimizations, and packing recommendations.

---

## 📂 Full Codebase Structure

```text
Trip plan/
├── .gitignore                    # Comprehensive Git ignore rules (protects .env, *.db, venv)
├── package.json                  # Root runner scripts (npm run dev, build, frontend, backend)
├── README.md                     # Complete project documentation
│
├── backend/                      # Python Flask REST API
│   ├── run.py                    # Application entry point (Flask app launcher)
│   ├── render.yaml               # Infrastructure-as-code for Render deployment
│   ├── requirements.txt          # Python dependencies
│   ├── package.json              # Developer script aliases (npm run dev -> python run.py)
│   ├── .env.example              # Template for backend environment variables
│   │
│   ├── app/                      # Application package
│   │   ├── __init__.py           # Flask app factory, CORS, JWT hooks, DB auto-migration
│   │   ├── config.py             # Configuration loader (SQLite dev / PostgreSQL prod)
│   │   ├── extensions.py         # SQLAlchemy, JWTManager, Limiter, Migrate singletons
│   │   ├── seed.py               # Database seeder with demo groups and travel data
│   │   │
│   │   ├── models/               # SQLAlchemy ORM Models
│   │   │   ├── __init__.py       # Model bundle exporter
│   │   │   ├── user.py           # User account and auth model
│   │   │   ├── group.py          # Bill splitting group model
│   │   │   ├── group_member.py   # Group membership and roles
│   │   │   ├── expense.py        # Expense records and categories
│   │   │   ├── expense_split.py  # Member-specific debt allocations
│   │   │   ├── expense_payer.py  # Multi-payer co-funding records
│   │   │   ├── settlement.py     # Payment and debt clearance transactions
│   │   │   ├── trip.py           # Trip, destinations, itineraries, budgets, savings
│   │   │   ├── audit_log.py      # Immutable security and action log
│   │   │   ├── notification.py   # User in-app notifications
│   │   │   └── password_reset_token.py # Password recovery tokens
│   │   │
│   │   ├── routes/               # Modular Flask Blueprints
│   │   │   ├── auth.py           # Registration, login, logout, refresh, reset
│   │   │   ├── users.py          # User profile update and password change
│   │   │   ├── groups.py         # Group CRUD, member invitation, balance summary
│   │   │   ├── expenses.py       # Expense CRUD, multi-payer logging, split details
│   │   │   ├── settlements.py    # Direct debt settlements and history
│   │   │   ├── analytics.py      # Monthly spending trends and category breakdown
│   │   │   ├── trips.py          # Travel recommendations, comparison, trip CRUD
│   │   │   ├── ai.py             # Conversational travel assistant endpoint
│   │   │   ├── receipts.py       # Receipt image upload and OCR extraction
│   │   │   └── notifications.py  # User alert and unread notification feeds
│   │   │
│   │   ├── services/             # Core Business Logic & Algorithms
│   │   │   ├── auth_service.py   # JWT issuance, password hashing, user registration
│   │   │   ├── balance_service.py# Debt matrix calculation and cash-flow simplification
│   │   │   ├── expense_service.py# Hamilton split engine and multi-payer validation
│   │   │   ├── travel_service.py # Haversine transit, budget simulator, destination catalog
│   │   │   ├── settlement_service.py # Settlement recording and ledger updates
│   │   │   ├── ai_service.py     # Google Gemini API integration and rule fallbacks
│   │   │   ├── receipt_service.py# Tesseract OCR extraction and text parsing
│   │   │   └── notification_service.py # In-app notification dispatcher
│   │   │
│   │   └── utils/                # Utilities & Helpers
│   │       ├── decorators.py     # JWT auth guard, group ownership permissions
│   │       ├── responses.py      # Standardized JSend-style API response formatters
│   │       └── validators.py     # Strict input sanitizers and schema validators
│   │
│   ├── tests/                    # Pytest Automated Test Suite
│   │   ├── conftest.py           # Test fixtures, in-memory DB setup, auth tokens
│   │   ├── test_api_integration.py # End-to-end API integration tests
│   │   ├── test_financial_logic.py # Hamilton rounding, multi-payer, debt tests
│   │   └── test_trip_planner.py  # Travel recommendations, budget headroom tests
│   │
│   ├── instance/                 # Local SQLite database (ignored by Git)
│   └── uploads/                  # Uploaded receipt images (ignored by Git)
│
└── frontend/                     # React 19 Client SPA
    ├── index.html                # HTML document entry
    ├── vite.config.js            # Vite build configuration and local API proxy
    ├── vercel.json               # SPA routing rewrite rules for Vercel
    ├── package.json              # Frontend dependencies and build scripts
    ├── .env.example              # Template for frontend environment variables
    │
    └── src/                      # Frontend Source Code
        ├── main.jsx              # React DOM mounting
        ├── App.jsx               # React Router routes and route guards
        ├── index.css             # Tailwind CSS v4 styling rules
        │
        ├── api/
        │   └── client.js         # Axios instance with CSRF handling and URL normalization
        │
        ├── context/
        │   └── AuthContext.jsx   # Global user authentication state provider
        │
        ├── components/           # Reusable UI Components
        │   ├── Layout.jsx        # Responsive collapsible SaaS sidebar & top navbar
        │   ├── FriendsIllustration.jsx # High-fidelity custom hero banner illustration
        │   ├── NewBillModal.jsx  # Multi-payer bill creation modal with dynamic splits
        │   ├── AboutModal.jsx    # Project overview modal
        │   ├── TravelAIAssistantModal.jsx # Conversational AI travel chatbot
        │   └── TripMap.jsx       # OpenStreetMap interactive Leaflet component
        │
        ├── pages/                # Application Views
        │   ├── DashboardPage.jsx # Core dashboard (metrics, groups, activity, charts)
        │   ├── GroupsPage.jsx    # Group listing, creation, and member management
        │   ├── GroupDetailPage.jsx # Ledger history, Settle-Up modal, expense delete
        │   ├── ExpensesPage.jsx  # Global expenses list with category filters & search
        │   ├── SettlementsPage.jsx # Transaction ledger and recorded debt settlements
        │   ├── TripsDashboardPage.jsx # Active trips, savings trackers, quick planning
        │   ├── PlanTripWizardPage.jsx # Multi-step travel planning wizard
        │   ├── TripDetailPage.jsx # Day-wise itinerary, budget breakdown, savings fund
        │   ├── CompareDestinationsPage.jsx # Side-by-side destination comparison
        │   ├── LoginPage.jsx     # User authentication login view
        │   ├── RegisterPage.jsx  # User account registration view
        │   ├── ForgotPasswordPage.jsx # Password recovery view
        │   ├── ResetPasswordPage.jsx # Token-based password reset view
        │   └── ProfilePage.jsx   # Profile management and user preferences
        │
        └── utils/
            ├── format.js         # Currency (₹ INR), date, and relative time formatters
            └── voiceParser.js    # Voice-to-expense natural language parser
```

---

## 🏛️ Architecture & Data Flow

```mermaid
flowchart TD
    User([User / Browser])
    
    subgraph Frontend ["React 19 Frontend (Vercel / Local)"]
        UI[Tailwind UI Components]
        Router[React Router 7]
        AxiosClient[Axios Client with CSRF]
    end

    subgraph Backend ["Flask 3.1 REST API (Render / Local)"]
        AuthGuard[JWT Auth & CSRF Guard]
        RouterBP[Flask Blueprints]
        TravelEngine[Travel Recommendation & Budget Engine]
        SplitEngine[Hamilton Split & Multi-Payer Engine]
        DebtSimp[Cash-Flow Debt Simplifier]
        AIAssistant[Gemini AI SDK]
    end

    subgraph Database ["Persistent Storage"]
        SQL[(PostgreSQL / SQLite)]
    end

    User -->|Interacts| UI
    UI --> Router
    Router --> AxiosClient
    AxiosClient -->|HTTPS REST API + HttpOnly Cookies| AuthGuard
    AuthGuard --> RouterBP
    RouterBP --> TravelEngine
    RouterBP --> SplitEngine
    RouterBP --> DebtSimp
    RouterBP --> AIAssistant
    TravelEngine --> SQL
    SplitEngine --> SQL
    DebtSimp --> SQL
```

---

## 📐 Mathematical & Algorithmic Foundations

### 1. Zero-Loss Expense Allocation (Hamilton / Largest Remainder)
When an expense amount $A$ is divided among $n$ participants, standard division produces floating-point fractions that cause penny/paise leakage:
$$\sum \text{round}\left(\frac{A}{n}\right) \neq A$$

SmartSplit converts all monetary amounts to integer paise (e.g., ₹100.00 = 10,000 paise) and computes:
1. Exact integer baseline share: $b = \lfloor A / n \rfloor$.
2. Remainder paise: $R = A \pmod n$.
3. The remainder $R$ is distributed 1 paise at a time to participants ordered by their fractional parts:
$$\sum_{i=1}^{n} s_i = A \quad \text{(Guaranteed exact to 0 paise)}$$

### 2. Minimum Cash-Flow Debt Simplification
In a group of $N$ members with arbitrary cross-debts, the complete debt graph has up to $O(N^2)$ transactions. SmartSplit computes the net balance of every member:
$$\text{Net}_i = \text{Total Paid}_i - \text{Total Share}_i$$

Using a greedy two-heap algorithm (Max-Heap for creditors where $\text{Net} > 0$, Min-Heap for debtors where $\text{Net} < 0$), the maximum debtor is matched against the maximum creditor:
$$\text{Transfer} = \min(|\text{Debtor}|, |\text{Creditor}|)$$
This reduces the total transaction count to at most $N-1$ direct settlements.

### 3. Haversine Geodesic Transit Distance
For travel planning without commercial API keys, the great-circle distance between starting coordinates $(\phi_1, \lambda_1)$ and destination coordinates $(\phi_2, \lambda_2)$ is calculated as:
$$d = 2R \arcsin \left( \sqrt{\sin^2\left(\frac{\Delta \phi}{2}\right) + \cos \phi_1 \cos \phi_2 \sin^2\left(\frac{\Delta \lambda}{2}\right)} \right)$$
where $R = 6,371\text{ km}$. Road routing factors are applied dynamically per transport mode.

---

## 🗄️ Database Schema & Entity Relationship

```mermaid
erDiagram
    USERS ||--o{ GROUP_MEMBERS : joins
    GROUPS ||--o{ GROUP_MEMBERS : contains
    GROUPS ||--o{ EXPENSES : incurs
    USERS ||--o{ EXPENSES : pays
    EXPENSES ||--o{ EXPENSE_SPLITS : divides
    EXPENSES ||--o{ EXPENSE_PAYERS : co_funded_by
    USERS ||--o{ EXPENSE_SPLITS : owes
    GROUPS ||--o{ SETTLEMENTS : records
    GROUPS ||--o| TRIPS : links
    TRIPS ||--o{ TRIP_DESTINATIONS : explores
    TRIPS ||--o{ TRIP_ITINERARIES : schedules
    TRIPS ||--o{ TRIP_BUDGETS : allocates
    TRIPS ||--o{ TRIP_SAVINGS : saves
    TRIP_SAVINGS ||--o{ TRIP_SAVINGS_CONTRIBUTIONS : deposits

    USERS {
        int id PK
        string name
        string email UK
        string password_hash
        string currency
        datetime created_at
    }

    GROUPS {
        int id PK
        string name
        string group_type
        int created_by FK
        datetime created_at
    }

    EXPENSES {
        int id PK
        int group_id FK
        int paid_by FK
        string title
        numeric amount
        string category
        date expense_date
        string split_type
        string settlement_status
    }

    EXPENSE_PAYERS {
        int id PK
        int expense_id FK
        int user_id FK
        numeric amount
    }

    EXPENSE_SPLITS {
        int id PK
        int expense_id FK
        int user_id FK
        numeric amount
        boolean is_settled
    }

    SETTLEMENTS {
        int id PK
        int group_id FK
        int from_user_id FK
        int to_user_id FK
        numeric amount
        date settlement_date
    }

    TRIPS {
        int id PK
        int user_id FK
        int group_id FK
        string title
        string starting_location
        date start_date
        date end_date
        int duration_days
        int travelers_count
        numeric total_budget
        string status
    }
```

---

## 📡 API Endpoints Reference

### Authentication (`/api/auth`)
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Register new user account |
| `POST` | `/api/auth/login` | Authenticate user & issue HttpOnly JWT cookies |
| `POST` | `/api/auth/logout` | Clear auth cookies |
| `GET` | `/api/auth/me` | Fetch active user profile |
| `POST` | `/api/auth/forgot-password` | Request password reset token |
| `POST` | `/api/auth/reset-password` | Set new password with valid token |

### Groups & Ledgers (`/api/groups`)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/groups` | List all groups the active user belongs to |
| `POST` | `/api/groups` | Create a new group |
| `GET` | `/api/groups/<id>` | Group details, member balances, and recent bills |
| `POST` | `/api/groups/<id>/members` | Add new member by email |
| `GET` | `/api/groups/<id>/balances` | Computed balance sheet and debt simplification transfers |

### Expenses & Bills (`/api/expenses`)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/expenses` | Paginated expense ledger with category/search filters |
| `POST` | `/api/expenses` | Create expense with custom splits & multi-payer support |
| `GET` | `/api/expenses/<id>` | Full expense details with participant breakdown |
| `PATCH` | `/api/expenses/<id>` | Update an expense (automatically recomputes balances) |
| `DELETE` | `/api/expenses/<id>` | Delete an expense and cascade remove split records |

### Settlements (`/api/settlements`)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/settlements` | List all settlement transactions |
| `POST` | `/api/settlements` | Record a peer-to-peer payment and update balances |

### Travel Planner & Intelligence (`/api/trips`)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/trips` | List all planned and active trips |
| `POST` | `/api/trips` | Create trip with linked group, budgets, and itineraries |
| `GET` | `/api/trips/<id>` | Detailed trip view with budget headroom and daily plans |
| `POST` | `/api/trips/recommendations` | AI recommendation engine matching budget and vibe |
| `POST` | `/api/trips/compare` | Compare multiple destinations side-by-side |
| `POST` | `/api/trips/<id>/expenses` | Record trip expense synced to group ledger |
| `POST` | `/api/trips/<id>/savings/contributions` | Deposit funds into future trip savings |
| `POST` | `/api/trips/ai-assistant` | Conversational travel Q&A assistant |

---

## 🚀 Local Quickstart Guide

### Prerequisites
- Python 3.10 or higher
- Node.js 18 or higher with npm

### 1. Clone the Repository
```bash
git clone https://github.com/priyanshukumar9472/trip-plan.git
cd trip-plan
```

### 2. Backend Setup
```bash
cd backend
python -m venv venv

# On Windows:
.\venv\Scripts\activate
# On macOS / Linux:
source venv/bin/activate

pip install -r requirements.txt
python run.py
```
*The Flask API will start on **`http://127.0.0.1:5000`** with local SQLite storage.*

### 3. Frontend Setup
Open a second terminal window:
```bash
cd frontend
npm install
npm run dev
```
*The Vite development server will start on **`http://127.0.0.1:5173`**.*

---

## 🌐 Production Deployment Guide

### Deploying the Backend on Render
1. Go to **[Render.com](https://render.com)** and create a new **PostgreSQL** database named `smartsplit-db`.
2. Copy the database's **Internal Database URL**.
3. Create a new **Web Service** connected to your GitHub repository:
   - **Root Directory**: `backend`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `gunicorn run:app --bind 0.0.0.0:$PORT --workers 2`
4. Set the Environment Variables:
   - `DATABASE_URL`: *(Your Render PostgreSQL connection string)*
   - `FLASK_ENV`: `production`
   - `SECRET_KEY`: *(Generate a random 32-character string)*
   - `JWT_SECRET_KEY`: *(Generate another random 32-character string)*
   - `JWT_COOKIE_SECURE`: `true`
   - `JWT_COOKIE_SAMESITE`: `None`
   - `FRONTEND_URL`: *(Your deployed Vercel frontend URL)*
   - `GEMINI_API_KEY`: *(Optional: Your Google Gemini API Key)*

### Deploying the Frontend on Vercel
1. Go to **[Vercel.com](https://vercel.com)** and import your GitHub repository.
2. Set **Root Directory** to `frontend`.
3. Set **Framework Preset** to `Vite`.
4. Add the Environment Variable:
   - `VITE_API_BASE_URL`: `https://your-backend-service.onrender.com/api`
5. Click **Deploy**.

---

## 🧪 Automated Testing Suite

The repository includes a comprehensive 24-test verification suite covering authentication, API integration, multi-payer split accuracy, debt simplification, and travel recommendation logic:

```bash
cd backend
python -m pytest tests/ -v
```

```text
============================= test session starts =============================
collected 24 items

tests/test_api_integration.py::test_auth_and_unauthorized_access_blocked PASSED
tests/test_api_integration.py::test_end_to_end_group_expense_settlement_analytics_ai PASSED
tests/test_api_integration.py::test_cross_group_authorization_enforced PASSED
tests/test_api_integration.py::test_forgot_password_without_smtp PASSED
tests/test_financial_logic.py::test_equal_split_two_members PASSED
tests/test_financial_logic.py::test_equal_split_three_members_with_rounding PASSED
tests/test_financial_logic.py::test_unequal_split_and_validation PASSED
tests/test_financial_logic.py::test_percentage_split_rounding_and_validation PASSED
tests/test_financial_logic.py::test_multiple_payers_and_debt_simplification PASSED
tests/test_financial_logic.py::test_zero_balances_and_multiple_settlements PASSED
tests/test_financial_logic.py::test_expense_modification_recalculates_balances PASSED
tests/test_financial_logic.py::test_duplicate_participant_rejected PASSED
tests/test_financial_logic.py::test_multiple_payers_single_expense PASSED
tests/test_financial_logic.py::test_expense_deletion_and_cascade_cleanup PASSED
tests/test_financial_logic.py::test_multiple_payers_validation PASSED
tests/test_trip_planner.py::test_haversine_distance PASSED
tests/test_trip_planner.py::test_estimate_transport_cost PASSED
tests/test_trip_planner.py::test_recommend_destinations_budget_fit PASSED
tests/test_trip_planner.py::test_savings_plan_calculation PASSED
tests/test_trip_planner.py::test_destination_comparison PASSED
tests/test_trip_planner.py::test_trip_creation_and_smartsplit_bridge PASSED
tests/test_trip_planner.py::test_travel_ai_assistant_endpoint PASSED
tests/test_trip_planner.py::test_specific_destination_and_blank_optional_destination PASSED
tests/test_trip_planner.py::test_budget_planning_calculations_and_remaining_headroom PASSED

======================= 24 passed, 12 warnings in 8.84s =======================
```

---

## 🔑 Demo Credentials

To test the application locally without creating new accounts, use any of these pre-seeded demo accounts:

| Name | Email | Password | Role |
|:---|:---|:---|:---|
| **Aarav Sharma** | `aarav.demo@smartsplit.local` | `DemoPass123!` | Organizer / Admin |
| **Diya Patel** | `diya.demo@smartsplit.local` | `DemoPass123!` | Group Member |
| **Rohan Gupta** | `rohan.demo@smartsplit.local` | `DemoPass123!` | Group Member |
| **Sneha Reddy** | `sneha.demo@smartsplit.local` | `DemoPass123!` | Group Member |

---

## 📜 License
This project is open-source and distributed under the **MIT License**.
Developed with pride for transparent group financial management and intelligent travel planning.
