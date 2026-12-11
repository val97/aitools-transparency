// Runs the app for a study session, in one terminal: a production build (fast
// pages, no recompiling, no Next.js badge) and the Python server.
//
//   npm run study                  build, then start both servers
//   npm run study -- --no-build    start from the last build (quicker restart)
//   npm run study -- --network     also open to other computers (one server
//                                  for several computers); otherwise only
//                                  this computer can open the app
//   npm run study -- --port 3100 --backend-port 8100
//
// Ctrl+C stops both. Once per computer, before: npm install, then
// npm run setup:backend. Then open the « Vérification » tab of the start page.

import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import process from "node:process";

const args = process.argv.slice(2);
const optionValue = (name, fallback) => {
  const index = args.indexOf(name);

  return index === -1 ? fallback : Number(args[index + 1]);
};
const webPort = optionValue("--port", 3000);
const backendPort = optionValue("--backend-port", 8000);
const isOnNetwork = args.includes("--network");
const skipsBuild = args.includes("--no-build");

const rootDir = process.cwd();
const isWindows = process.platform === "win32";
const nextBin = path.join(rootDir, "node_modules", ".bin", isWindows ? "next.cmd" : "next");
const uvicornBin = path.join(rootDir, "app", "backend", ".venv", isWindows ? "Scripts/uvicorn.exe" : "bin/uvicorn");
// Windows runs next.cmd through a shell, where a path with spaces needs quotes.
const runnable = (bin) => (isWindows ? `"${bin}"` : bin);

function fail(message) {
  console.error(`\n${message}\n`);
  process.exit(1);
}

function answersOn(host, port) {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host });

    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });
}

// "localhost" can be either address, so both are tried.
async function isPortInUse(port) {
  return (await answersOn("127.0.0.1", port)) || (await answersOn("::1", port));
}

if (![webPort, backendPort].every(Number.isInteger)) {
  fail("--port and --backend-port need a number, e.g. --port 3100.");
}

if (!existsSync(nextBin)) {
  fail("Next.js is not installed. Run: npm install");
}

if (!existsSync(uvicornBin)) {
  fail("The Python server is not set up. Run: npm run setup:backend");
}

for (const [port, option] of [[webPort, "--port"], [backendPort, "--backend-port"]]) {
  if (await isPortInUse(port)) {
    fail(`Port ${port} is already in use: is npm run dev, or another study, still running? Stop it, or choose another port with ${option}.`);
  }
}

if (!skipsBuild || !existsSync(path.join(rootDir, ".next", "BUILD_ID"))) {
  console.log("Building the app (about a minute)...\n");

  // Webpack, like npm run dev, so the sessions run the code that was tested.
  const build = spawnSync(runnable(nextBin), ["build", "--webpack"], { cwd: rootDir, stdio: "inherit", shell: isWindows });

  if (build.status !== 0) {
    fail("The build failed: see the errors above. Nothing was started.");
  }
}

const children = [];
let isStopping = false;
let exitCode = 0;

const hasExited = (child) => child.exitCode !== null || child.signalCode !== null;

function stopAll(code) {
  if (isStopping) {
    return;
  }

  isStopping = true;
  exitCode = code;
  children.filter((child) => !hasExited(child)).forEach((child) => child.kill("SIGTERM"));
}

function start(name, command, commandArgs, env = {}) {
  const child = spawn(command, commandArgs, {
    cwd: rootDir,
    env: { ...process.env, ...env },
    shell: isWindows,
    stdio: "inherit",
  });

  child.on("error", (error) => {
    console.error(`\nCould not start the ${name}: ${error.message}`);
    stopAll(1);
  });
  child.on("exit", (code, signal) => {
    if (!isStopping) {
      console.error(`\nThe ${name} stopped (${signal ?? `exit code ${code}`}), so everything is stopped.`);
      stopAll(1);
    }

    if (children.every(hasExited)) {
      process.exit(exitCode);
    }
  });
  children.push(child);
}

process.on("SIGINT", () => stopAll(0));
process.on("SIGTERM", () => stopAll(0));

console.log(
  `\nStudy mode: open http://localhost:${webPort} once "Ready" shows below, then the « Vérification » tab.` +
    "\nCtrl+C stops both servers.\n",
);

// Only the web server calls the Python server, so it stays on this computer.
// The web server too, unless --network: next start would otherwise accept
// any computer on the network, and with it the session API.
start("Python server", runnable(uvicornBin), ["app.backend.server:app", "--port", String(backendPort)]);
start(
  "web server",
  runnable(nextBin),
  ["start", "--port", String(webPort), "--hostname", isOnNetwork ? "0.0.0.0" : "localhost"],
  { FASTAPI_URL: `http://localhost:${backendPort}` },
);
