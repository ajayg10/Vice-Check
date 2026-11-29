import fs from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

/** Files in public/images, so pages switch from CSS fallbacks to real art as soon as a file exists (read at build / dev start). */
function listImages(): string[] {
  try {
    return (fs.readdirSync(path.join(process.cwd(), "public", "images"), { recursive: true }) as string[]).map((f) => f.replace(/\\/g, "/"));
  } catch {
    return [];
  }
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  env: { NEXT_PUBLIC_IMAGES: JSON.stringify(listImages()) },
};

export default nextConfig;
