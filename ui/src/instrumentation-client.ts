// This file is normally used for setting up analytics and other
// services that require one-time initialization on the client.

import { retrieveLaunchParams } from "@tma.js/sdk-react";
import { init } from "./core/init";

try {
  const launchParams = retrieveLaunchParams();
  const { tgWebAppPlatform: platform } = launchParams;
  const debug =
    (launchParams.tgWebAppStartParam || "").includes("debug") ||
    process.env.NODE_ENV === "development";

  void init({
    debug,
    eruda: debug && ["ios", "android"].includes(platform),
    mockForMacOS: platform === "macos",
  }).catch((error) => {
    if (debug) console.warn("Telegram initialization failed", error);
  });
} catch {
  // Ordinary web visits have no Telegram launch parameters.
}
