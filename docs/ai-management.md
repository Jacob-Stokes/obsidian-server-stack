# Managing the stack from AI tools

The optional manager lets an MCP client add vaults and manage sync. If you ask it to pair a LiveSync device, the Setup URI and its passphrase appear together in the conversation. Anyone with both can join the vault. For a Git vault, the manager returns the **public** deploy key for you to add to the repository with write access.

The manager needs the Docker socket, which gives its container root-equivalent access to the host. It's off by default. Keep the MCP endpoint private or protect it with OAuth before enabling the manager.

```bash
obsidian-stack manager enable
```

| Tool | What you can do |
|---|---|
| `obsidian_stack_status` | Check the core containers, the LiveSync release, and each vault’s sync source, state, note count and app status |
| `obsidian_stack_vaults` | Add a vault (self-hosted LiveSync, Official Sync, git or none), rename one, or remove one (its notes are kept) |
| `obsidian_stack_sync` | Restart a vault's sync, read its recent logs, or fetch a LiveSync vault again after a device rebuilt it |
| `obsidian_stack_app` | Turn the Obsidian app on or off for a vault; for an Official Sync vault, optionally sync its plugins and settings with the other devices |
| `obsidian_stack_setup_uri` | Generate a Setup URI and passphrase to pair a device |
| `obsidian_stack_livesync` | Show or change the [LiveSync release](livesync.md#versions) the server runs: tested, newest stable or a specific version |

To add an Official Sync vault, sign in to the account on the server first. The manager can reuse that login. To join an existing LiveSync server, run `obsidian-stack add` at the terminal with its Setup URI and passphrase. Letting AI tools install and change plugins on every device (`APP_EXTENSIONS=manage`) is also set at the terminal, with `obsidian-stack app enable`; through the manager, plugins stay read-only.

The manager runs in a separate container. Each request maps to an `obsidian-stack` command with validated arguments. The tools above are the full list. Removing a vault leaves its notes on disk. [Manager design and permissions](decisions/001-mcp-stack-management.md)

To turn the tools off, run `obsidian-stack manager disable`.
