import { useEffect, useState } from 'react';
import { Image, Platform, StyleSheet, View, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';

import type { SpriteFrame } from '@/features/campaign/boss/bossAssets';

interface PixelSpriteProps {
  frames: readonly SpriteFrame[];
  scale?: number;
  fps?: number;
  loop?: boolean;
  flipX?: boolean;
  paused?: boolean;
  style?: StyleProp<ViewStyle>;
  onAnimationEnd?: () => void;
}

const WEB_PIXEL_STYLE =
  Platform.OS === 'web'
    ? ({ imageRendering: 'pixelated' } as unknown as ImageStyle)
    : undefined;

/**
 * Renders multi-frame pixel art by stacking frames and toggling opacity,
 * preventing React Native image flicker when advancing frames.
 */
export function PixelSprite({
  frames,
  scale = 1.5,
  fps = 7,
  loop = true,
  flipX = false,
  paused = false,
  style,
  onAnimationEnd,
}: PixelSpriteProps) {
  const [previousFrames, setPreviousFrames] = useState(frames);
  const [frameIndex, setFrameIndex] = useState(0);
  if (frames !== previousFrames) {
    setPreviousFrames(frames);
    setFrameIndex(0);
  }

  useEffect(() => {
    if (paused || frames.length <= 1) {
      return undefined;
    }

    const intervalMs = Math.max(50, Math.round(1000 / fps));
    const timer = setInterval(() => {
      setFrameIndex((prev) => {
        const next = prev + 1;
        if (next >= frames.length) {
          return loop ? 0 : prev;
        }
        return next;
      });
    }, intervalMs);

    return () => clearInterval(timer);
  }, [frames, fps, loop, paused]);

  useEffect(() => {
    if (!loop && frames.length > 1 && frameIndex === frames.length - 1) {
      const doneTimer = setTimeout(() => {
        onAnimationEnd?.();
      }, Math.max(50, Math.round(1000 / fps)));
      return () => clearTimeout(doneTimer);
    }
    return undefined;
  }, [frameIndex, frames.length, fps, loop, onAnimationEnd]);

  if (frames.length === 0) {
    return null;
  }

  const width = Math.round(Math.max(...frames.map((frame) => frame.width)) * scale);
  const height = Math.round(Math.max(...frames.map((frame) => frame.height)) * scale);

  return (
    <View
      style={[
        styles.container,
        {
          width,
          height,
          transform: flipX ? [{ scaleX: -1 }] : undefined,
        },
        style,
      ]}
    >
      {frames.map((frame, index) => {
        const isVisible = index === frameIndex;
        return (
          <Image
            key={index}
            source={frame.source}
            resizeMode="contain"
            style={[
              styles.frame,
              WEB_PIXEL_STYLE,
              {
                width: Math.round(frame.width * scale),
                height: Math.round(frame.height * scale),
                opacity: isVisible ? 1 : 0,
              },
            ]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  frame: {
    position: 'absolute',
    bottom: 0,
  },
});
