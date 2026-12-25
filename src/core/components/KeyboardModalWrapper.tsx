import React, { useEffect, useState } from 'react';
import {
  Keyboard,
  Platform,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

interface KeyboardModalWrapperProps {
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * Wraps bottom-sheet or centered Modal backdrops so form inputs stay visible
 * above the soft keyboard on both Android (including edge-to-edge / Expo Go)
 * and iOS without affecting web layout.
 */
export function KeyboardModalWrapper({
  style,
  children,
}: KeyboardModalWrapperProps) {
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (Platform.OS === 'web') return;

    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates?.height ?? 0);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  return (
    <View
      style={[
        style,
        Platform.OS !== 'web' && keyboardHeight > 0
          ? { paddingBottom: keyboardHeight }
          : null,
      ]}
    >
      {children}
    </View>
  );
}
