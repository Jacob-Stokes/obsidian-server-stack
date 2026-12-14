# Installer

Requires Linux with Docker and Compose 2.20 or later, `openssl` and `curl`, plus `ssh-keygen` for git sync. Run as root or with sudo. On an Apple silicon Mac, follow the [Docker Desktop and Compose instructions](compose.md#running-on-macos).

```bash
git clone https://github.com/Jacob-Stokes/obsidian-server-stack.git
cd obsidian-server-stack
./install.sh
```

The installer generates secrets, starts the core containers, adds a first vault, and offers to put an `obsidian-stack` command on the PATH for managing the install afterwards. Once finished, the MCP endpoint is at `http://localhost:7002/mcp`, with its bearer token in `.env`.

![Obsidian installer preview](https://raw.githubusercontent.com/Jacob-Stokes/obsidian-server-stack/main/docs/assets/installer-preview.gif)

Keep the LiveSync pairing screen private. The Setup URI and its passphrase
together contain the settings a device needs to join the vault. Do not record
that screen or paste its output into issues or chat. Generating a new URI
does not invalidate an earlier one.

It's light: a test install with three vaults (two on self-hosted LiveSync, one on Official Sync) idles at about 230 MB of RAM and next to no CPU. Measured per part:

| Part | RAM (idle) | Disk |
|---|---|---|
| API + MCP | ~50 MB | ~0.6 GB of images |
| CouchDB, shared by self-hosted LiveSync vaults | ~75 MB | ~0.5 GB, plus the databases |
| Each self-hosted or existing LiveSync vault | 25–60 MB | ~0.4 GB image, shared |
| Each Official Sync vault | ~25 MB | ~0.3 GB image, shared |
| [Obsidian app](obsidian-app.md), optional, per vault | 325–400 MB, more with many plugins or the browser tab open | ~5 GB image (1.3 GB download), shared, plus ~0.4 GB per vault |

## Container names

Every container, network and volume name starts with a prefix, `oss-` by default (`oss-obsidian-api`, `oss-obsidian-mcp`, `oss-obsidian-couchdb`), so the stack's names don't collide with anything else on the machine. A first install asks for it: Enter keeps `oss-`, another value replaces it, and `none` drops it for the bare names. Scripted installs take `--prefix`. The prefix is saved as `INSTANCE_PREFIX` in `.env` and can't be changed after install. Installs from before the default keep their bare names.

## Running a second instance

Multiple vaults and multiple sync accounts fit in one install. A second, separate install is for vaults that need their own MCP endpoint and token, for example one set for one person or agent and another set for another, since a token sees every vault in its install. It's also a way to try a new version alongside a working one.

Give the second install its own prefix when the installer asks (e.g. `oss2-`). If port 7002 is taken, the installer offers the next free port for the MCP; `--mcp-port` picks one, and `obsidian-stack config set MCP_PORT=…` changes it later.

```bash
./install.sh --prefix oss2- --mcp-port 7102
```

`--set KEY=VALUE` sets any other of the install's settings up front, e.g. `--set OBSIDIAN_TIMEZONE=Europe/London` ([Settings](managing.md#settings)).

Its containers and networks get the prefix, and its command is named after it, e.g. `obsidian-stack-oss2`. If both use self-hosted LiveSync, the second also needs a different `COUCHDB_PORT` in `sync/couchdb/.env`.

## Updating and uninstalling

To update, run `obsidian-stack update`. The `.env`, vaults and sync settings are preserved, and every vault's sync is restarted on the new version. Installs from before the [single compose project](how-it-works.md#one-compose-project) are moved over on their first update: the old per-vault containers are replaced, and LiveSync's and CouchDB's data is copied out of their Docker volumes into `state/`, with nothing synced again.

To remove one vault, run `obsidian-stack remove <id>`. Its notes stay in `vaults/<id>/` and its settings in `state/<id>/` until deleted by hand.

To uninstall, run `obsidian-stack uninstall`. It takes down the compose project and removes its built images and the `obsidian-stack` command, then asks separately whether to delete the CouchDB databases (`state/couchdb/`) and the notes, settings and `.env`. Both are kept unless chosen; devices keep their own copies either way. `obsidian-stack uninstall --yes` skips the prompts and keeps everything on disk.
