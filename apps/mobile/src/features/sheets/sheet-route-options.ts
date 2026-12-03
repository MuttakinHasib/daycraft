import { glass, type SemanticColor, withOpacity } from '@daycraft/design-tokens';
import type { ColorScheme } from '@daycraft/domain';
import type { NativeStackNavigationOptions } from 'expo-router';
import type { PlatformOSType } from 'react-native';

interface IosSurfaceParams {
  liquidGlass: boolean;
  scheme: ColorScheme;
  surfaceColor: string;
}

export interface SheetRouteOptionsParams {
  platform: PlatformOSType;
  liquidGlass: boolean;
  reduceMotion: boolean;
  scheme: ColorScheme;
  colors: Record<SemanticColor, string>;
}

export interface SheetRouteOptions {
  formSheet: NativeStackNavigationOptions;
  toolbarPicker: NativeStackNavigationOptions;
  datePicker: NativeStackNavigationOptions;
  monthPicker: NativeStackNavigationOptions;
}

const IOS_FORM_SHEET: NativeStackNavigationOptions = {
  presentation: 'formSheet',
  sheetAllowedDetents: [1.0],
  sheetGrabberVisible: false,
};

const IOS_FIT_SHEET: NativeStackNavigationOptions = {
  presentation: 'formSheet',
  sheetAllowedDetents: 'fitToContents',
  sheetGrabberVisible: false,
  // A picker holds wheels, which drag vertically: a swipe down on one must scroll it, not close the sheet.
  gestureEnabled: false,
};

const IOS_SCROLL_EDGE_EFFECTS: NonNullable<NativeStackNavigationOptions['scrollEdgeEffects']> = {
  top: 'soft',
  bottom: 'hidden',
  left: 'hidden',
  right: 'hidden',
};

function iosToolbarHeader(liquidGlass: boolean): NativeStackNavigationOptions {
  if (liquidGlass) {
    return {
      headerShown: true,
      headerTransparent: true,
      headerShadowVisible: false,
      scrollEdgeEffects: IOS_SCROLL_EDGE_EFFECTS,
    };
  }
  return {
    headerShown: true,
    headerTransparent: true,
    headerShadowVisible: false,
    headerBlurEffect: 'systemChromeMaterial',
  };
}

function iosSurface(params: IosSurfaceParams): NativeStackNavigationOptions['contentStyle'] {
  const { liquidGlass, scheme, surfaceColor } = params;
  return {
    backgroundColor: liquidGlass ? withOpacity(surfaceColor, glass.veil[scheme].opacity) : surfaceColor,
  };
}

export function buildSheetRouteOptions(params: SheetRouteOptionsParams): SheetRouteOptions {
  const { platform, liquidGlass, reduceMotion, scheme, colors } = params;

  if (platform !== 'ios') {
    const customModal: NativeStackNavigationOptions = {
      presentation: 'transparentModal',
      headerShown: false,
      animation: reduceMotion ? 'none' : 'fade',
    };
    return {
      formSheet: customModal,
      toolbarPicker: customModal,
      datePicker: customModal,
      monthPicker: customModal,
    };
  }

  const toolbarHeader = iosToolbarHeader(liquidGlass);
  const surfaceStyle = iosSurface({ liquidGlass, scheme, surfaceColor: colors.surface });
  const elevatedStyle = iosSurface({ liquidGlass, scheme, surfaceColor: colors.elevated });

  return {
    formSheet: {
      ...IOS_FORM_SHEET,
      ...toolbarHeader,
      contentStyle: surfaceStyle,
    },
    toolbarPicker: {
      ...IOS_FIT_SHEET,
      ...toolbarHeader,
      contentStyle: elevatedStyle,
    },
    datePicker: {
      ...IOS_FIT_SHEET,
      headerShown: false,
      contentStyle: elevatedStyle,
    },
    monthPicker: {
      ...IOS_FIT_SHEET,
      headerShown: false,
      contentStyle: surfaceStyle,
    },
  };
}
