@echo off
title PromptSafe - Install Docker Desktop on F: Drive
echo ================================================================
echo   PromptSafe: Docker Desktop + WSL2 Setup on F:\ (Safe for C:\)
echo ================================================================
echo.

net session >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Please RIGHT-CLICK this file and select "Run as administrator".
    pause
    exit /b 1
)

set TEMP=F:\Temp
set TMP=F:\Temp
if not exist "F:\Temp" mkdir "F:\Temp"
if not exist "F:\Docker\app" mkdir "F:\Docker\app"
if not exist "F:\Docker\wsl" mkdir "F:\Docker\wsl"

echo [1/3] Enabling WSL2 and Virtual Machine Platform...
dism.exe /online /enable-feature /featurename:Microsoft-Windows-Subsystem-Linux /all /norestart
dism.exe /online /enable-feature /featurename:VirtualMachinePlatform /all /norestart

echo.
echo [2/3] Setting WSL2 as default version...
wsl --set-default-version 2 2>nul

echo.
echo [3/3] Installing Docker Desktop onto F:\Docker\app (WSL data on F:\Docker\wsl)...
if not exist "F:\PromptSafe_Setup\Docker Desktop Installer.exe" (
    echo [ERROR] Missing F:\PromptSafe_Setup\Docker Desktop Installer.exe
    pause
    exit /b 1
)

"F:\PromptSafe_Setup\Docker Desktop Installer.exe" install --quiet --accept-license --backend=wsl-2 --installation-dir="F:\Docker\app" --wsl-default-data-root="F:\Docker\wsl"

echo.
echo ================================================================
echo   DONE! Please RESTART your laptop now.
echo   After restart:
echo     1. Open Docker Desktop (wait until Engine Running).
echo     2. Double-click F:\PromptSafe_Setup\Start_Postgres_Container.bat
echo ================================================================
pause
