import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";

const lockPath = join(process.cwd(), ".next", "dev", "lock");

if (!existsSync(lockPath)) {
  process.exit(0);
}

try {
  rmSync(lockPath, { force: true });
  console.log("[predev] Removed stale .next/dev/lock");
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.warn(`[predev] Could not remove lock file: ${message}`);
}
