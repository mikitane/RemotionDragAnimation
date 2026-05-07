import { z } from "zod";
import { staticFile } from "remotion";

export const RootSchema = z.object({
  image: z
    .string()
    .describe("Still image filename inside /public/pairs (e.g. 'room-1.jpg')"),
  video: z
    .string()
    .describe("Video filename inside /public/pairs (e.g. 'room-1.mp4')"),
  dragImage: z
    .string()
    .describe(
      "Image shown inside the dragged card, inside /public/pairs (e.g. 'room-1-drag.png')",
    ),
  imageDurationMs: z
    .number()
    .min(500)
    .describe(
      "Duration of the image-with-drag phase in ms. The drop happens at this moment.",
    ),
  videoDurationMs: z
    .number()
    .min(500)
    .describe("How long the video plays (after the drop) in ms"),
  dropOverlayAsset: z
    .string()
    .describe("Full-frame drop overlay PNG (in /public)"),
  madeFromAsset: z
    .string()
    .describe("Full-frame 'Made from / Still photos' caption PNG (in /public)"),
  cursorAsset: z.string().describe("Cursor PNG (in /public)"),
  clickBurstAsset: z
    .string()
    .describe("Orange click-burst PNG (in /public)"),
});

export type RootProps = z.infer<typeof RootSchema>;

export const defaultRootProps: RootProps = {
  image: "pairs/room-1.jpg",
  video: "pairs/room-1.mp4",
  dragImage: "pairs/room-1-drag.png",
  imageDurationMs: 1150,
  videoDurationMs: 3000,
  dropOverlayAsset: "asset-drop-overlay.png",
  madeFromAsset: "asset-made-from.png",
  cursorAsset: "asset-cursor.png",
  clickBurstAsset: "asset-click-burst.png",
};

export const FPS = 30;

export const msToFrames = (ms: number, fps = FPS) =>
  Math.round((ms / 1000) * fps);

export const resolveAsset = (path: string): string => {
  if (/^https?:\/\//i.test(path)) return path;
  return staticFile(path);
};
