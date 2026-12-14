# Managing with obsidian-stack

`obsidian-stack` manages one install: adding and removing vaults, checking sync, reading logs. Run with no arguments, it opens an interactive menu.

| Command | Does |
|---|---|
| `obsidian-stack` | Interactive menu |
| `obsidian-stack status` | Core containers, and each vault's sync state and note count |
| `obsidian-stack vaults` | List vaults |
| `obsidian-stack add` / `remove [id]` | Add a vault, or remove one (its files are kept) |
| `obsidian-stack app enable\|disable <id> [--ui desktop\|ignis\|both]` | The optional Obsidian app or Ignis for a vault (below) |
| `obsidian-stack resync <id>` | Self-hosted LiveSync: fetch the vault again, after a device rebuilt it |
| `obsidian-stack address` | How devices reach CouchDB (self-hosted LiveSync): this machine's Tailscale, a tunnel, a proxy, a domain… Checks what's already on the machine first |
| `obsidian-stack setup-uri <id> [--url]` | Setup URI for a self-hosted LiveSync vault's devices; `--url` changes the address they connect to |
| `obsidian-stack livesync version [tested\|latest\|X.Y.Z]` | The LiveSync release the server runs; with a value, changes it ([Versions](livesync.md#versions)) |
| `obsidian-stack logs <id\|api\|mcp\|couchdb> [-f]` | Logs for a vault's sync or a core container |
| `obsidian-stack restart <id\|api\|mcp\|couchdb\|all>` | Restart one part, or everything |
| `obsidian-stack update` | `git pull`, rebuild, and restart everything on the new version |
| `obsidian-stack endpoint [--show-token]` | MCP URL and bearer token |
| `obsidian-stack config` | Every setting in the install's env files, with its value ([Settings](#settings)) |
| `obsidian-stack config set KEY=VALUE… [--vault id]` | Change settings, and restart what uses them |
| `obsidian-stack link [name]` | Add the command to `/usr/local/bin` |
| `obsidian-stack manager enable\|disable` | Let AI tools manage this install ([below](ai-management.md)) |
| `obsidian-stack licenses [--full]` | Licences of the stack and of everything it uses; `--full` shows the full texts |
| `obsidian-stack uninstall [--yes]` | Remove the install's containers, images and command; notes are kept unless chosen |

Every question it asks can also be answered with an option, for scripts: `obsidian-stack add --yes --name Work --source livesync --device-url https://couchdb.example.com` (`obsidian-stack help` lists them). `--yes` takes the default for anything not given; secrets such as an encryption password come from environment variables, never options. `status`, `vaults`, `setup-uri` and `config` have `--json` output.

## Settings

Every setting in the stack's env files can be read and changed with `obsidian-stack config`, so none needs editing by hand: the install's `.env` (ports, time zone, daily notes folder, attachment size limit, OAuth), CouchDB's `sync/couchdb/.env`, and, per vault, the Obsidian app's and Ignis's settings. `obsidian-stack config` lists them with their values and what each does; secrets show only whether they're set.

```bash
obsidian-stack config set OBSIDIAN_TIMEZONE=Europe/London "OBSIDIAN_DAILY_FOLDER=Daily Notes"
obsidian-stack config set MCP_PORT=7102
obsidian-stack config set IGNIS_PORT=7350 --vault work
obsidian-stack config get MCP_PORT
```

`config set` checks each value first (a port must be free, a time zone must exist), writes it, restarts only what reads it, and waits for it to come back. If it doesn't, the previous values are put back. Several settings in one command are applied together.

Secrets are never taken as options, since options end up in shell history: `obsidian-stack config set MCP_BEARER_TOKEN` asks for the new value without showing it, and Enter makes a new random one. Scripts can pipe the value in, or pass it in `OBSIDIAN_STACK_SECRET`. `config get KEY --show-secret` prints one.

A few settings are listed but not changed here. The container prefix and install id are fixed at install. CouchDB's admin user and password are fixed too, since every device's LiveSync holds them. Others belong to a command that does more than write the value: `address` for how devices reach CouchDB, `livesync version`, and `manager enable|disable`. Each vault's sync settings (`state/<id>/sync.env`) stay with `add` and `resync`, as devices hold the same values.

The command always acts on the install it belongs to: the folder it lives in (following the link on the PATH), or one given with `--dir` or `$OBSIDIAN_STACK_DIR`. Every container the stack creates carries a Docker label with the install's `STACK_ID` from `.env`, and the command finds containers by that label rather than by name, so other Obsidian containers on the machine are never affected.
