@echo off
echo ========================================================
echo Launching NetPulse Full-Stack Cloud Intelligence Platform
echo ========================================================

start "NetPulse Backend (FastAPI + ML)" cmd /k "cd backend && python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload"

timeout /t 3 /nobreak >nul

start "NetPulse Frontend (React + Vite)" cmd /k "cd frontend && npm run dev"

echo Services launched!
echo Backend:  http://127.0.0.1:8000/docs
echo Frontend: http://localhost:5173
pause

