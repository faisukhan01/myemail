import type { NextConfig } from "next";

// NEXT_PREVIEW=1 is set only by the ZCode Sites preview deploy; Vercel builds
// keep the default output.
const nextConfig: NextConfig = {
  ...(process.env.NEXT_PREVIEW === "1" ? { output: "standalone" as const } : {}),
  serverExternalPackages: ["@libsql/client", "@prisma/adapter-libsql", "@prisma/client", "nodemailer"],
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;
