import { useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import { scaled } from '@/lib/scale';

interface ColourSliderProps {
  /** 0–1 along the track. */
  value: number;
  onChange: (value: number) => void;
  /** The track's CSS gradient, left to right. */
  gradient: string;
  /** The thumb's fill: the color at the thumb. */
  thumbColor: string;
  /** The thumb's diameter; the v2 sheets use the 30 default, the v3 color drawer its 20. */
  thumbSize?: number;
  accessibilityLabel: string;
}

const THUMB = 30;
// The height that takes a touch: 46, which is 44 on screen in a form sheet drawn at 96% (iOS 26). Negative margins
// give the extra back, so the row takes no more room than its track and thumb.
const TOUCH_HEIGHT = 46;
const STEP = 0.05;

/** The hue track's full spectrum, red → yellow → green → cyan → blue → magenta → red. */
export const RAINBOW = 'linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)';

/** A gradient track with a round thumb: drag or tap along it; screen readers step it in 5% increments. */
export function ColourSlider({
  value,
  onChange,
  gradient,
  thumbColor,
  thumbSize = THUMB,
  accessibilityLabel,
}: ColourSliderProps) {
  const [width, setWidth] = useState(0);
  const valueAt = (x: number) => (width > 0 ? Math.min(1, Math.max(0, x / width)) : value);
  const diameter = scaled(thumbSize);
  const pan = usePanGesture({
    minDistance: 0,
    runOnJS: true,
    onActivate: (event) => onChange(valueAt(event.x)),
    onUpdate: (event) => onChange(valueAt(event.x)),
  });
  const step = (direction: 1 | -1) => onChange(Math.min(1, Math.max(0, value + direction * STEP)));
  const rowHeight = Math.max(scaled(THUMB), diameter);
  return (
    <GestureDetector gesture={pan}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event) => step(event.nativeEvent.actionName === 'increment' ? 1 : -1)}
        onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
        style={{ height: TOUCH_HEIGHT, marginVertical: (rowHeight - TOUCH_HEIGHT) / 2 }}
        className="justify-center"
      >
        <View style={{ backgroundImage: gradient }} className="h-6 rounded-full" />
        <View
          pointerEvents="none"
          style={{
            left: value * width - diameter / 2,
            top: (TOUCH_HEIGHT - diameter) / 2,
            width: diameter,
            height: diameter,
            backgroundColor: thumbColor,
          }}
          className="absolute rounded-full border-3 border-on-hue"
        />
      </View>
    </GestureDetector>
  );
}
