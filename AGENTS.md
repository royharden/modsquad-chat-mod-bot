# ModSquad product repo

This git repository is the public source for `bolt-modsquad-chat-mod-bot`.

Private continuation, SoftwareFactory identity, and chat exports live in the parent folder `C:\Users\Roy Harden\OneDrive\PJ-OD\Bolt.New\modsquad-chat-mod-bot` (`START.md`). Do not copy transcripts, credentials, or `.chatexports` into this repo. Do not push or change `origin`.

Commands from a clean install: `npm ci`, `npm test`, `npm run typecheck`, `npm run build`. Offline replay is the local journey. Do not start a dev server without an agent-ports claim. The conversion lane is `bmodsquad/s0` on `127.0.0.1:26000`.

<!-- xexport-auto:begin -->
## Chat autosave

Export at session start, after each completed batch or child handoff, before final
reporting, and at the next available execution step when the last verified export
is older than 10 minutes (configurable). On a user status request, refresh if stale.

    xexport current --source grok --session-id "<exact own session id>" --format both --mode append --callsign "<your callsign>" --out "C:\Users\Roy Harden\OneDrive\PJ-OD\Bolt.New\modsquad-chat-mod-bot\.chatexports"

- Session id is `GROK_SESSION_ID` for this Grok seat. Do not use recency when an ID is absent.
- Verify the returned session ID on every result, including "Up to date". Never use `--mode replace` to repair identity.
- The export root is the parent coordination folder, not this repository.
<!-- xexport-auto:end -->
