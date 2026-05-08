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
    .min(0)
    .describe(
      "Total duration from start to the drop moment (ms). The drag motion runs at a fixed speed at the END of this window.",
    ),
  videoDurationMs: z
    .number()
    .min(500)
    .describe("How long the video plays (after the drop) in ms"),
  includeMadeFrom: z
    .boolean()
    .describe("Show the 'Made from / Still photos' caption overlay"),
  includeMouseClickSfx: z
    .boolean()
    .describe("Play the mouse-click sound when the drag appears"),
  includeDragCompleteSfx: z
    .boolean()
    .describe("Play the drag-complete sound at the drop moment"),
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

export type AspectRatio = "16x9" | "9x16" | "1x1";

export const defaultRootPropsFor = (aspect: AspectRatio): RootProps => ({
  image: "pairs/room-1.jpg",
  video: "pairs/room-1.mp4",
  dragImage: "pairs/room-1-drag.png",
  imageDurationMs: 1150,
  videoDurationMs: 3000,
  includeMadeFrom: true,
  includeMouseClickSfx: true,
  includeDragCompleteSfx: true,
  // Per-aspect (full-frame) overlays:
  dropOverlayAsset: `overlays/${aspect}/drop-overlay.png`,
  madeFromAsset: `overlays/${aspect}/made-from.png`,
  // Shared (aspect-independent) assets:
  cursorAsset: "assets/cursor.png",
  clickBurstAsset: "assets/click-burst.png",
});

export const FPS = 30;

export const msToFrames = (ms: number, fps = FPS) =>
  Math.round((ms / 1000) * fps);

export const resolveAsset = (path: string): string => {
  if (/^https?:\/\//i.test(path)) return path;
  return staticFile(path);
};
