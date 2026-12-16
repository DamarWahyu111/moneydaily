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
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
