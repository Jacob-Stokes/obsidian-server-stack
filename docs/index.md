# Obsidian Server Stack

## Choose an install method

On Linux, the installer can set up sync and add vaults for you. On an Apple silicon Mac, use Docker Desktop and the [manual Compose setup](compose.md#running-on-macos). If you maintain a Compose file for each service on your server, you can use the same containers in your own file.

| | [Installer](installer.md) | [Docker Compose](compose.md) |
|---|---|---|
| Get started | Run `./install.sh` | Copy the example Compose file and create `.env` |
| Add a vault | Run `obsidian-stack add` or use the optional [manager](ai-management.md) | Edit the Compose file |
| Pair a self-hosted LiveSync device | The installer generates a Setup URI | Configure CouchDB and pairing yourself |
| Storage | Notes, settings and sync data live in the install folder | The example uses Docker volumes |

## Choose how each vault syncs

You can use a different method for each vault in the same install.

- **Self-hosted LiveSync.** The stack runs CouchDB on your server. Pair each device with a Setup URI. [Pairing and HTTPS for phones](livesync.md)
- **Existing LiveSync server.** Use its Setup URI to join the vault as another device.
- **Official Obsidian Sync.** Sign in with your existing [Obsidian Sync subscription](https://obsidian.md/sync).
- **Git.** Point the server and the obsidian-git plugin on your devices at the same repository.
- **None.** Manage the files in the vault folder yourself.

Once your vault is ready, [connect an MCP client](mcp.md). For the container layout and where your notes live, see [How it works](how-it-works.md).
