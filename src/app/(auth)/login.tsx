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
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { useAppTheme } from '@/context/ThemeContext';

export default function LoginScreen() {
  const router = useRouter();
  const { signIn, signUp } = useAuth();
  const { colors } = useAppTheme();

  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [callsign, setCallsign] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleAuth = async () => {
    setErrorMessage(null);
    const cleanEmail = email.trim();
    const cleanPassword = password.trim();
    const cleanCallsign = callsign.trim();

    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setErrorMessage('Masukkan alamat email yang valid.');
      return;
    }
    if (cleanPassword.length < 6) {
      setErrorMessage('Kata sandi minimal 6 karakter.');
      return;
    }
    if (isRegistering && !cleanCallsign) {
      setErrorMessage('Nama lengkap wajib diisi.');
      return;
    }

    setIsLoading(true);
    try {
      if (isRegistering) {
        const result = await signUp(cleanEmail, cleanPassword, cleanCallsign, 'customer');
        if (result.error) {
          const msg = result.error.message || '';
          setErrorMessage(
            msg.toLowerCase().includes('already registered')
              ? 'Email sudah terdaftar. Silakan masuk.'
              : msg || 'Gagal mendaftarkan akun baru.'
          );
        } else {
          Alert.alert(
            'Pendaftaran Berhasil',
            'Akun berhasil dibuat. Silakan masuk dengan email dan kata sandi kamu.',
            [{ text: 'OK', onPress: () => setIsRegistering(false) }]
          );
        }
      } else {
        const result = await signIn(cleanEmail, cleanPassword);
        if (result.error) {
          const msg = result.error.message || '';
          if (msg.includes('Invalid login credentials')) {
            setErrorMessage('Email atau kata sandi tidak sesuai.');
          } else if (msg.includes('Email not confirmed')) {
            setErrorMessage('Email belum dikonfirmasi di Supabase Dashboard.');
          } else {
            setErrorMessage(msg || 'Gagal masuk. Periksa koneksi internet.');
          }
        } else {
          router.replace('/(tabs)' as any);
        }
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Terjadi kesalahan autentikasi.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { backgroundColor: colors.canvas }]}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View
            style={[
              styles.logoBadge,
              { backgroundColor: colors.brandSubtle, borderColor: colors.brandBorder },
            ]}
          >
            <Ionicons name="restaurant-outline" size={20} color={colors.brand} />
            <Text style={[styles.logoText, { color: colors.brand }]}>KAFE KODING</Text>
          </View>

          <Text style={[styles.title, { color: colors.textPrimary }]}>
            {isRegistering ? 'Buat Akun Baru' : 'Masuk ke Akunmu'}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {isRegistering
              ? 'Daftar untuk memesan makanan dari restoran sekitar UMM'
              : 'Pesan makanan & minuman favoritmu dengan cepat'}
          </Text>

          {errorMessage && (
            <View
              style={[
                styles.errorBox,
                { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder },
              ]}
            >
              <Ionicons name="alert-circle-outline" size={16} color={colors.danger} />
              <Text style={[styles.errorText, { color: colors.danger }]}>
                {errorMessage}
              </Text>
            </View>
          )}

          {isRegistering && (
            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                NAMA LENGKAP
              </Text>
              <TextInput
                value={callsign}
                onChangeText={setCallsign}
                placeholder="Contoh: Budi Santoso"
                placeholderTextColor={colors.textMuted}
                editable={!isLoading}
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: colors.border,
                    color: colors.textPrimary,
                  },
                ]}
              />
            </View>
          )}

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>EMAIL</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="nama@email.com"
              placeholderTextColor={colors.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!isLoading}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                },
              ]}
            />
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              KATA SANDI
            </Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Minimal 6 karakter"
              placeholderTextColor={colors.textMuted}
              secureTextEntry
              autoCapitalize="none"
              editable={!isLoading}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                },
              ]}
            />
          </View>

          <TouchableOpacity
            onPress={() => void handleAuth()}
            disabled={isLoading}
            style={[
              styles.submitBtn,
              { backgroundColor: colors.brand, opacity: isLoading ? 0.7 : 1 },
            ]}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.submitText}>
                {isRegistering ? 'Daftar' : 'Masuk'}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              setIsRegistering((v) => !v);
              setErrorMessage(null);
            }}
            style={styles.toggleBtn}
          >
            <Text style={{ fontSize: 13, color: colors.textSecondary }}>
              {isRegistering ? 'Sudah punya akun? ' : 'Belum punya akun? '}
              <Text style={{ color: colors.brand, fontWeight: '700' }}>
                {isRegistering ? 'Masuk' : 'Daftar sekarang'}
              </Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 20, alignItems: 'center' },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
  },
  logoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 14,
  },
  logoText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  title: { fontSize: 22, fontWeight: '800', textAlign: 'center' },
  subtitle: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 18,
    lineHeight: 18,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 9,
    borderWidth: 1,
    marginBottom: 14,
  },
  errorText: { flex: 1, fontSize: 12, fontWeight: '600' },
  field: { marginBottom: 12 },
  label: { fontSize: 10, fontWeight: '700', letterSpacing: 0.6, marginBottom: 5 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
  },
  submitBtn: {
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  submitText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  toggleBtn: { marginTop: 16, alignItems: 'center' },
});
