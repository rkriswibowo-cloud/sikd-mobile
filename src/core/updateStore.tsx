import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Updates from 'expo-updates';
import { colors, radius, spacing } from './theme';
import { useToast } from './toastStore';

interface AppUpdateContextValue {
  isChecking: boolean;
  isUpdating: boolean;
  updateAvailable: boolean;
  checkForUpdates: (manual?: boolean) => Promise<void>;
}

const AppUpdateContext = createContext<AppUpdateContextValue>({
  isChecking: false,
  isUpdating: false,
  updateAvailable: false,
  checkForUpdates: async () => {},
});

export function useAppUpdate() {
  return useContext(AppUpdateContext);
}

export function AppUpdateProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { showToast } = useToast();
  const [isChecking, setIsChecking] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [updateStage, setUpdateStage] = useState<string>(
    'Mengunduh pembaruan modul...'
  );

  const spinAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0.92)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!isUpdating) {
      spinAnim.setValue(0);
      pulseAnim.setValue(0.92);
      progressAnim.setValue(0);
      return;
    }

    const spinLoop = Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 1100,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.06,
          duration: 600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.94,
          duration: 600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    Animated.timing(progressAnim, {
      toValue: 0.85,
      duration: 1800,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();

    spinLoop.start();
    pulseLoop.start();

    return () => {
      spinLoop.stop();
      pulseLoop.stop();
    };
  }, [isUpdating, spinAnim, pulseAnim, progressAnim]);

  const checkForUpdates = useCallback(
    async (manual = true) => {
      if (isChecking || isUpdating) return;

      if (Platform.OS === 'web') {
        if (manual) {
          showToast(
            'Versi Web selalu terhubung ke rilis terbaru. Muat ulang browser jika perlu.',
            'info'
          );
        }
        return;
      }

      if (!Updates.isEnabled) {
        if (manual) {
          showToast(
            'Mode Uji (Expo Go): Cek & update OTA otomatis aktif saat menggunakan APK ter-compile.',
            'info'
          );
        }
        return;
      }

      setIsChecking(true);
      try {
        const result = await Updates.checkForUpdateAsync();
        if (result.isAvailable) {
          setUpdateAvailable(true);
          setModalVisible(true);
        } else if (manual) {
          setUpdateAvailable(false);
          showToast('Aplikasi sudah menggunakan versi terbaru.', 'success');
        }
      } catch {
        if (manual) {
          showToast(
            'Gagal memeriksa pembaruan. Pastikan koneksi internet aktif.',
            'error'
          );
        }
      } finally {
        setIsChecking(false);
      }
    },
    [isChecking, isUpdating, showToast]
  );

  // Otomatis cek pembaruan saat APK dibuka
  useEffect(() => {
    if (Platform.OS !== 'web' && Updates.isEnabled) {
      const timer = setTimeout(() => {
        checkForUpdates(false);
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [checkForUpdates]);

  const handleApplyUpdate = async () => {
    if (isUpdating) return;
    setIsUpdating(true);
    setUpdateStage('Mengunduh pembaruan modul...');

    try {
      await Updates.fetchUpdateAsync();
      setUpdateStage('Menerapkan & memuat ulang aplikasi...');
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 450,
        useNativeDriver: false,
      }).start();

      await new Promise((resolve) => setTimeout(resolve, 900));
      await Updates.reloadAsync();
    } catch {
      setIsUpdating(false);
      setModalVisible(false);
      showToast(
        'Gagal mengunduh pembaruan. Silakan coba beberapa saat lagi.',
        'error'
      );
    }
  };

  const spinInterpolate = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['8%', '100%'],
  });

  return (
    <AppUpdateContext.Provider
      value={{ isChecking, isUpdating, updateAvailable, checkForUpdates }}
    >
      {children}

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!isUpdating) setModalVisible(false);
        }}
      >
        <View style={styles.backdrop}>
          <View style={styles.card}>
            {isUpdating ? (
              <View style={styles.updatingWrap}>
                <Animated.View
                  style={[
                    styles.spinnerOuter,
                    { transform: [{ scale: pulseAnim }] },
                  ]}
                >
                  <Animated.View
                    style={[
                      styles.spinnerRing,
                      { transform: [{ rotate: spinInterpolate }] },
                    ]}
                  />
                  <View style={styles.spinnerInner}>
                    <Ionicons
                      name="cloud-download-outline"
                      size={28}
                      color={colors.primary}
                    />
                  </View>
                </Animated.View>

                <Text style={styles.title}>Memperbarui Aplikasi</Text>
                <Text style={styles.subtitle}>{updateStage}</Text>

                <View style={styles.progressTrack}>
                  <Animated.View
                    style={[styles.progressFill, { width: progressWidth }]}
                  />
                </View>

                <Text style={styles.hintText}>
                  Mohon tunggu sebentar, aplikasi akan dimuat ulang otomatis.
                </Text>
              </View>
            ) : (
              <View style={styles.promptWrap}>
                <View style={styles.iconBadge}>
                  <Ionicons
                    name="sparkles-outline"
                    size={30}
                    color={colors.secondary}
                  />
                </View>

                <Text style={styles.title}>Pembaruan Tersedia</Text>
                <Text style={styles.subtitle}>
                  Ada pembaruan modul/fitur terbaru untuk SIKD Mobile. Anda dapat
                  langsung memperbarui sekarang tanpa perlu compile atau install
                  ulang APK.
                </Text>

                <View style={styles.btnRow}>
                  <TouchableOpacity
                    style={styles.laterBtn}
                    onPress={() => setModalVisible(false)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.laterBtnText}>Nanti Saja</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.updateBtn}
                    onPress={handleApplyUpdate}
                    activeOpacity={0.85}
                  >
                    <Ionicons
                      name="refresh-circle-outline"
                      size={18}
                      color="#FFFFFF"
                    />
                    <Text style={styles.updateBtnText}>Update Sekarang</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </AppUpdateContext.Provider>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 22, 51, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  promptWrap: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  updatingWrap: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  iconBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.secondaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  spinnerOuter: {
    width: 84,
    height: 84,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  spinnerRing: {
    position: 'absolute',
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 4,
    borderColor: colors.primaryLight,
    borderTopColor: colors.secondary,
    borderRightColor: colors.primary,
  },
  spinnerInner: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  progressTrack: {
    width: '100%',
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.full,
    backgroundColor: colors.secondary,
  },
  hintText: {
    fontSize: 11,
    color: colors.textMuted,
    textAlign: 'center',
  },
  btnRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
    width: '100%',
  },
  laterBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  laterBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  updateBtn: {
    flex: 1.3,
    flexDirection: 'row',
    gap: spacing.xs,
    paddingVertical: 12,
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  updateBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
