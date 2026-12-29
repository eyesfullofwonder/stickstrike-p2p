# Stick Strike

Open-source, serverless WebRTC P2P multiplayer action game with a Windows desktop client built on **Tauri 2** and a web client built with **Vite**. The host runs the 60 Hz game simulation locally in a Web Worker, and friends join directly using a 6-character room code.

**Play in browser:** https://eyesfullofwonder.github.io/stickstrike-p2p/

## Features

- **Serverless P2P multiplayer:** Connect directly over WebRTC using a 6-character room code.
- **Desktop client (Windows):** Built with Tauri 2 (NSIS installer) with optional Discord Rich Presence.
- **Web / itch.io build:** Lightweight HTML5 bundle generated with Vite.
- **Automated builds:** Windows installer builds run via GitHub Actions (`.github/workflows/windows-build.yml`).

## Playing with Room Codes

1. Choose your nickname, character, hat, and aura.
2. Click **CREATE & PLAY** to host a room and generate a 6-character room code (e.g. `K7M2P9`).
3. Share the code (or click **COPY CODE** / **COPY LINK**).
4. Your friend enters the code in the **6-Character Room Code** field and clicks **JOIN MATCH** to connect directly via WebRTC P2P.

## Development

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### Useful Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server |
| `npm run build` | Build web assets into `dist/` |
| `npm run tauri:dev` | Run the Tauri desktop app in dev mode |
| `npm run tauri:build` | Build the Windows NSIS installer (`src-tauri/target/release/bundle/nsis/`) |

## Security

All official Windows binaries are built from this repository using GitHub Actions. No secrets, API keys, or local `.env` files are stored in the repository; Cloudflare Worker credentials (`TURN_KEY_ID`, `TURN_API_TOKEN`) are injected only in the Worker runtime environment.

> Note: Windows installers are currently unsigned (SmartScreen may show a warning on first launch). You can inspect the source or build locally with `npm run tauri:build`. Auto-updates are cryptographically signed using the Tauri updater key.

See [SECURITY.md](SECURITY.md) for reporting vulnerabilities.

## License

Licensed under the [MIT License](LICENSE).
