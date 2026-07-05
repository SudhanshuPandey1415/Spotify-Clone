@echo off
REM Start local HTTP server for Spotify Clone
REM This script requires Python to be installed

echo Starting Spotify Clone...
echo.
echo ================================
echo Spotify Clone - Local Server
echo ================================
echo.
echo Server starting on http://localhost:8000
echo Press Ctrl+C to stop the server
echo.

python -m http.server 8000

pause
