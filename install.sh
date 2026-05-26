#!/bin/bash
echo "================================"
echo "  FreeWave Node Installer"
echo "  Giving the world free internet"
echo "================================"

# Detection for Termux or generic Linux
if command -v pkg >/dev/null 2>&1; then
  pkg install nodejs git -y
elif command -v apt >/dev/null 2>&1; then
  sudo apt update
  sudo apt install nodejs npm git -y
else
  echo "Could not find pkg or apt. Please install nodejs and git manually."
fi

# Clone if not already in a freewave directory
if [ ! -f "package.json" ]; then
  git clone https://github.com/freewave/freewave
  cd freewave
fi

npm install
if [ ! -f ".env" ]; then
  cp .env.example .env
  echo "Please edit .env and set your HUB_URL before starting."
fi

echo "Setup done! Start your node with: npm run node"
