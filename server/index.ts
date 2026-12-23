import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { registerRoutes } from "./routes";
import { htmlWithSiteIcons } from "./htmlIcons";
import { htmlWithHomeBootstrap, htmlWithPalette, withCoverMetrics } from "./homeShell";
import { prepareFaviconSet, warmHomeCardImages } from "./media";
import { ensureDataDirs, syncBundledMedia } from "./paths";
import { ensureSessionTable, sessionMiddleware } from "./session";
import { ensureBeThouMyVisionCatalog } from "./be-thou-my-vision-catalog";
import { ensureDonkeyCatalog } from "./donkey-catalog";
import { ensureDonkeyCurrentPdf } from "./donkey-current-pdf";
import { ensureEchoesCurrentPdf } from "./echoes-current-pdf";
import { ensureRestoredCurrentPdf } from "./restored-current-pdf";
import { refreshImportedPdfIndexLinks } from "./pdf-index-links-refresh";
import { ensureRudolphOneUpDisplay } from "./rudolph-one-up-migration";
import { ensureRudolphPublicSlug } from "./rudolph-slug";
import { ensureRudolphCurrentPdf } from "./rudolph-current-pdf";
import { ensureWillowSongBook } from "./willow-song-book";
import { getStore } from "./storage";

process.on("unhandledRejection", (reason) => {
  console.error("[fatal] unhandledRejection:", reason);
});
process.on("uncaughtException", (err) => {
  console.error("[fatal] uncaughtException:", err);
});

const app = express();
app.set("trust proxy", 1);
app.set("etag", false);
app.use(express.json({ limit: "8mb" }));
app.use(express.urlencoded({ extended: true, limit: "8mb" }));
app.use(sessionMiddleware());

ensureDataDirs();
syncBundledMedia();
registerRoutes(app);

async function start() {
  await ensureSessionTable();
  const store = await getStore();
  try {
    await ensureRudolphPublicSlug(store);
    await ensureRudolphOneUpDisplay(store);
  } catch (err) {
    console.error("[catalog] Rudolph one-up migration failed:", err);
  }
  try {
    await ensureBeThouMyVisionCatalog(store);
  } catch (err) {
    console.error("[catalog] Be Thou My Vision catalog bootstrap failed:", err);
  }
  try {
    await ensureDonkeyCatalog(store);
  } catch (err) {
    console.error("[catalog] Donkey catalog bootstrap failed:", err);
  }
  try {
    await ensureWillowSongBook(store);
  } catch (err) {
    console.error("[catalog] Willow song book update failed:", err);
  }
  try {
    await refreshImportedPdfIndexLinks(store);
  } catch (err) {
    console.error("[catalog] PDF contents link refresh failed:", err);
  }
  try {
    const setup = await (await getStore()).getPlayerSetup();
    if (setup.favicon) await prepareFaviconSet(setup.favicon);
  } catch (err) {
    console.error("[media] favicon prepare failed:", err);
  }
  void getStore()
    .then(async (store) => {
      const [list, setup] = await Promise.all([store.listBooks(), store.getPlayerSetup()]);
      await warmHomeCardImages(list, [setup.logo, setup.collectionCover]);
    })
    .catch((err) => {
      console.error("[media] home thumb warm failed:", err);
    });
  const port = Number(process.env.PORT || 3001);

  async function pageHtml(source: string): Promise<string> {
    try {
      const store = await getStore();
      const [setup, list] = await Promise.all([store.getPlayerSetup(), store.listBooks()]);
      const books = await withCoverMetrics(list.filter((book) => book.published && !book.hidden && !book.archived));
      return htmlWithHomeBootstrap(
        htmlWithPalette(htmlWithSiteIcons(source, setup.favicon), setup.collectionColor),
        { setup, books },
      );
    } catch {
      return source;
    }
  }

  if (process.env.NODE_ENV === "production") {
    const publicDir = path.resolve(process.cwd(), "dist/public");
    app.use(
      express.static(publicDir, {
        index: false,
        setHeaders(res, filePath) {
          if (
            filePath.endsWith(".html") ||
            filePath.includes(`${path.sep}flipbooks${path.sep}`)
          ) {
            res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
            res.setHeader("CDN-Cache-Control", "no-store");
            res.setHeader("Cloudflare-CDN-Cache-Control", "no-store");
            res.setHeader("Pragma", "no-cache");
            res.setHeader("Expires", "0");
            return;
          }
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
          }
        },
      }),
    );
    app.get("*", async (req, res) => {
      if (
        req.path.startsWith("/api") ||
        req.path.startsWith("/media") ||
        req.path.startsWith("/site-icons") ||
        /^\/icon-[a-f0-9]+\.png$/.test(req.path) ||
        /^\/touch-[a-f0-9]+\.png$/.test(req.path)
      ) {
        res.status(404).json({ error: "Not found" });
        return;
      }
      res.set({
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store, no-cache, must-revalidate",
        "CDN-Cache-Control": "no-store",
        "Cloudflare-CDN-Cache-Control": "no-store",
        Pragma: "no-cache",
        Expires: "0",
      });
      const html = fs.readFileSync(path.join(publicDir, "index.html"), "utf8");
      res.send(await pageHtml(html));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "custom",
    });
    app.use(vite.middlewares);
    app.use(async (req, res, next) => {
      if (
        req.path.startsWith("/api") ||
        req.path.startsWith("/media") ||
        req.path.startsWith("/site-icons") ||
        /^\/icon-[a-f0-9]+\.png$/.test(req.path) ||
        /^\/touch-[a-f0-9]+\.png$/.test(req.path)
      ) {
        next();
        return;
      }
      try {
        const indexPath = path.resolve(process.cwd(), "client/index.html");
        const html = await vite.transformIndexHtml(req.originalUrl, fs.readFileSync(indexPath, "utf8"));
        res.status(200).set({ "Content-Type": "text/html; charset=utf-8" }).end(await pageHtml(html));
      } catch (err) {
        next(err);
      }
    });
  }

  app.listen(port, "0.0.0.0", () => {
    console.log(`[spodazo-books] listening on ${port}`);
    void ensureRudolphCurrentPdf(store).catch((err) => {
      console.error("[catalog] Rudolph PDF update failed:", err);
    });
    void ensureDonkeyCurrentPdf(store)
      .then(() => ensureDonkeyCatalog(store))
      .catch((err) => {
        console.error("[catalog] Donkey PDF update failed:", err);
      });
    void ensureEchoesCurrentPdf(store).catch((err) => {
      console.error("[catalog] Echoes songbook update failed:", err);
    });
    void ensureRestoredCurrentPdf(store).catch((err) => {
      console.error("[catalog] Restored songbook update failed:", err);
    });
  });
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
