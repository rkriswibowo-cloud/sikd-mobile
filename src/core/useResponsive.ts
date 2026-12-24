import { Platform, useWindowDimensions } from 'react-native';

export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';
  const isWebDesktop = isWeb && width >= 768;
  const isWebWide = isWeb && width >= 1120;

  return {
    width,
    height,
    isWeb,
    isWebDesktop,
    isWebWide,
  };
}
