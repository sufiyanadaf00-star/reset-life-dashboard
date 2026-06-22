import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native'
import { useState } from 'react'
import { Link, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { supabase } from '../../lib/supabase'
import { Colors } from '../../constants/colors'

export default function SignupScreen() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSignup() {
    if (!name.trim()) { setError('Please enter your name'); return }
    if (!email.trim()) { setError('Please enter your email'); return }
    if (password.length < 6) { setError('Password must be at least 6 characters'); return }
    setLoading(true)
    setError('')
    const { error } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { name: name.trim() } } })
    if (error) { setError(error.message); setLoading(false); return }
    router.replace('/onboarding')
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: Colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.topBlob} />
        <View style={styles.header}>
          <View style={styles.logoCircle}><Text style={styles.logoText}>🌟</Text></View>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>Start your reset journey today 💜</Text>
        </View>
        <View style={styles.form}>
          {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Your Name</Text>
            <TextInput style={styles.input} placeholder="Sufiya" placeholderTextColor={Colors.subtext} value={name} onChangeText={setName} autoCapitalize="words" />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email</Text>
            <TextInput style={styles.input} placeholder="you@example.com" placeholderTextColor={Colors.subtext} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.passwordWrapper}>
              <TextInput style={styles.passwordInput} placeholder="Min 6 characters" placeholderTextColor={Colors.subtext} value={password} onChangeText={setPassword} secureTextEntry={!showPassword} onSubmitEditing={handleSignup} />
              <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPassword(!showPassword)}>
                <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={Colors.subtext} />
              </TouchableOpacity>
            </View>
          </View>
          <TouchableOpacity style={[styles.button, loading && { opacity: 0.7 }]} onPress={handleSignup} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Create Account ✨</Text>}
          </TouchableOpacity>
          <Link href="/(auth)/login" asChild>
            <TouchableOpacity style={styles.linkBtn}>
              <Text style={styles.linkText}>Already have an account? <Text style={styles.linkBold}>Sign In</Text></Text>
            </TouchableOpacity>
          </Link>
        </View>
        <View style={{ height: 60 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: Colors.background, padding: 24, minHeight: '100%' },
  topBlob: { position: 'absolute', top: -60, right: -60, width: 200, height: 200, borderRadius: 100, backgroundColor: Colors.primaryMid, opacity: 0.3 },
  header: { alignItems: 'center', marginTop: 80, marginBottom: 36 },
  logoCircle: { width: 72, height: 72, borderRadius: 36, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 20, shadowColor: Colors.primary, shadowOpacity: 0.4, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
  logoText: { fontSize: 32 },
  title: { fontSize: 30, fontWeight: '800', color: Colors.text, marginBottom: 8 },
  subtitle: { fontSize: 15, color: Colors.subtext },
  form: { gap: 16 },
  errorBox: { backgroundColor: '#FFE5E5', borderRadius: 12, padding: 12 },
  errorText: { color: Colors.error, fontSize: 13, textAlign: 'center' },
  inputGroup: { gap: 6 },
  label: { fontSize: 13, fontWeight: '700', color: Colors.text, marginLeft: 4 },
  input: { backgroundColor: Colors.card, borderRadius: 16, padding: 16, fontSize: 15, color: Colors.text, borderWidth: 1.5, borderColor: Colors.border },
  passwordWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.card, borderRadius: 16, borderWidth: 1.5, borderColor: Colors.border },
  passwordInput: { flex: 1, padding: 16, fontSize: 15, color: Colors.text },
  eyeBtn: { paddingHorizontal: 16 },
  button: { backgroundColor: Colors.primary, borderRadius: 16, padding: 18, alignItems: 'center', marginTop: 8, shadowColor: Colors.primary, shadowOpacity: 0.4, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  linkBtn: { alignItems: 'center', padding: 8 },
  linkText: { color: Colors.subtext, fontSize: 14 },
  linkBold: { color: Colors.primary, fontWeight: '700' },
})
