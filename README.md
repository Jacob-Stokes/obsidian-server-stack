<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logo-dark.gif">
    <img src="docs/assets/logo-light.gif" alt="Obsidian Server Stack logo" width="90">
  </picture>
</p>

<h1 align="center">Obsidian Server Stack</h1>

<p align="center">An Obsidian vault on a server, synced across devices and reachable over MCP.</p>

<p align="center">
  <a href="https://github.com/Jacob-Stokes/obsidian-server-stack/actions/workflows/build.yml"><img src="https://github.com/Jacob-Stokes/obsidian-server-stack/actions/workflows/build.yml/badge.svg" alt="Build status"></a>
  <a href="https://jacob-stokes.github.io/obsidian-server-stack/"><img src="https://img.shields.io/badge/docs-online-7c4dff" alt="Documentation"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/Jacob-Stokes/obsidian-server-stack" alt="MIT license"></a>
</p>

Obsidian Server Stack keeps a synced copy of your vault on a server. An MCP client can search your notes or edit a file while your laptop is asleep. When your laptop syncs again, the edit shows up in Obsidian.

Each vault can use Obsidian Sync, Self-hosted LiveSync, or Git. You can keep several vaults on one server, even if they use different sync methods or accounts.

## Install

On an **Apple silicon Mac**, use Docker Desktop and the manual Compose setup. We tested reading and writing notes over MCP and syncing them both ways with Git. The Official Obsidian Sync client started, but we didn't sign in or sync a hosted vault. [Mac test details and Compose setup](https://jacob-stokes.github.io/obsidian-server-stack/compose/#running-on-macos)

On **Linux**, you can use the installer with Docker and Compose 2.20 or later.

```bash
git clone https://github.com/Jacob-Stokes/obsidian-server-stack.git
cd obsidian-server-stack
./install.sh
```

The installer asks how you sync your first vault. If you pick self-hosted LiveSync, it gives you a Setup URI to open on your other devices. Use `obsidian-stack` to add more vaults later. If you already manage your own Compose files, start with the [example compose.yml](docs/compose.example.yml) and the [Compose guide](https://jacob-stokes.github.io/obsidian-server-stack/compose/).

<p align="center">
  <img src="docs/assets/installer-preview.gif" alt="Obsidian installer starting services and selecting a sync method for a demo vault" width="720">
</p>

## Connect an MCP client

The default endpoint is `http://localhost:7002/mcp`. Its bearer token is in `.env`. To connect from another machine, put the endpoint behind Tailscale, Cloudflare Tunnel or your reverse proxy. The [connection guide](https://jacob-stokes.github.io/obsidian-server-stack/mcp/) covers remote access and OAuth.

You can ask a client to find a note by tag, follow its backlinks, or append a line to today's daily note. The tools also handle frontmatter and attachments. Bulk edits have a preview, and deleted notes go to the vault's `.trash` folder.

When a client reads a note, it gets a hash of the server's copy. If it sends that hash back as `expected_hash` with an edit, the server rejects the edit if the file has changed. Changes still waiting to sync from your phone are invisible to this check. The note API blocks access to `.obsidian` by default. You can allow specific subfolders with `CONFIG_PATHS`.

## Optional services

The core tools work directly on Markdown files. A test install with three vaults used about 230 MB of RAM at idle. [Memory use by service](https://jacob-stokes.github.io/obsidian-server-stack/installer/)

- Enable the [Obsidian app](https://jacob-stokes.github.io/obsidian-server-stack/obsidian-app/) for a vault if you want to run community plugins, query Bases or take a screenshot of a canvas.
- Enable the [manager](https://jacob-stokes.github.io/obsidian-server-stack/ai-management/) if you want an MCP client to add vaults, check their sync status or generate LiveSync Setup URIs.

For the layout on disk and day-to-day commands, see [How it works](https://jacob-stokes.github.io/obsidian-server-stack/how-it-works/) and the [obsidian-stack command reference](https://jacob-stokes.github.io/obsidian-server-stack/managing/).

## License

MIT. The CouchDB setup in `sync/couchdb` is adapted from [obsidian-livesync](https://github.com/vrtmrz/obsidian-livesync), also MIT. Obsidian's sync client, [obsidian-headless](https://www.npmjs.com/package/obsidian-headless), is installed from npm when the image is built and isn't included in this repo. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
