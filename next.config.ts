import type { NextConfig } from "next";

function getForwardedDevHostname(): string | undefined {
  const origin = process.env.AUTH_FORWARDED_ORIGIN?.trim();
  if (process.env.NODE_ENV !== "development" || !origin) return;

  try {
    const url = new URL(origin);
    if (url.protocol === "https:" && !url.hostname.includes("*")
      && (origin === url.origin || origin === url.origin + "/")) {
      return url.hostname;
    }
  } catch {
    return;
  }
}

const forwardedDevHostname = getForwardedDevHostname();

const nextConfig: NextConfig = {
  allowedDevOrigins: forwardedDevHostname ? [forwardedDevHostname] : [],
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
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
