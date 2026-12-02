import type { SemanticColor } from '@daycraft/design-tokens';
import type { NativeStackNavigationOptions } from 'expo-router';
import type { PlatformOSType } from 'react-native';

export interface SheetRouteOptionsParams {
  platform: PlatformOSType;
  liquidGlass: boolean;
  reduceMotion: boolean;
  colors: Record<SemanticColor, string>;
}

export interface SheetRouteOptions {
  formSheet: NativeStackNavigationOptions;
  toolbarPicker: NativeStackNavigationOptions;
  datePicker: NativeStackNavigationOptions;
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

function iosSurface(liquidGlass: boolean, fallbackColor: string): NativeStackNavigationOptions['contentStyle'] {
  return { backgroundColor: liquidGlass ? 'transparent' : fallbackColor };
}

export function buildSheetRouteOptions(params: SheetRouteOptionsParams): SheetRouteOptions {
  const { platform, liquidGlass, reduceMotion, colors } = params;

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
  return {
    formSheet: {
      ...IOS_BASE_SHEET,
      ...toolbarHeader,
      contentStyle: iosSurface(liquidGlass, colors.surface),
    },
    toolbarPicker: {
      ...IOS_BASE_SHEET,
      ...toolbarHeader,
      contentStyle: iosSurface(liquidGlass, colors.elevated),
    },
    datePicker: {
      ...IOS_BASE_SHEET,
      headerShown: false,
      contentStyle: iosSurface(liquidGlass, colors.elevated),
    },
    monthPicker: {
      ...IOS_BASE_SHEET,
      headerShown: false,
      contentStyle: iosSurface(liquidGlass, colors.surface),
    },
  };
}
