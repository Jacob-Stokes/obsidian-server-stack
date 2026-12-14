# Ignis add-on

Obsidian as a web app for one vault, through [Ignis](https://github.com/Nystik-gh/ignis):
`obsidian-stack app enable <vault id> --ui ignis` (or `--ui both`, next to the desktop app).

- `vault.yml` is the per-vault template `obsidian-stack` renders into `vaults.compose.yml`.
- Ignis has no login, so a Caddy container in front asks for one. Its user and
  password are in `state/<id>/ignis.env`; `obsidian-stack` writes the Caddyfile
  from them into `state/<id>/ignis/login/`.
- Ignis's own data (settings, plugin state) is in `state/<id>/ignis/data/`, and
  the Obsidian app it downloads on first start in `state/<id>/ignis/obsidian-app/`.

See "Obsidian app" in the docs for when to choose Ignis, the desktop app, or both.
