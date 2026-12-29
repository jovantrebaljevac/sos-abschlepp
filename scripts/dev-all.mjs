import { spawn } from "node:child_process";

const api = spawn("npm", ["--prefix", "sos-abschlepp-api", "run", "dev"], {
  stdio: "inherit",
});
const web = spawn("npm", ["--prefix", "sos-abschlepp-web", "run", "dev"], {
  stdio: "inherit",
});

function shutdown() {
  api.kill("SIGTERM");
  web.kill("SIGTERM");
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
