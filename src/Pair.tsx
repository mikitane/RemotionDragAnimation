import React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { resolveAsset } from "./schema";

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
  preDragDelayMs: number;
  imageDurationMs: number;
  videoDurationMs: number;
  dropOverlayAsset: string;
  madeFromAsset: string;
  cursorAsset: string;
  clickBurstAsset: string;
};

const DRAG_REACH_AHEAD_MS = 150;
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
  preDragDelayMs,
  imageDurationMs,
  videoDurationMs,
  dropOverlayAsset,
  madeFromAsset,
  cursorAsset,
  clickBurstAsset,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const ms = (frame / fps) * 1000;

  const T_drop = imageDurationMs;
  const T_appear = Math.min(Math.max(0, preDragDelayMs), T_drop);
  const T_reach = Math.max(T_appear, T_drop - DRAG_REACH_AHEAD_MS);
  const T_dropEnd = T_drop + DROP_FADE_MS;
  const T_cursorExitEnd = T_dropEnd + CURSOR_EXIT_MS;
  const T_videoEnd = T_drop + videoDurationMs;
  const T_madeFromFadeOutStart = Math.max(
    T_cursorExitEnd,
    T_videoEnd - MADE_FROM_FADE_OUT_LEAD_MS
  );

  // Geometry — based on shorter side so it scales for 16:9, 9:16 and 1:1.
  const minSide = Math.min(width, height);
  const cardSize = minSide * 0.42;
  const cardRadius = cardSize * 0.1;
  const cursorSize = minSide * 0.17;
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
  const exitDx = minSide * 0.35 * cursorExitProgress;
  const exitDy = minSide * 0.35 * cursorExitProgress;
  const cursorBaseX = cardX + cursorOffset;
  const cursorBaseY = cardY + cursorOffset;
  const cursorX = cursorBaseX + exitDx;
  const cursorY = cursorBaseY + exitDy;

  const videoOpacity = ip(ms, [T_drop, T_drop + VIDEO_FADE_IN_MS], [0, 1]);
  const videoStartFrame = Math.round((T_drop / 1000) * fps);
  const videoDurationFrames = Math.round((videoDurationMs / 1000) * fps);

  const madeFromOpacity = Math.min(
    ip(ms, [T_dropEnd, T_dropEnd + MADE_FROM_FADE_IN_MS], [0, 1]),
    ip(
      ms,
      [T_madeFromFadeOutStart, T_madeFromFadeOutStart + MADE_FROM_FADE_OUT_MS],
      [1, 0]
    )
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

      {/* "Made from / Still photos" caption (full-frame asset) */}
      <AbsoluteFill style={{ opacity: madeFromOpacity, pointerEvents: "none" }}>
        <Img
          src={resolveAsset(madeFromAsset)}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
