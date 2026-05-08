import React from "react";
import { Composition } from "remotion";
import {
  DragVideoComposition,
  computeDurationInFrames,
} from "./Composition";
import { FPS, RootProps, RootSchema, defaultRootPropsFor } from "./schema";

const calc = ({ props }: { props: RootProps }) => ({
  durationInFrames: computeDurationInFrames(props),
});

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="DragVideo-16x9"
        component={DragVideoComposition}
        schema={RootSchema}
        defaultProps={defaultRootPropsFor("16x9")}
        fps={FPS}
        width={1920}
        height={1080}
        durationInFrames={1}
        calculateMetadata={calc}
      />
      <Composition
        id="DragVideo-9x16"
        component={DragVideoComposition}
        schema={RootSchema}
        defaultProps={defaultRootPropsFor("9x16")}
        fps={FPS}
        width={1080}
        height={1920}
        durationInFrames={1}
        calculateMetadata={calc}
      />
      <Composition
        id="DragVideo-1x1"
        component={DragVideoComposition}
        schema={RootSchema}
        defaultProps={defaultRootPropsFor("1x1")}
        fps={FPS}
        width={1080}
        height={1080}
        durationInFrames={1}
        calculateMetadata={calc}
      />
    </>
  );
};
