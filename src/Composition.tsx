import React from "react";
import { Pair } from "./Pair";
import { RootProps, msToFrames } from "./schema";

export const DragVideoComposition: React.FC<RootProps> = (props) => {
  return <Pair {...props} />;
};

export const computeDurationInFrames = (props: RootProps) =>
  Math.max(1, msToFrames(props.imageDurationMs + props.videoDurationMs));
