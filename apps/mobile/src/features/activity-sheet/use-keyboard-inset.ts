import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  Dimensions,
  Keyboard,
  Platform,
  TextInput,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type LayoutChangeEvent,
  type ScrollView,
} from 'react-native';

// The room kept between the focused field and the keyboard.
const FIELD_GAP = 16;

/** How much of the screen's bottom the keyboard covers, read from the keyboard's own frame. */
const coveredBy = (keyboardTop: number): number => Math.max(Dimensions.get('screen').height - keyboardTop, 0);

/**
 * Replaces `automaticallyAdjustKeyboardInsets`, which mid slide-in scrolled the sheet's content out of view.
 * This uses the keyboard's height and the field's place in the content, so sheet position is irrelevant. The inset
 * is iOS only; `keyboardOpen` is reported on both platforms.
 */
export function useKeyboardInset() {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const offset = useRef(0);
  const viewHeight = useRef(0);
  // `Keyboard.metrics()` fills in only after the keyboard opens, too late for the scroll.
  const covering = useRef(0);
  // A keyboard already up when the sheet opens sends no new frame, so start from it.
  const [keyboardHeight, setKeyboardHeight] = useState(() => {
    const shown = Platform.OS === 'ios' ? Keyboard.metrics() : undefined;
    return shown ? coveredBy(shown.screenY) : 0;
  });

  // Android reports no frame to inset by, only that the keyboard has shown or hidden.
  const [androidKeyboardOpen, setAndroidKeyboardOpen] = useState(
    () => Platform.OS === 'android' && Keyboard.isVisible(),
  );
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const subscriptions = [
      Keyboard.addListener('keyboardDidShow', () => setAndroidKeyboardOpen(true)),
      Keyboard.addListener('keyboardDidHide', () => setAndroidKeyboardOpen(false)),
    ];
    return () => subscriptions.forEach((subscription) => subscription.remove());
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const shown = Keyboard.metrics();
    covering.current = shown ? coveredBy(shown.screenY) : 0;
    const subscription = Keyboard.addListener('keyboardWillChangeFrame', (event) => {
      covering.current = coveredBy(event.endCoordinates.screenY);
      // The keyboard fires this repeatedly during an interactive drag; skipping equal heights keeps
      // the (memoized) sheet from re-rendering per frame of that drag.
      setKeyboardHeight((current) => {
        const next = covering.current;
        return current === next ? current : next;
      });
    });
    return () => subscription.remove();
  }, []);

  /** Scrolls just far enough to show the focused field above the keyboard; never scrolls back up. */
  const revealFocusedField = useCallback(() => {
    // After the frame that applies the new inset or layout.
    requestAnimationFrame(() => {
      const field = TextInput.State.currentlyFocusedInput();
      const content = scrollRef.current?.getInnerViewRef();
      if (!covering.current || !field || !content) return;
      field.measureLayout(content, (_left, top, _width, height) => {
        const target = top + height + FIELD_GAP - (viewHeight.current - covering.current);
        if (target > offset.current) scrollRef.current?.scrollTo({ y: target, animated: true });
      });
    });
  }, []);

  useEffect(() => {
    if (keyboardHeight > 0) revealFocusedField();
  }, [keyboardHeight, revealFocusedField]);

  return {
    scrollRef,
    keyboardHeight,
    keyboardOpen: keyboardHeight > 0 || androidKeyboardOpen,
    revealFocusedField,
    // Tracks the offset for reveal math; `noteOffset` is its form for `runOnJS` from a scroll worklet.
    noteOffset: (contentOffsetY: number) => {
      offset.current = contentOffsetY;
    },
    handleScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      offset.current = event.nativeEvent.contentOffset.y;
    },
    handleLayout: (event: LayoutChangeEvent) => {
      viewHeight.current = event.nativeEvent.layout.height;
    },
  };
}
