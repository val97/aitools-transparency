import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const COLLECTION_DIR = path.join(process.cwd(), "data", "experiment-collections");
const FASTAPI_URL = process.env.FASTAPI_URL ?? "http://localhost:8000";

function errorText(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

// Writes and deletes an empty file: the folder exists and a session can be
// saved in it. No session file is opened.
async function checkDataFolder() {
  const probe = path.join(COLLECTION_DIR, `.check-${Date.now()}`);

  try {
    await mkdir(COLLECTION_DIR, { recursive: true });
    await writeFile(probe, "");
    await unlink(probe);

    return { ok: true, path: "data/experiment-collections" };
  } catch (error) {
    return { ok: false, path: "data/experiment-collections", error: errorText(error) };
  }
}

// FastAPI serves its own description at /openapi.json: an answer means the
// Python server is up. Building the tree (on the page) checks its answers.
async function checkPythonServer() {
  try {
    const response = await fetch(`${FASTAPI_URL}/openapi.json`, {
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });

    return response.ok
      ? { ok: true, url: FASTAPI_URL }
      : { ok: false, url: FASTAPI_URL, error: `HTTP ${response.status}` };
  } catch (error) {
    return { ok: false, url: FASTAPI_URL, error: errorText(error) };
  }
}

// For the "Vérification" tab of the start page: what only the server knows.
export async function GET() {
  const [dataFolder, pythonServer] = await Promise.all([checkDataFolder(), checkPythonServer()]);

  return NextResponse.json({
    isProduction: process.env.NODE_ENV === "production",
    dataFolder,
    pythonServer,
  });
}
