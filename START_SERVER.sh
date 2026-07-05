#!/bin/bash
# Start local HTTP server for Spotify Clone

echo "Starting Spotify Clone..."
echo ""
echo "================================"
echo "Spotify Clone - Local Server"
echo "================================"
echo ""
echo "Server starting on http://localhost:8000"
echo "Press Ctrl+C to stop the server"
echo ""

# Try python3 first (macOS/Linux), fall back to python
if command -v python3 &> /dev/null; then
    python3 -m http.server 8000
else
    python -m http.server 8000
fi
