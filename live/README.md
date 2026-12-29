# Amarok Spa on Cloudflare
`base.js` is the original program. `src/` holds everything added since: WhatsApp code, card payment that follows the Manza key, phone alerts, the owner's safeguards. `build.sh` makes `live/dist/worker.js`, the file that runs on Cloudflare (Worker `amarok-spa-agadir`, database `amarok-spa`). The pages themselves are on Cloudflare and are not changed by this.
