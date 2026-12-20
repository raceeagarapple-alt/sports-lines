import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets a phone on the same Wi-Fi open the preview while this computer is on.
  allowedDevOrigins: ["192.168.1.239", "Races-MacBook-Air.local", "127.0.0.1"],
};

export default nextConfig;
