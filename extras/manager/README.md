# Manager (optional add-on)

Lets AI tools connected to the MCP manage this install: add, rename and remove vaults, restart sync and read its logs, turn the Obsidian app on or off, make Setup URIs, and choose the LiveSync release. Off by default. The decision and its trade-offs: [docs/decisions/001-mcp-stack-management.md](../../docs/decisions/001-mcp-stack-management.md).

```bash
obsidian-stack manager enable     # asks first, explaining what it allows
obsidian-stack manager disable
```

## How it works

- **`manager.py`** runs in its own container, the service `manager` in the install's compose project (written into `vaults.compose.yml` from `service.yml` here while it's on), with the Docker socket and the install folder mounted at the same path as on the host, so the compose files' paths mean the same inside it. It listens on port 7320 on the stack's internal network only, with Bearer `OBSIDIAN_MANAGER_TOKEN`.
- **Each request becomes one `obsidian-stack ... --yes` run**, one at a time, with every argument checked first: vault ids, names, `http(s)` addresses, git repository URLs and LiveSync releases against fixed patterns.
- **`obsidian-mcp`** offers six tools (`obsidian_stack_status`, `obsidian_stack_vaults`, `obsidian_stack_sync`, `obsidian_stack_app`, `obsidian_stack_setup_uri`, `obsidian_stack_livesync`), listed only while the token is set.

## What it won't do

- Raw Docker commands, a shell, `uninstall` or `update`.
- Delete notes: removing a vault keeps `vaults/<id>/`.
- Take passwords: Official Sync vaults only by reusing an account already signed in on the server. Joining an existing LiveSync server stays at the terminal.
- Let AI tools manage plugins across devices: that (`APP_EXTENSIONS=manage`) is set at the terminal; through the manager, plugins stay read-only.

## Image

Built from the official [`docker:cli`](https://hub.docker.com/_/docker) image (Apache-2.0) with Alpine packages for `bash`, Python, `git` (looking up LiveSync releases) and the tools `obsidian-stack` uses.
