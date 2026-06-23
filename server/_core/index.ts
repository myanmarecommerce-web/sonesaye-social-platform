import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { registerAuthRoutes } from "./auth-routes";
import { registerStorageProxy } from "./storageProxy";
import { appRouter } from "../routers";
import { createContextStandalone } from "./context-standalone";
import { serveStatic, setupVite } from "./vite";
import { setupSocketServer } from "../socket";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

/**
 * Graceful shutdown handler
 */
function setupGracefulShutdown(
  server: any,
  socketServer: any
): void {
  const shutdownSignals = ['SIGTERM', 'SIGINT'];

  shutdownSignals.forEach(signal => {
    process.on(signal, async () => {
      console.log(`\n[Server] Received ${signal}, starting graceful shutdown...`);

      // Stop accepting new connections
      server.close(() => {
        console.log('[Server] HTTP server closed');
      });

      // Close Socket.IO connections with timeout
      if (socketServer) {
        console.log('[Socket.IO] Closing connections...');
        
        // Give clients 5 seconds to gracefully disconnect
        const shutdownTimeout = setTimeout(() => {
          console.log('[Socket.IO] Forcefully closing remaining connections');
          socketServer.disconnectSockets();
        }, 5000);

        socketServer.close(() => {
          clearTimeout(shutdownTimeout);
          console.log('[Socket.IO] Server closed');
          
          // Exit process
          process.exit(0);
        });
      } else {
        // No Socket.IO server, exit immediately
        process.exit(0);
      }

      // Force exit after 30 seconds
      setTimeout(() => {
        console.error('[Server] Forced shutdown after 30 seconds');
        process.exit(1);
      }, 30000);
    });
  });
}

async function startServer() {
  const app = express();
  const server = createServer(app);

  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // Register proxy, auth, and OAuth routes
  registerStorageProxy(app);
  registerAuthRoutes(app);
  registerOAuthRoutes(app);

  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext: createContextStandalone,
    })
  );

  // Development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // Initialize Socket.IO server
  let socketServer = null;
  try {
    socketServer = await setupSocketServer(server);
    console.log('[Socket.IO] Server initialized and attached to HTTP server');
  } catch (error) {
    console.error('[Socket.IO] Failed to initialize Socket.IO server:', error);
    // Continue without Socket.IO if initialization fails
  }

  // Setup graceful shutdown
  setupGracefulShutdown(server, socketServer);

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`[Server] Running on http://localhost:${port}/`);
    if (socketServer) {
      console.log(`[Socket.IO] Ready for connections`);
    }
  });

  // Handle server errors
  server.on('error', (error: any) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`[Server] Port ${port} is already in use`);
    } else {
      console.error('[Server] Server error:', error);
    }
    process.exit(1);
  });
}

startServer().catch(error => {
  console.error('[Server] Fatal error during startup:', error);
  process.exit(1);
});
