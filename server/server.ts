import express, { Request, Response } from "express";
import multer from "multer";
import path from "path";
import fs from "fs/promises";
import { randomUUID } from "crypto";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";

const PROJECT_ROOT = path.resolve(__dirname, "..");
const PUBLIC_DIR = path.join(PROJECT_ROOT, "public");
const UI_DIR = path.join(__dirname, "ui");
const RENDERS_DIR = path.join(PROJECT_ROOT, "renders");
const UPLOADS_DIR = path.join(PROJECT_ROOT, "uploads");
const TMP_UPLOADS = path.join(PROJECT_ROOT, ".uploads");

const ASPECTS = ["16x9", "9x16", "1x1"] as const;
type Aspect = (typeof ASPECTS)[number];

const app = express();
app.use(express.static(UI_DIR));
app.use("/renders", express.static(RENDERS_DIR));
// Uploads are served from here so the headless renderer can fetch them via absolute URL.
app.use("/uploads", express.static(UPLOADS_DIR));

const upload = multer({ dest: TMP_UPLOADS });

// Cache the Remotion bundle (one expensive build, reused for every render).
let bundlePromise: Promise<string> | null = null;
const getServeUrl = () => {
  if (!bundlePromise) {
    console.log("Bundling Remotion project (one-time)...");
    bundlePromise = bundle({
      entryPoint: path.join(PROJECT_ROOT, "src/index.ts"),
      publicDir: PUBLIC_DIR,
      onProgress: (p) => process.stdout.write(`\rbundle ${p}%   `),
    }).then((url) => {
      console.log("\nBundle ready:", url);
      return url;
    });
  }
  return bundlePromise;
};

// Warm the bundle in the background so the first render isn't slow.
getServeUrl().catch((err) => console.error("Bundle failed:", err));

const moveUpload = async (
  file: Express.Multer.File,
  destDir: string,
  key: string,
): Promise<string> => {
  const ext = path.extname(file.originalname) || "";
  const name = `${key}${ext}`;
  const dest = path.join(destDir, name);
  await fs.rename(file.path, dest);
  return name;
};

app.post(
  "/api/render",
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "video", maxCount: 1 },
    { name: "dragImage", maxCount: 1 },
  ]),
  async (req: Request, res: Response) => {
    const id = randomUUID().slice(0, 8);
    try {
      const files = req.files as Record<string, Express.Multer.File[]>;
      const imageFile = files.image?.[0];
      const videoFile = files.video?.[0];
      const dragImageFile = files.dragImage?.[0];
      if (!imageFile || !videoFile || !dragImageFile) {
        res.status(400).json({ error: "image, video and dragImage are required" });
        return;
      }

      const aspect: Aspect = ASPECTS.includes(req.body.aspect)
        ? req.body.aspect
        : "9x16";
      const imageDurationMs = Math.max(0, Number(req.body.imageDurationMs) || 1150);
      const videoDurationMs = Math.max(500, Number(req.body.videoDurationMs) || 3000);
      // Checkboxes arrive as the string "on" when checked, undefined when not.
      const includeMadeFrom = req.body.includeMadeFrom !== undefined;
      const includeMouseClickSfx = req.body.includeMouseClickSfx !== undefined;
      const includeDragCompleteSfx = req.body.includeDragCompleteSfx !== undefined;

      const sessionDir = path.join(UPLOADS_DIR, id);
      await fs.mkdir(sessionDir, { recursive: true });

      const imageName = await moveUpload(imageFile, sessionDir, "image");
      const videoName = await moveUpload(videoFile, sessionDir, "video");
      const dragImageName = await moveUpload(dragImageFile, sessionDir, "dragImage");

      // Absolute URLs so the renderer's headless browser can fetch them
      // (avoiding the bundle's snapshot-of-/public limitation).
      const baseUrl = `${req.protocol}://${req.get("host")}`;
      const inputProps = {
        image: `${baseUrl}/uploads/${id}/${imageName}`,
        video: `${baseUrl}/uploads/${id}/${videoName}`,
        dragImage: `${baseUrl}/uploads/${id}/${dragImageName}`,
        imageDurationMs,
        videoDurationMs,
        includeMadeFrom,
        includeMouseClickSfx,
        includeDragCompleteSfx,
        dropOverlayAsset: `overlays/${aspect}/drop-overlay.png`,
        madeFromAsset: `overlays/${aspect}/made-from.png`,
        cursorAsset: "assets/cursor.png",
        clickBurstAsset: "assets/click-burst.png",
      };

      const serveUrl = await getServeUrl();
      const composition = await selectComposition({
        serveUrl,
        id: `DragVideo-${aspect}`,
        inputProps,
      });

      await fs.mkdir(RENDERS_DIR, { recursive: true });
      const outPath = path.join(RENDERS_DIR, `${id}.mp4`);

      await renderMedia({
        composition,
        serveUrl,
        codec: "h264",
        outputLocation: outPath,
        inputProps,
        onProgress: ({ progress }) =>
          process.stdout.write(`\rrender ${id} ${(progress * 100).toFixed(0)}%   `),
      });
      process.stdout.write("\n");

      // Clean the session uploads — the mp4 is now self-contained.
      await fs.rm(sessionDir, { recursive: true, force: true });

      res.json({ url: `/renders/${id}.mp4` });
    } catch (err) {
      console.error("Render failed:", err);
      // Best-effort cleanup of partial session dir
      await fs
        .rm(path.join(UPLOADS_DIR, id), { recursive: true, force: true })
        .catch(() => undefined);
      const message = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: message });
    }
  },
);

const port = Number(process.env.PORT) || 4000;
app.listen(port, () => {
  console.log(`UI ready → http://localhost:${port}`);
});
