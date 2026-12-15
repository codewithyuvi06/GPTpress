
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  serverExternalPackages: [
    "puppeteer-core",
    "playwright-core",
    "@sparticuz/chromium",
  ],

  outputFileTracingIncludes: {
    "/api/conversations/read": [
      "./node_modules/@sparticuz/chromium/bin/**",
      "./public/fonts/**",
    ],
    "/api/pdf/generate": [
      "./node_modules/@sparticuz/chromium/bin/**",
      "./public/fonts/**",
    ],
  },
};

module.exports = nextConfig;
