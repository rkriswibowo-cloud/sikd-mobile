import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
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
import { useToast } from '../core/toastStore';

export function LoginScreen() {
  const { login, loginWithBiometric, biometricEnabled, resetPassword } =
    useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [bioSubmitting, setBioSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async () => {
    setErrorMsg(null);
    if (!email.trim() || !password) {
      setErrorMsg('Email dan password wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email, password);
      showToast('Login berhasil! Selamat datang di SIKD Mobile.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Terjadi kesalahan.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBiometricLogin = async () => {
    setErrorMsg(null);
    if (Platform.OS === 'web') {
      showToast(
        'Login biometrik tersedia di aplikasi HP (Android/iOS).',
        'info'
      );
      return;
    }
    setBioSubmitting(true);
    try {
      await loginWithBiometric();
      showToast('Login biometrik berhasil! Selamat datang.', 'success');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Login biometrik gagal.';
      showToast(msg, 'info');
    } finally {
      setBioSubmitting(false);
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
      showToast(`Tautan reset password dikirim ke ${email.trim()}`, 'info');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Gagal mengirim email reset.',
        'error'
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
            <View
              style={{
                width: 68,
                height: 68,
                borderRadius: 20,
                backgroundColor: '#FFFFFF',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 8,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 6 },
                shadowOpacity: 0.18,
                shadowRadius: 12,
                elevation: 6,
              }}
            >
              <Image
                source={require('../../assets/logo.png')}
                style={{ width: 48, height: 48 }}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.topTitle}>Login</Text>
            <Text style={styles.topSubtitle}>
              SIKD Mobile • Sistem Informasi Kinerja Dekan
            </Text>
          </View>

          {/* Main Angled White Card */}
          <View style={styles.card}>
            <View style={styles.cardDiagonalTop} />

            <Text style={styles.greeting}>Hello!</Text>
            <Text style={styles.greetingSub}>
              Masuk dengan akun Dekanat Anda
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

            <TouchableOpacity
              onPress={handleForgotPassword}
              style={styles.forgotWrap}
            >
              <Text style={styles.forgotText}>Lupa Password?</Text>
            </TouchableOpacity>

            {/* Bottom-left Royal King Orange Arrow CTA + Biometric Icon Button */}
            <View style={styles.cardBottomRow}>
              <TouchableOpacity
                style={styles.arrowBtn}
                onPress={handleSubmit}
                disabled={submitting || bioSubmitting}
                activeOpacity={0.85}
                accessibilityLabel="Masuk Sekarang"
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Ionicons name="arrow-forward" size={24} color="#FFFFFF" />
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.bioBtn,
                  biometricEnabled && styles.bioBtnActive,
                ]}
                onPress={handleBiometricLogin}
                disabled={submitting || bioSubmitting}
                activeOpacity={0.8}
                accessibilityLabel="Login Biometrik"
              >
                {bioSubmitting ? (
                  <ActivityIndicator color={colors.primary} />
                ) : (
                  <Ionicons
                    name="finger-print-outline"
                    size={26}
                    color={
                      biometricEnabled ? colors.secondary : colors.primary
                    }
                  />
                )}
                {biometricEnabled ? <View style={styles.bioActiveDot} /> : null}
              </TouchableOpacity>

              <View style={{ flex: 1 }}>
                <Text style={styles.submitHint}>Masuk Sekarang</Text>
                <Text style={styles.bioHintText}>
                  {biometricEnabled
                    ? 'Atau ketuk sidik jari'
                    : 'Biometrik tersedia'}
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.primary,
    overflow: 'hidden',
  },
  bgAccentTopRight: {
    position: 'absolute',
    top: -60,
    right: -70,
    width: 240,
    height: 240,
    borderRadius: 48,
    backgroundColor: colors.secondary,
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
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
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
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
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
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.secondary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 5,
  },
  bioBtn: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: colors.primaryLight,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bioBtnActive: {
    backgroundColor: colors.secondaryLight,
    borderColor: colors.secondary,
  },
  bioActiveDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.success,
  },
  submitHint: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
  bioHintText: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 1,
  },
});
