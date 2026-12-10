# Connecting to the MCP

The MCP listens on `localhost:7002` only. Remote access is left to an existing tool, such as:

- [Tailscale Serve](https://tailscale.com/kb/1312/serve): private to the tailnet. `tailscale serve --bg 7002`
- [Tailscale Funnel](https://tailscale.com/kb/1223/funnel): public URL, needed for web-based clients. `tailscale funnel --bg 7002`
- [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/): public URL on a custom domain, no open ports
- A reverse proxy such as [Caddy](https://caddyserver.com) or [nginx](https://nginx.org), if the server has a public IP

Clients authenticate with `Authorization: Bearer <MCP_BEARER_TOKEN>`. For clients that require an OAuth login, set the `MCP_OAUTH_*` values in `.env`. A public endpoint is protected only by that token.

## Tools

All tool names start with `obsidian_`. Every tool except `list_vaults` takes a `vault_id`. With a single vault it can be omitted, and the server says so when a client connects; with several, an omitted id is refused with the list of vaults.

| Group | Tools |
|---|---|
| Vaults | `list_vaults` (id, name and sync source of each vault; optional search) |
| Read | `get_note` (whole note, a heading, or a line range), `list_notes`, `links`, `status` |
| Search | `grep` (regex over note text, like ripgrep: matching files, lines with line numbers, or counts), `find_notes` (by path, tag or frontmatter) |
| Write | `write_note`, `append_to_note`, `patch_note`, `replace_in_note` |
| Organise | `move_note` (updates links to the note, as Obsidian does), `delete_note` (moves to `.trash`), `bulk` |
| Metadata | `manage_frontmatter`, `manage_tags` |
| Other | `daily` (daily notes), `attachments` (non-markdown files) |

With the optional add-ons: [Obsidian app tools](obsidian-app.md) and [stack management tools](ai-management.md).

## Moving notes

`obsidian_move_note` and `obsidian_bulk` moves update links in other notes so they still point at the moved note (`update_links`, on by default). Each link keeps the form it was written in: a bare name stays a bare name, a path stays a path of the same length, a relative Markdown link stays relative, and headings, display text and embeds are kept. A shorter form is lengthened only when it would match more than one note. Links that already matched more than one note are left alone and counted; code and comments are never changed. Each linking note is written with a hash check, so an edit made in the meantime is never overwritten, and any that fail are listed. `dry_run` lists the notes whose links would change.

For a vault with the [Obsidian app](obsidian-app.md), a single move goes through the app instead, so Obsidian updates the links from its own index, including in canvases and Bases, in its own link format. That needs the vault's "Automatically update internal links" setting on in the app; when it's off, or the app isn't running, the MCP updates the links itself.
