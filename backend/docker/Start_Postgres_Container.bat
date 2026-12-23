@echo off
title PromptSafe - Start PostgreSQL Container
echo Starting PromptSafe PostgreSQL 16 Alpine container...
cd /d "c:\Users\User-PC\Desktop\new fyp\PromptSafeFyp"
docker compose up -d
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Make sure Docker Desktop is OPEN and running ("Engine running").
    pause
    exit /b 1
)
echo.
echo Waiting for PostgreSQL health check...
timeout /t 5 /nobreak >nul
docker ps --filter name=promptsafe-postgres
echo.
echo PostgreSQL DSN: postgresql://promptsafe:promptsafe_local_dev@127.0.0.1:5432/promptsafe_target
pause
