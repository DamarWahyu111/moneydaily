import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kas Harian",
    short_name: "Kas Harian",
    description: "Catat uang masuk dan uang keluar dengan mudah",
    start_url: "/beranda",
    display: "standalone",
    background_color: "#f7f4ef",
    theme_color: "#0e7c7b",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
