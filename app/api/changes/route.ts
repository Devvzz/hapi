import { connection } from "next/server";
import { loadRun } from "@/lib/research";

// The latest Saturday run, or null while none is stored.
export async function GET() {
  await connection(); // read storage on every request, not once at build time
  return Response.json(await loadRun());
}
