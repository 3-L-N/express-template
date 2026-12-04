/**
 * @file Manage a HTTP server, including starting and stopping it
 */
import { once } from "node:events";

/**
 * Start the server and register handlers to stop it on process termination.
 * @param {import("express").Express} app The Express application to serve
 * @returns {Promise<import("node:http").Server>} The listening HTTP server.
 */
export async function startServer(app) {
  const server = await createServer(app);

  async function handleTermination() {
    try {
      await shutdownServer(server);
    } catch (error) {
      console.error("Unable to stop server safely:", error);
      process.exitCode = 1;
    }
  }

  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.once(signal, handleTermination);
  }

  return server;
}

/**
 * Properly close the server if it is still open and propagate any shutdown error.
 * @param {import("node:http").Server | null | undefined} server The server to close
 * @returns {Promise<void>} Resolves when server is closed; rejects if closing fails.
 */
async function shutdownServer(server) {
  if (server?.listening) {
    return new Promise(function closeServer(resolve, reject) {
      server.close(function handleClose(error) {
        if (error) {
          reject(error);
          return;
        }
        resolve();
      });
    });
  }
}

/**
 * Create a server using the environment variables
 * @param {import("express").Express} app The Express application to serve
 * @returns {Promise<import("node:http").Server>} The HTTP server instance.
 */
async function createServer(app) {
  const host = process.env.HOST || "127.0.0.1";
  const port = Number(process.env.PORT ?? 3000);
  const server = app.listen(port, host);

  await once(server, "listening");
  const publicUrl = process.env.PUBLIC_URL;
  const listeningUrl = `http://${host}:${server.address().port}`;
  console.log(`Server listening at ${publicUrl || listeningUrl}`);

  server.on("error", function handleServerError(error) {
    console.error("Unable to start server:", error);
    process.exitCode = 1;
  });

  return server;
}
