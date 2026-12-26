export default {
  poweredByHeader: false,
  webpack(config) {
    config.resolve.extensionAlias = { ".js": [".js", ".ts"] };
    config.module.rules.push({ test: /\.md$/, type: "asset/source" });
    return config;
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: Object.entries({
          "X-Frame-Options": "DENY",
          "X-Content-Type-Options": "nosniff",
          "Referrer-Policy": "no-referrer",
          "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
          "Content-Security-Policy":
            "base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'",
        }).map(([key, value]) => ({ key, value })),
      },
    ];
  },
};
