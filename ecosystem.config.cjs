module.exports = {
  apps: [{
    name: "sonesaye",
    script: "pnpm",
    args: "start",
    env: {
      NODE_ENV: "production",
      PORT: 3000,
      DATABASE_URL: "postgresql://postgres:password@localhost:5432/sonesaye",
      JWT_SECRET: "super-secret-jwt-key-sonesaye-2026",
      VITE_APP_ID: "sonesaye",
      OAUTH_SERVER_URL: "https://api.manus.im",
      VITE_OAUTH_PORTAL_URL: "https://auth.manus.im",
      OWNER_OPEN_ID: "owner",
      OWNER_NAME: "Owner",
      BUILT_IN_FORGE_API_URL: "https://api.manus.im",
      BUILT_IN_FORGE_API_KEY: "dummy-key",
      VITE_FRONTEND_FORGE_API_KEY: "dummy-key",
      VITE_FRONTEND_FORGE_API_URL: "https://api.manus.im"
    }
  }]
};
