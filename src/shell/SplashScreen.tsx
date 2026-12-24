import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../core/theme';

const campusHeroImg = require('../../assets/campus-hero.png');
const logoImg = require('../../assets/logo.png');
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

interface SplashScreenProps {
  onFinish: () => void;
}

export function SplashScreen({ onFinish }: SplashScreenProps) {
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const logoScale = useRef(new Animated.Value(0.55)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const pulseScale = useRef(new Animated.Value(0.95)).current;
  const pulseOpacity = useRef(new Animated.Value(0.65)).current;
  const textTranslateY = useRef(new Animated.Value(24)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const progressScale = useRef(new Animated.Value(0)).current;
  const containerOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      onFinishRef.current();
    };

    // Pulse loop for outer ring
    const pulseLoop = Animated.loop(
      Animated.parallel([
        Animated.timing(pulseScale, {
          toValue: 1.5,
          duration: 1100,
          easing: Easing.out(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(pulseOpacity, {
          toValue: 0,
          duration: 1100,
          easing: Easing.out(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    pulseLoop.start();

    // Entrance sequence + progress fill + exit fade (all consistent driver)
    const sequence = Animated.sequence([
      Animated.parallel([
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 5,
          tension: 65,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 450,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
      Animated.parallel([
        Animated.timing(textTranslateY, {
          toValue: 0,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 420,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(progressScale, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
      Animated.delay(250),
      Animated.timing(containerOpacity, {
        toValue: 0,
        duration: 320,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]);

    sequence.start(() => {
      pulseLoop.stop();
      done();
    });

    // Fallback safety timer in case an animation callback is skipped
    const fallbackTimer = setTimeout(() => {
      pulseLoop.stop();
      done();
    }, 3400);

    return () => {
      clearTimeout(fallbackTimer);
      pulseLoop.stop();
      sequence.stop();
    };
  }, [
    containerOpacity,
    logoOpacity,
    logoScale,
    progressScale,
    pulseOpacity,
    pulseScale,
    textOpacity,
    textTranslateY,
  ]);

  return (
    <Animated.View style={[styles.root, { opacity: containerOpacity }]}>
      <View style={styles.bgAccentTop} />
      <View style={styles.bgAccentBottom} />

      <View style={styles.centerWrap}>
        {/* Animated Emblem */}
        <View style={styles.emblemOuter}>
          <Animated.View
            style={[
              styles.pulseRing,
              {
                opacity: pulseOpacity,
                transform: [{ scale: pulseScale }],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.emblemBox,
              {
                opacity: logoOpacity,
                transform: [{ scale: logoScale }],
              },
            ]}
          >
            <Image
              source={logoImg}
              style={{ width: 64, height: 64 }}
              resizeMode="contain"
            />
          </Animated.View>
        </View>

        {/* Animated Titles */}
        <Animated.View
          style={[
            styles.titleBlock,
            {
              opacity: textOpacity,
              transform: [{ translateY: textTranslateY }],
            },
          ]}
        >
          <Text style={styles.brandTitle}>
            SIKD <Text style={styles.brandAccent}>Mobile</Text>
          </Text>
          <Text style={styles.brandSubtitle}>
            Sistem Informasi Kinerja Dekan
          </Text>
          <View style={styles.univPill}>
            <View style={styles.univDot} />
            <Text style={styles.univText}>Universitas Anwar Medika</Text>
          </View>
        </Animated.View>
      </View>

      {/* Bottom Campus Silhouette & Animated Progress Bar */}
      <View style={styles.bottomWrap}>
        <Image
          source={campusHeroImg}
          style={styles.campusPreview}
          resizeMode="contain"
        />
        <View style={styles.progressTrack}>
          <Animated.View
            style={[
              styles.progressFill,
              {
                transform: [
                  {
                    translateX: progressScale.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-140, 0],
                    }),
                  },
                  { scaleX: progressScale },
                ],
              },
            ]}
          />
        </View>
        <Text style={styles.loadingHint}>Menyiapkan Portal Dekanat...</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.primary,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: spacing.xl,
    overflow: 'hidden',
  },
  bgAccentTop: {
    position: 'absolute',
    top: -80,
    right: -80,
    width: 260,
    height: 260,
    borderRadius: 64,
    backgroundColor: colors.secondary,
    opacity: 0.85,
    transform: [{ rotate: '28deg' }],
  },
  bgAccentBottom: {
    position: 'absolute',
    bottom: -90,
    left: -80,
    width: 260,
    height: 260,
    borderRadius: 64,
    backgroundColor: colors.primaryBright,
    opacity: 0.8,
    transform: [{ rotate: '22deg' }],
  },
  centerWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  emblemOuter: {
    width: 120,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    width: 96,
    height: 96,
    borderRadius: 30,
    borderWidth: 2.5,
    borderColor: colors.secondary,
  },
  emblemBox: {
    width: 94,
    height: 94,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.secondary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 10,
  },
  titleBlock: {
    alignItems: 'center',
    gap: 6,
  },
  brandTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  brandAccent: {
    color: colors.secondary,
  },
  brandSubtitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#CBD5E1',
  },
  univPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  univDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.secondary,
  },
  univText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  bottomWrap: {
    width: '100%',
    maxWidth: 280,
    alignItems: 'center',
    gap: 10,
  },
  campusPreview: {
    width: 220,
    height: 82,
    opacity: 0.92,
  },
  progressTrack: {
    width: 280,
    height: 5,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.16)',
    overflow: 'hidden',
  },
  progressFill: {
    width: '100%',
    height: '100%',
    borderRadius: radius.full,
    backgroundColor: colors.secondary,
  },
  loadingHint: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94A3B8',
  },
});
