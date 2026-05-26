# FreeWave

Giving free internet to everyone through a distributed volunteer network.

## Mission
FreeWave is an open-source distributed web proxy that lets anyone contribute bandwidth so people worldwide can access the internet freely.

## For End Users
1. Visit the hub URL.
2. See all active nodes on the dashboard.
3. Click "Browse Now" or select a specific node.
4. Browse Google, YouTube, or any website freely.
5. All traffic stays within the UI and routes through the selected volunteer node.

## For Contributors
Join the network and help others access information.

### Requirements
- Node.js
- Git
- Android (Termux), Linux, or Windows

### Quick Start
1. Clone the repo:
   ```bash
   git clone https://github.com/freewave/freewave
   cd freewave
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure:
   ```bash
   cp .env.example .env
   # Edit .env and set HUB_URL to the central hub address
   ```
4. Start your node:
   ```bash
   npm run node
   ```
Your node will automatically start a Cloudflare tunnel and register itself with the hub.

## For Hub Operators
1. Deploy the `hub/` folder to a VPS or server.
2. Set your domain/IP in `.env` as `HUB_URL`.
3. Run `npm start`.
4. Share your `HUB_URL` with the world.

## How it Works
FreeWave uses a central Hub to track active volunteer Nodes. Nodes use Cloudflare Tunnels to provide a public endpoint without complex network configuration. When a user browses through FreeWave, the Hub (or the selected Node) fetches the requested content and rewrites links to ensure the entire browsing session remains proxied.

## Rules
- No hardcoded domains.
- Configuration via `.env`.
- Works on Termux.
- Zero-config for contributors.
- Graceful error handling.
