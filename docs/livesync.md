# Self-hosted LiveSync

Self-hosted LiveSync vaults share one CouchDB server, with a database per vault. Each vault is end-to-end encrypted, with obfuscated file paths, so CouchDB only holds ciphertext.

## Pair a device

1. Get the Setup URI and its passphrase from the installer, or run `obsidian-stack setup-uri <id>` on the server.
2. Install the Self-hosted LiveSync plugin in the vault on your device.
3. Choose **Use the copied setup URI** in the plugin, or open the URI on the device. Enter the passphrase when prompted.
4. When the plugin asks how to initialise sync, choose **fetch from the server**. The installer has already created the remote database.

You can reuse the same URI for your next device. Keep the URI and passphrase private. Together they let someone join the vault, and generating a fresh URI leaves earlier ones valid.

Devices sync every 60 seconds by default. Choose **LiveSync** in the plugin if you want continuous sync. The server worker already uses this mode.

If a device rebuilds the remote database, the server worker gets locked out. Run `obsidian-stack status` to confirm, then `obsidian-stack resync <id>` to fetch a fresh copy. The command sets the worker's previous files aside.

## Versions

A plugin update on a device can change the database format. If the server worker is still on an older release, it may stop reading that vault. The stack builds the worker from LiveSync's release source so it can follow the plugin even when upstream container images lag behind.

Renovate updates the worker and Setup URI generator together. Before each update, [the sync test](https://github.com/Jacob-Stokes/obsidian-server-stack/blob/main/.github/scripts/test-livesync.sh) pairs a device, syncs notes in both directions and recovers a locked vault. Once the update is merged, run `obsidian-stack update` to install it.

## Phones and HTTPS

For self-hosted LiveSync, your devices connect directly to CouchDB. Obsidian on iOS and Android needs an HTTPS address, even over home Wi-Fi or Tailscale. Desktop Obsidian can also use HTTP. If you use Official Sync, Git or an existing LiveSync server, your devices connect to that service.

When you add the first self-hosted vault, the installer asks what address to put in the Setup URI. CouchDB listens on `127.0.0.1:5984` by default. The installer checks for Tailscale, Cloudflare Tunnel and an existing reverse proxy. If you choose a reverse proxy, it saves an example configuration in `state/couchdb/proxy-example.txt`.

You can also run Tailscale, Caddy or Cloudflare Tunnel as part of the stack. See the [CouchDB profiles](https://github.com/Jacob-Stokes/obsidian-server-stack/blob/main/sync/couchdb/README.md#https) for the settings each one needs.

If the address changes later, run `obsidian-stack address`, then `obsidian-stack setup-uri <id>` to get a pairing URI with the new address.
