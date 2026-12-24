import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../core/theme';

const campusHeroImg = require('../../assets/campus-hero.png');

interface SplashScreenProps {
  onFinish: () => void;
}

export function SplashScreen({ onFinish }: SplashScreenProps) {
  const logoScale = useRef(new Animated.Value(0.6)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const pulseScale = useRef(new Animated.Value(1)).current;
  const pulseOpacity = useRef(new Animated.Value(0.55)).current;
  const textTranslateY = useRef(new Animated.Value(22)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const progressWidth = useRef(new Animated.Value(0)).current;
  const containerOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Pulse loop for outer ring
    const pulseLoop = Animated.loop(
      Animated.parallel([
        Animated.timing(pulseScale, {
          toValue: 1.45,
          duration: 1200,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulseOpacity, {
          toValue: 0,
          duration: 1200,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoop.start();

    // Entrance sequence + progress fill + exit fade
    Animated.sequence([
      Animated.parallel([
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 6,
          tension: 70,
          useNativeDriver: true,
        }),
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 420,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(textTranslateY, {
          toValue: 0,
          duration: 380,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 380,
          useNativeDriver: true,
        }),
        Animated.timing(progressWidth, {
          toValue: 1,
          duration: 1150,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: false,
        }),
      ]),
      Animated.timing(containerOpacity, {
        toValue: 0,
        duration: 280,
        useNativeDriver: true,
      }),
    ]).start(() => {
      pulseLoop.stop();
      onFinish();
    });

    return () => {
      pulseLoop.stop();
    };
  }, [
    containerOpacity,
    logoOpacity,
    logoScale,
    onFinish,
    progressWidth,
    pulseOpacity,
    pulseScale,
    textOpacity,
    textTranslateY,
  ]);

  const barInterpolated = progressWidth.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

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
            <Ionicons name="school" size={42} color="#FFFFFF" />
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

      {/* Bottom Campus Silhouette & Progress Bar */}
      <View style={styles.bottomWrap}>
        <Image
          source={campusHeroImg}
          style={styles.campusPreview}
          resizeMode="contain"
        />
        <View style={styles.progressTrack}>
          <Animated.View
            style={[styles.progressFill, { width: barInterpolated }]}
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
    width: 116,
    height: 116,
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
    width: 92,
    height: 92,
    borderRadius: 28,
    backgroundColor: colors.secondary,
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
    width: '100%',
    height: 5,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.16)',
    overflow: 'hidden',
  },
  progressFill: {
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
