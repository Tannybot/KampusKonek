import type { NextConfig } from "next";
const api = (process.env.API_URL?.trim() || "http://127.0.0.1:8000").replace(/\/+$/, "");
const config: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  async rewrites() {
    return [{ source: "/campus-api/:path*", destination: api + "/:path*" }];
  },
};
export default config;
