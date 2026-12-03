@echo off
echo ========================================================
echo Starting NetPulse Backend (FastAPI + Machine Learning)
echo ========================================================
cd backend
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
pause

