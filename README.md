# Real Estate Management System

Full-stack internal agency operations & reporting application built on the existing PostgreSQL 18 database (`real_estate_db`, schema `realestate`).

## Architecture
- **Backend**: FastAPI + SQLAlchemy 2.0 + `psycopg` 3 + Pydantic v2 (`backend/`)
- **Frontend**: React 18 + Vite + TypeScript + TanStack Query v5 + Tailwind CSS + Recharts (`frontend/`)
- **Database**: Existing PostgreSQL 18 `real_estate_db` (`realestate` schema, 19 BCNF tables, ~94,000 rows, zero DDL modifications).

## Setup
1. Copy `.env.example` to `.env` in the project root and fill in your PostgreSQL credentials (`DB_NAME=real_estate_db`).
2. Install backend dependencies:
   ```powershell
   C:\Users\Acer\AppData\Local\Programs\Python\Python313\python.exe -m venv backend\.venv
   .\backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
   ```
3. Install frontend dependencies:
   ```powershell
   npm --prefix frontend install
   ```

## Running Locally
**Terminal 1 — Backend API (`http://127.0.0.1:8000`)**:
```powershell
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
Swagger docs are available at `http://127.0.0.1:8000/docs`.

**Terminal 2 — Frontend UI (`http://localhost:5173`)**:
```powershell
cd frontend
npm run dev
```

## Running Tests
All backend tests run inside a rolled-back transaction (`SAVEPOINT`) so existing database rows remain untouched:
```powershell
.\backend\.venv\Scripts\python.exe -m pytest backend\tests -v
```
