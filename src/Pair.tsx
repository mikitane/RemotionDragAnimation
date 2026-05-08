import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { resolveAsset } from "./schema";

const SFX_MOUSE_CLICK = "assets/mouse-click.mp4";
const SFX_DRAG_COMPLETE = "assets/drag-complete.mp4";

const EASE = Easing.bezier(0.42, 0, 0.58, 1);

const ip = (v: number, inR: [number, number], outR: [number, number]): number =>
  interpolate(v, inR, outR, {
    easing: EASE,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

export type PairProps = {
  image: string;
  video: string;
  dragImage: string;
  imageDurationMs: number;
  videoDurationMs: number;
  includeMadeFrom: boolean;
  includeMouseClickSfx: boolean;
  includeDragCompleteSfx: boolean;
  dropOverlayAsset: string;
  madeFromAsset: string;
  cursorAsset: string;
  clickBurstAsset: string;
};

// Fixed drag-motion timings (do NOT scale with imageDurationMs).
const DRAG_TRAVEL_MS = 700; // bottom-right → centre
const DRAG_HOLD_MS = 150; // pause at centre before the drop
const DROP_FADE_MS = 150;
const VIDEO_FADE_IN_MS = 100;
const CURSOR_EXIT_MS = 200;
const MADE_FROM_FADE_IN_MS = 200;
const MADE_FROM_FADE_OUT_LEAD_MS = 300;
const MADE_FROM_FADE_OUT_MS = 200;

export const Pair: React.FC<PairProps> = ({
  image,
  video,
  dragImage,
  imageDurationMs,
  videoDurationMs,
  includeMadeFrom,
  includeMouseClickSfx,
  includeDragCompleteSfx,
  dropOverlayAsset,
  madeFromAsset,
  cursorAsset,
  clickBurstAsset,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const ms = (frame / fps) * 1000;

  const T_drop = imageDurationMs;
  // Drag motion has a fixed total length; it always lands at T_drop.
  // If imageDurationMs < drag length, T_appear is clamped to 0 (drag may start mid-flight).
  const T_appear = Math.max(0, T_drop - (DRAG_TRAVEL_MS + DRAG_HOLD_MS));
  const T_reach = Math.max(T_appear, T_drop - DRAG_HOLD_MS);
  const T_dropEnd = T_drop + DROP_FADE_MS;
  const T_cursorExitEnd = T_dropEnd + CURSOR_EXIT_MS;
  const T_videoEnd = T_drop + videoDurationMs;
  const T_madeFromFadeOutStart = Math.max(
    T_cursorExitEnd,
    T_videoEnd - MADE_FROM_FADE_OUT_LEAD_MS
  );

  // Geometry — based on shorter side so it scales for 16:9, 9:16 and 1:1.
  // For non-portrait formats (1:1 and 16:9) the drag elements look oversized,
  // so shrink them.
  const minSide = Math.min(width, height);
  const dragScale = height > width ? 0.9 : 0.75;
  const cardSize = minSide * 0.42 * dragScale;
  const cardRadius = cardSize * 0.1;
  const cursorSize = minSide * 0.17 * dragScale;
  const burstSize = cursorSize * 1;

  const startCardX = width - cardSize * 0.45;
  const startCardY = height - cardSize * 0.45;
  const endCardX = width / 2;
  const endCardY = height / 2;

  // Cursor anchor: just below-right of the card centre while dragging.
  const cursorOffset = cardSize * 0.3;

  const dragProgress = ip(ms, [T_appear, T_reach], [0, 1]);
  const cardX = startCardX + (endCardX - startCardX) * dragProgress;
  const cardY = startCardY + (endCardY - startCardY) * dragProgress;

  const cardAppearOpacity = ip(ms, [T_appear, T_appear + 100], [0, 1]);
  const cardDropOpacity = ip(ms, [T_drop, T_dropEnd], [1, 0]);
  const cardOpacity = Math.min(cardAppearOpacity, cardDropOpacity);
  const cardScale = ip(ms, [T_drop, T_dropEnd], [1, 0.85]);

  const overlayOpacity = Math.min(
    ip(ms, [T_appear, T_appear + 200], [0, 1]),
    ip(ms, [T_drop, T_dropEnd], [1, 0])
  );

  const clickOpacity = Math.min(
    ip(ms, [T_appear, T_appear + 100], [0, 1]),
    ip(ms, [T_drop, T_dropEnd], [1, 0])
  );

  const cursorAppearOpacity = ip(ms, [T_appear, T_appear + 100], [0, 1]);
  const cursorExitProgress = ip(ms, [T_dropEnd, T_cursorExitEnd], [0, 1]);
  const cursorBaseX = cardX + cursorOffset;
  const cursorBaseY = cardY + cursorOffset;
  // Exit fully off-frame to the bottom-right (independent of dragScale / aspect).
  const exitTargetX = width + cursorSize;
  const exitTargetY = height + cursorSize;
  const cursorX = cursorBaseX + (exitTargetX - cursorBaseX) * cursorExitProgress;
  const cursorY = cursorBaseY + (exitTargetY - cursorBaseY) * cursorExitProgress;

  const videoOpacity = ip(ms, [T_drop, T_drop + VIDEO_FADE_IN_MS], [0, 1]);
  const videoStartFrame = Math.round((T_drop / 1000) * fps);
  const videoDurationFrames = Math.round((videoDurationMs / 1000) * fps);

  // Sound-effect frame markers. Mouse-click plays 100ms before the drag appears.
  const clickSfxStart = Math.max(0, Math.round(((T_appear - 100) / 1000) * fps));
  const dropSfxStart = Math.round((T_drop / 1000) * fps);

  // Made-from starts fading in at the same moment the drag begins to fade out (T_drop).
  const madeFromOpacity = ip(
    ms,
    [T_drop, T_drop + MADE_FROM_FADE_IN_MS],
    [0, 1],
  );

  return (
    <AbsoluteFill style={{ backgroundColor: "#000", overflow: "hidden" }}>
      {/* Base still image */}
      <AbsoluteFill>
        <Img
          src={resolveAsset(image)}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </AbsoluteFill>

      {/* Sound effects — mouse-click when the drag appears, drag-complete at the drop. */}
      {includeMouseClickSfx && (
        <Sequence from={clickSfxStart}>
          <Audio src={staticFile(SFX_MOUSE_CLICK)} />
        </Sequence>
      )}
      {includeDragCompleteSfx && (
        <Sequence from={dropSfxStart}>
          <Audio src={staticFile(SFX_DRAG_COMPLETE)} />
        </Sequence>
      )}

      {/* Video — Sequence delays it so playback starts at the drop moment. */}
      <Sequence from={videoStartFrame} durationInFrames={videoDurationFrames}>
        <AbsoluteFill style={{ opacity: videoOpacity }}>
          <OffthreadVideo
            src={resolveAsset(video)}
            muted
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        </AbsoluteFill>
      </Sequence>

      {/* "Made from / Still photos" caption — sits BELOW the drop overlay so the overlay
          dim covers it during the drag, then the made-from fades in as the overlay fades out. */}
      {includeMadeFrom && (
        <AbsoluteFill style={{ opacity: madeFromOpacity, pointerEvents: "none" }}>
          <Img
            src={resolveAsset(madeFromAsset)}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        </AbsoluteFill>
      )}

      {/* Drop overlay (full-frame asset). */}
      <AbsoluteFill style={{ opacity: overlayOpacity, pointerEvents: "none" }}>
        <Img
          src={resolveAsset(dropOverlayAsset)}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </AbsoluteFill>

      {/* Dragged image card */}
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <div
          style={{
            position: "absolute",
            left: cardX - cardSize / 2,
            top: cardY - cardSize / 2,
            width: cardSize,
            height: cardSize,
            opacity: cardOpacity,
            transform: `scale(${cardScale})`,
            transformOrigin: "center",
            backgroundColor: "white",
            borderRadius: cardRadius,
            boxShadow:
              "0 12px 32px rgba(0,0,0,0.25), 0 4px 8px rgba(0,0,0,0.15)",
            overflow: "hidden",
          }}
        >
          <Img
            src={resolveAsset(dragImage)}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        </div>
      </AbsoluteFill>

      {/* Click burst (orange ring) anchored to cursor base */}
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <div
          style={{
            position: "absolute",
            left: cursorBaseX - burstSize / 2.8,
            top: cursorBaseY - burstSize / 2.2,
            width: burstSize,
            height: burstSize,
            opacity: clickOpacity,
          }}
        >
          <Img
            src={resolveAsset(clickBurstAsset)}
            style={{ width: "100%", height: "100%", objectFit: "contain" }}
          />
        </div>
      </AbsoluteFill>

      {/* Cursor */}
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <div
          style={{
            position: "absolute",
            left: cursorX,
            top: cursorY,
            width: cursorSize,
            height: cursorSize,
            opacity: cursorAppearOpacity,
          }}
        >
          <Img
            src={resolveAsset(cursorAsset)}
            style={{ width: "100%", height: "100%", objectFit: "contain" }}
          />
        </div>
      </AbsoluteFill>

    </AbsoluteFill>
  );
};
