import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// Content-Security-Policy. Το Next.js χρειάζεται inline scripts/styles (χωρίς nonces),
// γι' αυτό το 'unsafe-inline'. Το 'unsafe-eval' μόνο στο dev (React/Turbopack).
// img-src https: επειδή οι εικόνες άρθρων (Edu Shots) είναι τυχαία URL που βάζει ο admin.
// blob:/data: για το flip book (pdf.js canvas) και worker.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "frame-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

// Το HSTS (αναγκαστικό https) μπαίνει στο Nginx, αφού στηθεί το πιστοποιητικό.
const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  // Επιτρέπει πρόσβαση στον dev server από άλλη συσκευή στο ίδιο τοπικό δίκτυο
  // (π.χ. http://192.168.1.5:3000) — χωρίς αυτό το Next.js μπλοκάρει cross-origin
  // requests στα dev assets ως μέτρο προστασίας.
  allowedDevOrigins: ["192.168.1.5"],
  // Δεν διαφημίζουμε την τεχνολογία στα response headers.
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
