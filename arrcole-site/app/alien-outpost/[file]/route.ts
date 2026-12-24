import { readFile } from "node:fs/promises";
import path from "node:path";

const FILES = new Set(["game.js", "config.js"]);

export async function GET(
  _request: Request,
  context: { params: Promise<{ file: string }> }
) {
  const { file } = await context.params;
  if (!FILES.has(file)) {
    return new Response("Not found", { status: 404 });
  }

  const body = await readFile(
    path.join(process.cwd(), "playtest/alien-outpost", file),
    "utf8"
  );

  return new Response(body, {
    headers: {
      "content-type": "application/javascript; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
