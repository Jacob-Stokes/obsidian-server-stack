# Third-party notices

## sync/couchdb/

`couchdb`, `couchdb-init`, and the `caddy`/`tailscale`/`cloudflare` profiles
are vendored from
[vrtmrz/obsidian-livesync](https://github.com/vrtmrz/obsidian-livesync)
(`docker/` folder), MIT licensed. File paths were adjusted to fit this
repo's layout, the per-vault database is created by `obsidian-stack` rather than
`couchdb-init`, and `couchdb-init`'s readiness check authenticates so it can
be re-run once authentication is on. The CouchDB configuration is otherwise
unchanged.

## sync/livesync/

Original compose file and entrypoint script. The client they run is the same
project's own official headless CLI
([`src/apps/cli`](https://github.com/vrtmrz/obsidian-livesync/tree/main/src/apps/cli),
MIT), built at install time from a pinned LiveSync release's source with
that release's own Dockerfile, rather than pulled from its published images
([`ghcr.io/vrtmrz/livesync-cli`](https://github.com/vrtmrz/obsidian-livesync/pkgs/container/livesync-cli)),
which are released less often than the plugin. Nothing from it is included
in this repository.

`obsidian-stack` makes Setup URIs for self-hosted LiveSync vaults with the
same project's generator,
[`utils/flyio/generate_setupuri.ts`](https://github.com/vrtmrz/obsidian-livesync/blob/main/utils/flyio/generate_setupuri.ts)
(MIT), fetched at a pinned commit and run in the official
[`denoland/deno`](https://hub.docker.com/r/denoland/deno) image (MIT) when a
URI is needed. Neither is included in this repository.

## sync/official-obsidian-sync/

Original Dockerfile and entrypoint. The image installs
[`obsidian-headless`](https://www.npmjs.com/package/obsidian-headless)
([source](https://github.com/obsidianmd/obsidian-headless)) — Obsidian's own official CLI for their paid Sync
product — straight from npm at build time, the same distribution channel
Obsidian themselves publish it through.

Obsidian and Obsidian Sync are products of Dynalist Inc. They are not
open-source software and are not distributed by this repository. The
`obsidian-headless` package is published as `"license": "UNLICENSED"` on
npm (proprietary). It is installed from npm, Obsidian's own distribution
channel, at build time and is never redistributed by this repository. Use
of Obsidian's services remains subject to Obsidian's terms and any
required paid plan.

## sync/git-sync/

Original Dockerfile and entrypoint script. The image installs `git` and
`openssh-client` from Alpine's package repository at build time, the same
as any OS package; nothing from those projects is vendored here.

## extras/obsidian-app/

Original compose file, service definition and `server.py`. The image they
run, [`lscr.io/linuxserver/obsidian`](https://docs.linuxserver.io/images/docker-obsidian/)
([source](https://github.com/linuxserver/docker-obsidian), GPL-3.0), is
published by LinuxServer.io and pulled as is; nothing from it is vendored
here. It contains the Obsidian desktop app, which is proprietary software of
Dynalist Inc., downloaded by LinuxServer.io from Obsidian's own releases when
they build the image. This repository neither includes nor redistributes it.
Obsidian is free for personal and commercial use under its own terms.

The setting that switches on Obsidian's command-line interface without
opening Settings (`"cli": true` in `obsidian.json`) was documented by
[obsidianless](https://github.com/lucastraba/obsidianless) (MIT); no code
from that project is used.

## extras/ignis/

Original compose template. The images it runs are pulled as is; nothing
from them is vendored here:
[`nobbe/ignis`](https://hub.docker.com/r/nobbe/ignis)
([source](https://github.com/Nystik-gh/ignis), AGPL-3.0), published by the
Ignis project, and the official [`caddy`](https://hub.docker.com/_/caddy)
image ([source](https://github.com/caddyserver/caddy), Apache-2.0) for the
login in front of it. On first start Ignis downloads the Obsidian app,
proprietary software of Dynalist Inc., from Obsidian's own releases; this
repository neither includes nor redistributes it. The stack runs Ignis
unmodified, so its published source is the corresponding source the
AGPL asks for.

## extras/manager/

Original Dockerfile, compose file and `manager.py`. The image is built from
the official [`docker:cli`](https://hub.docker.com/_/docker) image
([source](https://github.com/docker-library/docker), Apache-2.0), adding
Alpine packages (`bash`, Python and command-line tools) at build time.

## Everything else

`services/obsidian-mcp`, `services/obsidian-api`, `obsidian-stack` and `install.sh` are
original code, MIT licensed
(see [LICENSE](LICENSE)). Direct dependency licenses, checked against the
npm registry: `services/obsidian-mcp` uses
[`@modelcontextprotocol/sdk`](https://www.npmjs.com/package/@modelcontextprotocol/sdk) (MIT),
[`zod`](https://www.npmjs.com/package/zod) (MIT),
[`jose`](https://www.npmjs.com/package/jose) (MIT), and
[`yaml`](https://www.npmjs.com/package/yaml) (ISC — permissive, not MIT,
functionally equivalent). `services/obsidian-api` uses
[`hono`](https://www.npmjs.com/package/hono) and
[`@hono/node-server`](https://www.npmjs.com/package/@hono/node-server) (MIT).
