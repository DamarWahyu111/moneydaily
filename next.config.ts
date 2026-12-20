import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@aws-sdk/client-s3"],
  // Mengizinkan perangkat pada jaringan pengembangan ini memuat HMR dan aset Next.js.
  // Tambahkan host lain melalui NEXT_ALLOWED_DEV_ORIGINS bila alamat LAN berubah.
  allowedDevOrigins: [
    "10.107.93.61",
    "10.78.136.61",
    ...(process.env.NEXT_ALLOWED_DEV_ORIGINS?.split(",")
      .map((origin) => origin.trim())
      .filter(Boolean) ?? []),
  ],
  experimental: {
    serverActions: {
      // Avatar data is validated to 1.5 MB before it reaches the action.
      // The larger request limit accounts for base64 encoding overhead.
      bodySizeLimit: "3mb",
      allowedOrigins: [
        "10.107.93.61:3001",
        "10.78.136.61:3001",
        ...(process.env.NEXT_ALLOWED_DEV_ORIGINS?.split(",")
          .map((origin) => origin.trim().replace(/^https?:\/\//, ""))
          .filter(Boolean) ?? []),
      ],
    },
  },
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
