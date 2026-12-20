const { cpSync, mkdirSync, rmSync } = require("node:fs");
const { join } = require("node:path");

const destination = join(__dirname, "cloudflare-public");

rmSync(destination, { recursive: true, force: true });
mkdirSync(destination);

for (const file of ["index.html", "bank.html", "cards.html", "transfers.html"]) {
  cpSync(join(__dirname, file), join(destination, file));
}

for (const folder of ["css", "images", "js"]) {
  cpSync(join(__dirname, folder), join(destination, folder), { recursive: true });
}
