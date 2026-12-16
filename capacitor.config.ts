import type { CapacitorConfig } from "@capacitor/cli";

const serverUrl = process.env.CAPACITOR_SERVER_URL || "https://kasharian.id";

const config: CapacitorConfig = {
  appId: "id.kasharian.app",
  appName: "Kas Harian",
  webDir: "public",
  server: {
    url: serverUrl,
    cleartext: false,
  },
  ios: {
    contentInset: "automatic",
  },
};

export default config;
