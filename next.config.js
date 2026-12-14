/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  serverExternalPackages: [
    "@react-pdf/renderer",
    "playwright",
    "playwright-core",
    "@sparticuz/chromium",
  ],

  outputFileTracingIncludes: {
    "/api/conversations/read": [
      "./node_modules/@sparticuz/chromium/bin/**",
      "./public/fonts/**",
    ],
    "/api/pdf/generate": [
      "./public/fonts/**",
    ],
  },
};

module.exports = nextConfig;