import { Platform, useWindowDimensions } from 'react-native';

export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';
  const isWebDesktop = isWeb && width >= 768;
  const isWebWide = isWeb && width >= 1120;
  const isWebUltraWide = isWeb && width >= 1560;

  // Dynamic sidebar width so zooming in/out keeps proportions crisp
  const sidebarWidth = !isWebDesktop
    ? 0
    : width >= 1200
      ? 256
      : width >= 960
        ? 224
        : 196;

  // Available width inside the main rounded desktop panel
  const contentWidth = isWebDesktop ? Math.max(320, width - sidebarWidth - 24) : width;
  const isWebTwoCol = isWebDesktop && contentWidth >= 660;
  const isWebFourCol = isWebDesktop && contentWidth >= 900;

  return {
    width,
    height,
    isWeb,
    isWebDesktop,
    isWebWide,
    isWebUltraWide,
    sidebarWidth,
    contentWidth,
    isWebTwoCol,
    isWebFourCol,
  };
}
