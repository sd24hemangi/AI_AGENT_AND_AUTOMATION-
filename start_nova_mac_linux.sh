#!/bin/bash
echo ""
echo "╔══════════════════════════════════════╗"
echo "║      NOVA AI — Starting Server       ║"
echo "╚══════════════════════════════════════╝"
echo ""

if ! command -v python3 &> /dev/null; then
    echo "[ERROR] python3 not found."
    echo "Install it: sudo apt install python3  (Linux)"
    echo "            brew install python3      (Mac)"
    exit 1
fi

echo "[OK] Python3 found!"
echo "[OK] Starting Nova Server on port 9999..."
echo ""
echo "Open index.html in Chrome or Edge."
echo "Then speak: 'Create file hello.txt'"
echo "Press Ctrl+C to stop."
echo ""

python3 nova_server.py
