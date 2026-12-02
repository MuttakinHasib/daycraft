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
  childPicker: NativeStackNavigationOptions;
  monthPicker: NativeStackNavigationOptions;
}

const IOS_BASE_SHEET: NativeStackNavigationOptions = {
  presentation: 'formSheet',
  sheetAllowedDetents: 'fitToContents',
  sheetGrabberVisible: false,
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

  const overlayModal: NativeStackNavigationOptions = {
    presentation: 'transparentModal',
    headerShown: false,
    animation: reduceMotion ? 'none' : 'fade',
  };

  if (platform !== 'ios') {
    return {
      formSheet: overlayModal,
      childPicker: overlayModal,
      monthPicker: overlayModal,
    };
  }

  const toolbarHeader = iosToolbarHeader(liquidGlass);
  const surfaceStyle = iosSurface({ liquidGlass, scheme, surfaceColor: colors.surface });

  return {
    formSheet: {
      ...IOS_BASE_SHEET,
      ...toolbarHeader,
      contentStyle: surfaceStyle,
    },
    childPicker: overlayModal,
    monthPicker: {
      ...IOS_BASE_SHEET,
      headerShown: false,
      contentStyle: surfaceStyle,
    },
  };
}
