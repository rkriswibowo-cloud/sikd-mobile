import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../core/authStore';
import { colors, radius, spacing } from '../core/theme';

export function LoginScreen() {
  const { login, signup, resetPassword, enterDemoMode } = useAuth();

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async () => {
    setErrorMsg(null);
    if (!email.trim() || !password) {
      setErrorMsg('Email dan password wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await signup(email, password);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Terjadi kesalahan.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      Alert.alert(
        'Reset Password',
        'Masukkan alamat email Anda terlebih dahulu pada kolom Email.'
      );
      return;
    }
    try {
      await resetPassword(email);
      Alert.alert(
        'Email Terkirim',
        `Tautan reset password telah dikirim ke ${email.trim()}.`
      );
    } catch (err) {
      Alert.alert(
        'Gagal',
        err instanceof Error ? err.message : 'Tidak dapat mengirim email reset.'
      );
    }
  };

  return (
    <View style={styles.root}>
      {/* Geometric Diagonal Background Accents */}
      <View style={styles.bgAccentTopRight} />
      <View style={styles.bgAccentBottomLeft} />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Top Centered Title */}
          <View style={styles.headerWrap}>
            <Text style={styles.topTitle}>
              {mode === 'login' ? 'Login' : 'Daftar'}
            </Text>
            <Text style={styles.topSubtitle}>
              SIKD Mobile • Sistem Informasi Kinerja Dekan
            </Text>
          </View>

          {/* Main Angled White Card */}
          <View style={styles.card}>
            {/* Top-right diagonal orange ribbon accent */}
            <View style={styles.cardDiagonalTop} />

            <Text style={styles.greeting}>
              {mode === 'login' ? 'Hello!' : 'Buat Akun'}
            </Text>
            <Text style={styles.greetingSub}>
              {mode === 'login'
                ? 'Masuk dengan akun Dekanat Anda'
                : 'Daftarkan email untuk akses SIKD'}
            </Text>

            {errorMsg ? (
              <View style={styles.errorBox}>
                <Ionicons
                  name="alert-circle-outline"
                  size={16}
                  color={colors.danger}
                />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            {/* Email Input */}
            <View style={styles.inputGroup}>
              <Ionicons
                name="mail-outline"
                size={18}
                color={colors.primaryMuted}
              />
              <TextInput
                placeholder="Email"
                placeholderTextColor={colors.textMuted}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                style={styles.input}
              />
            </View>

            {/* Password Input */}
            <View style={styles.inputGroup}>
              <Ionicons
                name="lock-closed-outline"
                size={18}
                color={colors.primaryMuted}
              />
              <TextInput
                placeholder="Password"
                placeholderTextColor={colors.textMuted}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                style={styles.input}
              />
              <TouchableOpacity onPress={() => setShowPassword((v) => !v)}>
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color={colors.textMuted}
                />
              </TouchableOpacity>
            </View>

            {mode === 'login' ? (
              <TouchableOpacity
                onPress={handleForgotPassword}
                style={styles.forgotWrap}
              >
                <Text style={styles.forgotText}>Lupa Password?</Text>
              </TouchableOpacity>
            ) : null}

            {/* Bottom-left Royal King Orange Arrow CTA */}
            <View style={styles.cardBottomRow}>
              <TouchableOpacity
                style={styles.arrowBtn}
                onPress={handleSubmit}
                disabled={submitting}
                activeOpacity={0.85}
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Ionicons name="arrow-forward" size={24} color="#FFFFFF" />
                )}
              </TouchableOpacity>

              <Text style={styles.submitHint}>
                {mode === 'login' ? 'Masuk Sekarang' : 'Daftar Akun'}
              </Text>
            </View>
          </View>

          {/* Bottom Toggle & Demo Access */}
          <View style={styles.footerWrap}>
            <TouchableOpacity
              onPress={() => {
                setErrorMsg(null);
                setMode((m) => (m === 'login' ? 'signup' : 'login'));
              }}
            >
              <Text style={styles.switchText}>
                {mode === 'login' ? 'Pengguna Baru? ' : 'Sudah punya akun? '}
                <Text style={styles.switchTextBold}>
                  {mode === 'login' ? 'Daftar' : 'Login'}
                </Text>
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={enterDemoMode}
              style={styles.demoBtn}
              activeOpacity={0.75}
            >
              <Text style={styles.demoBtnText}>Masuk Mode Preview (Demo)</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.primary, // Blue Navy
    overflow: 'hidden',
  },
  bgAccentTopRight: {
    position: 'absolute',
    top: -60,
    right: -70,
    width: 240,
    height: 240,
    borderRadius: 48,
    backgroundColor: colors.secondary, // Royal King Orange
    opacity: 0.9,
    transform: [{ rotate: '28deg' }],
  },
  bgAccentBottomLeft: {
    position: 'absolute',
    bottom: -80,
    left: -80,
    width: 250,
    height: 250,
    borderRadius: 56,
    backgroundColor: colors.primaryBright,
    opacity: 0.85,
    transform: [{ rotate: '24deg' }],
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: 40,
    gap: spacing.xl,
  },
  headerWrap: {
    alignItems: 'center',
    gap: 4,
  },
  topTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  topSubtitle: {
    fontSize: 12,
    color: '#CBD5E1',
    fontWeight: '600',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: spacing.xl,
    paddingTop: 28,
    paddingBottom: 24,
    gap: spacing.md,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  cardDiagonalTop: {
    position: 'absolute',
    top: -28,
    right: -28,
    width: 96,
    height: 96,
    borderRadius: 20,
    backgroundColor: colors.secondary,
    opacity: 0.16,
    transform: [{ rotate: '25deg' }],
  },
  greeting: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.primary,
  },
  greetingSub: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: -6,
    marginBottom: 4,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.dangerBg,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.sm,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: colors.danger,
  },
  inputGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderBottomWidth: 1.5,
    borderBottomColor: colors.border,
    paddingVertical: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  forgotWrap: {
    alignSelf: 'flex-start',
    paddingVertical: 2,
  },
  forgotText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  cardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  arrowBtn: {
    width: 68,
    height: 52,
    borderRadius: 18,
    backgroundColor: colors.secondary, // Royal King Orange
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.secondary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 5,
  },
  submitHint: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
  footerWrap: {
    alignItems: 'center',
    gap: spacing.md,
  },
  switchText: {
    fontSize: 14,
    color: '#E2E8F0',
  },
  switchTextBold: {
    fontWeight: '800',
    color: colors.secondary,
  },
  demoBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  demoBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#E2E8F0',
  },
});
