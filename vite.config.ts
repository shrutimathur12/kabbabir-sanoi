import { copyFileSync, existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function devEntryHtmlPlugin(): Plugin {
  return {
    name: "iridium:dev-entry-html",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url ?? "/";
        const pathname = url.split("?")[0];
        if (pathname !== "/" && pathname !== "/index.html") {
          return next();
        }
        try {
          const templatePath = path.resolve(__dirname, "src/edgeone/index.html");
          const rawHtml = readFileSync(templatePath, "utf8")
            .replace('src="./main.tsx"', 'src="/src/edgeone/main.tsx"')
            .replace('href="./favicon.ico"', 'href="/favicon.ico"');
          const transformed = await server.transformIndexHtml(url, rawHtml);
          res.statusCode = 200;
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.end(transformed);
        } catch (err) {
          next(err);
        }
      });
    },
  };
}

function staticAssetsFinalizePlugin(): Plugin {
  return {
    name: "iridium:static-assets-finalize",
    apply: "build",
    closeBundle() {
      const distDir = path.resolve(__dirname, "dist");
      const publicDir = path.resolve(__dirname, "public");
      for (const file of ["favicon.ico", "iridium-interface.png", "robots.txt"]) {
        const src = path.join(publicDir, file);
        if (existsSync(src)) {
          copyFileSync(src, path.join(distDir, file));
        }
      }
      const indexFile = path.join(distDir, "index.html");
      if (existsSync(indexFile)) {
        copyFileSync(indexFile, path.join(distDir, "404.html"));
      }
    },
  };
}

export default defineConfig(({ command }) => {
  const isBuild = command === "build";

  return {
    root: isBuild ? path.resolve(__dirname, "src/edgeone") : __dirname,
    base: "./",
    publicDir: isBuild ? false : path.resolve(__dirname, "public"),
    plugins: [react(), tailwindcss(), devEntryHtmlPlugin(), staticAssetsFinalizePlugin()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "src"),
      },
    },
    server: {
      host: "0.0.0.0",
      port: 3000,
      allowedHosts: true,
      hmr: { overlay: false },
    },
    build: {
      outDir: path.resolve(__dirname, "dist"),
      emptyOutDir: true,
      assetsDir: "assets",
      chunkSizeWarningLimit: 2048,
    },
  };
});
