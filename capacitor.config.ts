import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "app.aquentyra.wellness",
  appName: "AQUENTYRA",
  webDir: "native-web",
  loggingBehavior: "none",
  server: { androidScheme: "https", cleartext: false },
  android: { allowMixedContent: false, webContentsDebuggingEnabled: false },
};
export default config;
