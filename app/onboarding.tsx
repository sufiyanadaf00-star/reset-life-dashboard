import { useState } from 'react'
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native'
import { useRouter } from 'expo-router'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { supabase } from '../lib/supabase'
import { Colors } from '../constants/colors'

const CATEGORIES = [
  { id: 'fitness', label: 'Fitness', emoji: '💪' },
  { id: 'money', label: 'Money', emoji: '💰' },
  { id: 'learning', label: 'Learning', emoji: '📚' },
  { id: 'business', label: 'Business', emoji: '🚀' },
  { id: 'mental_health', label: 'Mental Health', emoji: '🧘' },
  { id: 'relationships', label: 'Relationships', emoji: '❤️' },
  { id: 'health', label: 'Health', emoji: '🏃' },
  { id: 'creativity', label: 'Creativity', emoji: '🎨' },
]

export default function OnboardingScreen() {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [name, setName] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

  function toggleCategory(id: string) {
    setSelected(prev => prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id])
  }

  async function handleFinish() {
    if (selected.length === 0) return
    setSaving(true)
    if (name.trim()) await supabase.auth.updateUser({ data: { name: name.trim() } })
    await AsyncStorage.setItem('onboarding_done', 'true')
    await AsyncStorage.setItem('selected_categories', JSON.stringify(selected))
    router.replace('/(tabs)')
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: Colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        {/* Progress dots */}
        <View style={styles.dots}>
          {[1, 2, 3].map(i => (
            <View key={i} style={[styles.dot, step >= i && styles.dotActive, step === i && styles.dotCurrent]} />
          ))}
        </View>

        {step === 1 && (
          <View style={styles.stepContainer}>
            <View style={styles.emojiCircle}><Text style={styles.bigEmoji}>✦</Text></View>
            <Text style={styles.title}>Welcome to Reset</Text>
            <Text style={styles.subtitle}>Your beautiful life dashboard.{'\n'}Built just for you 💜</Text>
            <View style={styles.featureList}>
              {['Track your goals & habits 🎯', 'Manage your money 💰', 'Log your wellness 🧘', 'Chat with AI coach 🏆'].map((f, i) => (
                <View key={i} style={styles.featureRow}>
                  <Text style={styles.featureText}>{f}</Text>
                </View>
              ))}
            </View>
            <TouchableOpacity style={styles.button} onPress={() => setStep(2)}>
              <Text style={styles.buttonText}>Let's Get Started →</Text>
            </TouchableOpacity>
          </View>
        )}

        {step === 2 && (
          <View style={styles.stepContainer}>
            <View style={styles.emojiCircle}><Text style={styles.bigEmoji}>👋</Text></View>
            <Text style={styles.title}>What's your name?</Text>
            <Text style={styles.subtitle}>We'll personalize your experience</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your name"
              placeholderTextColor={Colors.subtext}
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
              autoFocus
            />
            <TouchableOpacity
              style={[styles.button, !name.trim() && styles.buttonDisabled]}
              onPress={() => { if (name.trim()) setStep(3) }}
            >
              <Text style={styles.buttonText}>Continue →</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.skipBtn} onPress={() => setStep(3)}>
              <Text style={styles.skipText}>Skip for now</Text>
            </TouchableOpacity>
          </View>
        )}

        {step === 3 && (
          <View style={styles.stepContainer}>
            <View style={styles.emojiCircle}><Text style={styles.bigEmoji}>🎯</Text></View>
            <Text style={styles.title}>{name.trim() ? `Nice to meet you, ${name.trim()}!` : 'Pick your focus areas'}</Text>
            <Text style={styles.subtitle}>Select the areas you want to grow in</Text>
            <View style={styles.catGrid}>
              {CATEGORIES.map(cat => (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.catCard, selected.includes(cat.id) && styles.catCardActive]}
                  onPress={() => toggleCategory(cat.id)}
                >
                  <Text style={styles.catEmoji}>{cat.emoji}</Text>
                  <Text style={[styles.catLabel, selected.includes(cat.id) && styles.catLabelActive]}>{cat.label}</Text>
                  {selected.includes(cat.id) && (
                    <View style={styles.checkBadge}><Text style={styles.checkBadgeText}>✓</Text></View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              style={[styles.button, selected.length === 0 && styles.buttonDisabled, saving && { opacity: 0.7 }]}
              onPress={handleFinish}
              disabled={selected.length === 0 || saving}
            >
              {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Start My Reset 🚀</Text>}
            </TouchableOpacity>
            {selected.length > 0 && <Text style={styles.selectedCount}>{selected.length} area{selected.length > 1 ? 's' : ''} selected 💜</Text>}
          </View>
        )}
        <View style={{ height: 60 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: Colors.background, padding: 24, paddingTop: 60 },
  dots: { flexDirection: 'row', gap: 8, justifyContent: 'center', marginBottom: 40 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.border },
  dotActive: { backgroundColor: Colors.primaryMid },
  dotCurrent: { width: 28, backgroundColor: Colors.primary },
  stepContainer: { alignItems: 'center' },
  emojiCircle: { width: 90, height: 90, borderRadius: 45, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 24, shadowColor: Colors.primary, shadowOpacity: 0.35, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 10 },
  bigEmoji: { fontSize: 40, color: '#fff' },
  title: { fontSize: 26, fontWeight: '800', color: Colors.text, textAlign: 'center', marginBottom: 10 },
  subtitle: { fontSize: 15, color: Colors.subtext, textAlign: 'center', lineHeight: 22, marginBottom: 28 },
  featureList: { width: '100%', gap: 10, marginBottom: 28 },
  featureRow: { backgroundColor: Colors.card, borderRadius: 14, padding: 14, borderWidth: 1.5, borderColor: Colors.border },
  featureText: { fontSize: 14, color: Colors.text, fontWeight: '600' },
  input: { width: '100%', backgroundColor: Colors.card, borderRadius: 16, padding: 16, fontSize: 17, color: Colors.text, textAlign: 'center', marginBottom: 20, borderWidth: 1.5, borderColor: Colors.border },
  button: { width: '100%', backgroundColor: Colors.primary, borderRadius: 16, padding: 18, alignItems: 'center', shadowColor: Colors.primary, shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  skipBtn: { marginTop: 14, padding: 8 },
  skipText: { color: Colors.subtext, fontSize: 14 },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginBottom: 24, width: '100%' },
  catCard: { width: '47%', backgroundColor: Colors.card, borderRadius: 16, padding: 16, alignItems: 'center', borderWidth: 1.5, borderColor: Colors.border, position: 'relative' },
  catCardActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  catEmoji: { fontSize: 28, marginBottom: 6 },
  catLabel: { fontSize: 13, fontWeight: '700', color: Colors.text },
  catLabelActive: { color: Colors.primary },
  checkBadge: { position: 'absolute', top: 8, right: 8, width: 20, height: 20, borderRadius: 10, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  checkBadgeText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  selectedCount: { marginTop: 12, fontSize: 13, color: Colors.primary, fontWeight: '600' },
})
