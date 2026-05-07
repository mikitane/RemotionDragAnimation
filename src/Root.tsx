import React from "react";
import { Composition } from "remotion";
import {
  DragVideoComposition,
  computeDurationInFrames,
} from "./Composition";
import { FPS, RootSchema, defaultRootProps } from "./schema";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="DragVideo-16x9"
        component={DragVideoComposition}
        schema={RootSchema}
        defaultProps={defaultRootProps}
        fps={FPS}
        width={1920}
        height={1080}
        durationInFrames={1}
        calculateMetadata={({ props }: { props: typeof defaultRootProps }) => ({
          durationInFrames: computeDurationInFrames(props),
        })}
      />
      <Composition
        id="DragVideo-9x16"
        component={DragVideoComposition}
        schema={RootSchema}
        defaultProps={defaultRootProps}
        fps={FPS}
        width={1080}
        height={1920}
        durationInFrames={1}
        calculateMetadata={({ props }: { props: typeof defaultRootProps }) => ({
          durationInFrames: computeDurationInFrames(props),
        })}
      />
      <Composition
        id="DragVideo-1x1"
        component={DragVideoComposition}
        schema={RootSchema}
        defaultProps={defaultRootProps}
        fps={FPS}
        width={1080}
        height={1080}
        durationInFrames={1}
        calculateMetadata={({ props }: { props: typeof defaultRootProps }) => ({
          durationInFrames: computeDurationInFrames(props),
        })}
      />
    </>
  );
};
