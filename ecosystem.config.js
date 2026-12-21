// PM2: κρατάει το site ζωντανό και το ξανασηκώνει μετά από crash/reboot.
// Χρήση στον server: pm2 start ecosystem.config.js && pm2 save
module.exports = {
  apps: [
    {
      name: "frontistirio",
      cwd: __dirname,
      script: "node_modules/next/dist/bin/next",
      // -H 127.0.0.1: ακούει ΜΟΝΟ τοπικά — ο κόσμος μπαίνει μόνο μέσω Nginx.
      args: "start -H 127.0.0.1 -p 3000",
      // ΕΝΑ process: το όριο προσπαθειών login κρατιέται στη μνήμη (βλ. rateLimiter.ts).
      instances: 1,
      exec_mode: "fork",
      env: { NODE_ENV: "production" },
      max_memory_restart: "800M",
      time: true,
    },
  ],
};
