import { Stack, useNavigation, usePreventRemove, useRoute } from 'expo-router';
import { StackActions, useHeaderHeight } from 'expo-router/react-navigation';
import { useEffect, useRef } from 'react';
import { Keyboard, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MENU_SYMBOLS } from '@/components/display/sf-symbols';
import { useThemeColors } from '@/theme/app-theme';

import { confirmDiscard } from './discard';
import type { FormSheetProps } from './form-sheet-types';

const NOOP_FOCUS = () => {};

export function FormSheet(props: FormSheetProps) {
  const { title, moreMenu, onConfirm, confirmDisabled = false, confirmLabel } = props;
  const { dirty, discardMenu, leaving, onLeave, children } = props;
  const colors = useThemeColors();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { key: routeKey } = useRoute();

  const blockedRemoval = useRef<(() => void) | null>(null);
  usePreventRemove(dirty && !leaving, ({ repeat }) =>
    confirmDiscard(() => {
      blockedRemoval.current = repeat;
      onLeave();
    }),
  );

  useEffect(() => {
    if (!leaving) return;
    Keyboard.dismiss();
    const state = navigation.getState();
    if (!state?.routes.some((route) => route.key === routeKey)) return;
    if (blockedRemoval.current) {
      blockedRemoval.current();
      return;
    }
    navigation.dispatch({ ...StackActions.pop(), source: routeKey, target: state.key });
  }, [leaving, navigation, routeKey]);

  const regularItems = moreMenu?.items.filter((item) => !item.destructive) ?? [];
  const destructiveItems = moreMenu?.items.filter((item) => item.destructive) ?? [];

  return (
    <>
      <ScrollView
        pointerEvents={leaving ? 'none' : 'auto'}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentContainerClassName="gap-4 px-page"
        contentContainerStyle={{
          paddingTop: headerHeight + 4,
          paddingBottom: Math.max(insets.bottom, 16),
        }}
        scrollIndicatorInsets={{ top: headerHeight }}
      >
        {children(NOOP_FOCUS)}
      </ScrollView>
      <Stack.Title>{title}</Stack.Title>
      <Stack.Toolbar placement="left">
        {dirty ? (
          <Stack.Toolbar.Menu icon="xmark" title={discardMenu.title} accessibilityLabel="Close">
            <Stack.Toolbar.Label>Close</Stack.Toolbar.Label>
            <Stack.Toolbar.MenuAction icon="trash" destructive onPress={onLeave}>
              {discardMenu.action}
            </Stack.Toolbar.MenuAction>
          </Stack.Toolbar.Menu>
        ) : (
          <Stack.Toolbar.Button icon="xmark" accessibilityLabel="Close" onPress={onLeave}>
            Close
          </Stack.Toolbar.Button>
        )}
      </Stack.Toolbar>
      <Stack.Toolbar placement="right">
        {moreMenu ? (
          <Stack.Toolbar.Menu icon="ellipsis" title={moreMenu.title} accessibilityLabel="More">
            <Stack.Toolbar.Label>More</Stack.Toolbar.Label>
            {regularItems.map((item) => (
              <Stack.Toolbar.MenuAction
                key={item.label}
                icon={MENU_SYMBOLS[item.icon]}
                disabled={item.disabled}
                subtitle={item.subtitle}
                onPress={item.onPress}
              >
                {item.label}
              </Stack.Toolbar.MenuAction>
            ))}
            {regularItems.length > 0 && destructiveItems.length > 0 ? (
              <Stack.Toolbar.Menu inline>
                {destructiveItems.map((item) => (
                  <Stack.Toolbar.MenuAction
                    key={item.label}
                    icon={MENU_SYMBOLS[item.icon]}
                    disabled={item.disabled}
                    destructive
                    subtitle={item.subtitle}
                    onPress={item.onPress}
                  >
                    {item.label}
                  </Stack.Toolbar.MenuAction>
                ))}
              </Stack.Toolbar.Menu>
            ) : (
              destructiveItems.map((item) => (
                <Stack.Toolbar.MenuAction
                  key={item.label}
                  icon={MENU_SYMBOLS[item.icon]}
                  disabled={item.disabled}
                  destructive
                  subtitle={item.subtitle}
                  onPress={item.onPress}
                >
                  {item.label}
                </Stack.Toolbar.MenuAction>
              ))
            )}
          </Stack.Toolbar.Menu>
        ) : null}
        <Stack.Toolbar.Button
          icon="checkmark"
          variant="prominent"
          tintColor={colors.accent}
          separateBackground
          disabled={confirmDisabled}
          hidden={!onConfirm}
          accessibilityLabel={confirmLabel}
          onPress={onConfirm}
        >
          {confirmLabel}
        </Stack.Toolbar.Button>
      </Stack.Toolbar>
    </>
  );
}
