import { Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

const KEY_ENABLED = 'sikd_biometric_enabled';
const KEY_EMAIL = 'sikd_biometric_email';
const KEY_PASSWORD = 'sikd_biometric_password';

export async function isBiometricSupported(): Promise<{
  supported: boolean;
  reason?: string;
}> {
  if (Platform.OS === 'web') {
    return {
      supported: false,
      reason: 'Login biometrik hanya tersedia di perangkat Android / iOS.',
    };
  }

  const hasHardware = await LocalAuthentication.hasHardwareAsync();
  if (!hasHardware) {
    return {
      supported: false,
      reason: 'Perangkat ini tidak memiliki sensor sidik jari / wajah.',
    };
  }

  const isEnrolled = await LocalAuthentication.isEnrolledAsync();
  if (!isEnrolled) {
    return {
      supported: false,
      reason:
        'Sidik jari / Face ID belum didaftarkan di pengaturan keamanan HP Anda.',
    };
  }

  return { supported: true };
}

export async function getBiometricEnabled(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const val = await SecureStore.getItemAsync(KEY_ENABLED);
    return val === 'true';
  } catch {
    return false;
  }
}

export async function getBiometricCredentials(): Promise<{
  email: string;
  password: string;
} | null> {
  if (Platform.OS === 'web') return null;
  try {
    const enabled = await getBiometricEnabled();
    if (!enabled) return null;
    const email = await SecureStore.getItemAsync(KEY_EMAIL);
    const password = await SecureStore.getItemAsync(KEY_PASSWORD);
    if (!email || !password) return null;
    return { email, password };
  } catch {
    return null;
  }
}

export async function saveBiometricCredentials(
  email: string,
  password: string
): Promise<void> {
  if (Platform.OS === 'web') return;
  await SecureStore.setItemAsync(KEY_EMAIL, email.trim());
  await SecureStore.setItemAsync(KEY_PASSWORD, password);
  await SecureStore.setItemAsync(KEY_ENABLED, 'true');
}

export async function disableBiometricCredentials(): Promise<void> {
  if (Platform.OS === 'web') return;
  await SecureStore.deleteItemAsync(KEY_PASSWORD);
  await SecureStore.setItemAsync(KEY_ENABLED, 'false');
}

export async function promptBiometricAuth(
  promptMessage = 'Verifikasi Biometrik SIKD Mobile'
): Promise<{ success: boolean; error?: string }> {
  const check = await isBiometricSupported();
  if (!check.supported) {
    return { success: false, error: check.reason };
  }

  const result = await LocalAuthentication.authenticateAsync({
    promptMessage,
    cancelLabel: 'Batal',
    fallbackLabel: 'Gunakan PIN Perangkat',
    disableDeviceFallback: false,
  });

  if (!result.success) {
    return {
      success: false,
      error:
        result.error === 'user_cancel'
          ? 'Verifikasi biometrik dibatalkan.'
          : 'Verifikasi biometrik gagal.',
    };
  }

  return { success: true };
}
