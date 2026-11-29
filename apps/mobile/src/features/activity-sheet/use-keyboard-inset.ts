import { useEffect, useRef, useState, type ComponentRef } from 'react';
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
 * Keyboard handling for the scroll of a sheet anchored to the screen's bottom, on iOS. It replaces
 * `automaticallyAdjustKeyboardInsets`, which measures where the scroll view is when the keyboard
 * arrives: with the sheet still sliding in, that is below the screen, so it scrolled all the content out
 * of sight. Here the inset is the keyboard's height alone, and a covered field is found by its place
 * inside the content, so neither depends on where the sheet is. Android resizes the window itself.
 */
export function useKeyboardInset() {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const offset = useRef(0);
  const viewHeight = useRef(0);
  // The latest frame the keyboard announced. `Keyboard.metrics()` is only filled in once it has
  // finished opening, too late for the scroll that goes with it.
  const covering = useRef(0);
  // A keyboard already up when the sheet opens sends no new frame, so start from it.
  const [keyboardHeight, setKeyboardHeight] = useState(() => {
    const shown = Platform.OS === 'ios' ? Keyboard.metrics() : undefined;
    return shown ? coveredBy(shown.screenY) : 0;
  });

  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const shown = Keyboard.metrics();
    covering.current = shown ? coveredBy(shown.screenY) : 0;
    const subscription = Keyboard.addListener('keyboardWillChangeFrame', (event) => {
      covering.current = coveredBy(event.endCoordinates.screenY);
      setKeyboardHeight(covering.current);
    });
    return () => subscription.remove();
  }, []);

  /** Scrolls just far enough to show the focused field above the keyboard; never scrolls back up. */
  const revealFocusedField = () => {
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
  };

  useEffect(() => {
    if (keyboardHeight > 0) revealFocusedField();
    // Runs when the keyboard's height changes; the function only reads refs.
  }, [keyboardHeight]);

  return {
    scrollRef,
    keyboardHeight,
    revealFocusedField,
    handleScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      offset.current = event.nativeEvent.contentOffset.y;
    },
    handleLayout: (event: LayoutChangeEvent) => {
      viewHeight.current = event.nativeEvent.layout.height;
    },
  };
}
