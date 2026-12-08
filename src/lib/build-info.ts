import { execSync } from "node:child_process";
import oss from "../../data/oss.json";

// Read at build time. The footer prints these so the site carries its own receipt.
function commit(): string | null {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA;
  try {
    return execSync("git rev-parse HEAD", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
}

export const buildInfo = {
  builtAt: new Date().toISOString(),
  commit: commit(),
  repoUrl: "https://github.com/jadibdev/jadibdev.github.io",
  dataVerifiedAt: oss.generatedAt,
};
