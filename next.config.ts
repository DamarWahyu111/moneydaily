import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@aws-sdk/client-s3"],
  // Mengizinkan perangkat pada jaringan pengembangan ini memuat HMR dan aset Next.js.
  // Tambahkan host lain melalui NEXT_ALLOWED_DEV_ORIGINS bila alamat LAN berubah.
  allowedDevOrigins: [
    "10.107.93.61",
    ...(process.env.NEXT_ALLOWED_DEV_ORIGINS?.split(",")
      .map((origin) => origin.trim())
      .filter(Boolean) ?? []),
  ],
  logging: {
    browserToTerminal: "error",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
