import { useState, useCallback } from 'react'
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal,
  TextInput, ActivityIndicator, Alert, KeyboardAvoidingView, Platform
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect } from 'expo-router'
import { supabase } from '../../lib/supabase'
import { Colors } from '../../constants/colors'

type WellnessLog = {
  id: string
  log_date: string
  sleep_hours: number | null
  water_glasses: number | null
  mood: number | null
  journal: string | null
  stress_level: number | null
}

const MOODS = ['😢', '😔', '😐', '😊', '🤩']
const MOOD_LABELS = ['Terrible', 'Bad', 'Okay', 'Good', 'Amazing']
const MOOD_COLORS = ['#E5534B', '#E8A838', '#8A8A8A', Colors.success, Colors.primary]

export default function WellnessScreen() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [todayLog, setTodayLog] = useState<WellnessLog | null>(null)
  const [history, setHistory] = useState<WellnessLog[]>([])
  const [journalModal, setJournalModal] = useState(false)
  const [journalText, setJournalText] = useState('')

  // today's values (local state for quick UI)
  const [sleep, setSleep] = useState<number>(0)
  const [water, setWater] = useState<number>(0)
  const [mood, setMood] = useState<number | null>(null)
  const [stress, setStress] = useState<number | null>(null)

  const today = new Date().toISOString().split('T')[0]

  async function fetchWellness() {
    setLoading(true)
    const { data: userData } = await supabase.auth.getUser()
    const userId = userData.user?.id
    if (!userId) return

    const { data, error } = await supabase
      .from('wellness_logs')
      .select('*')
      .eq('user_id', userId)
      .order('log_date', { ascending: false })
      .limit(10)

    if (error) { Alert.alert('Error', error.message); setLoading(false); return }

    const logs = data || []
    setHistory(logs)

    const todayEntry = logs.find(l => l.log_date === today)
    if (todayEntry) {
      setTodayLog(todayEntry)
      setSleep(todayEntry.sleep_hours || 0)
      setWater(todayEntry.water_glasses || 0)
      setMood(todayEntry.mood ?? null)
      setStress(todayEntry.stress_level ?? null)
      setJournalText(todayEntry.journal || '')
    }
    setLoading(false)
  }

  useFocusEffect(useCallback(() => { fetchWellness() }, []))

  async function saveLog(updates: Partial<WellnessLog>) {
    setSaving(true)
    const { data: userData } = await supabase.auth.getUser()
    const userId = userData.user?.id
    if (!userId) { setSaving(false); return }

    if (todayLog) {
      const { error } = await supabase
        .from('wellness_logs')
        .update(updates)
        .eq('id', todayLog.id)
      if (error) Alert.alert('Error', error.message)
      else setTodayLog(prev => prev ? { ...prev, ...updates } : prev)
    } else {
      const { data, error } = await supabase
        .from('wellness_logs')
        .insert({ user_id: userId, log_date: today, ...updates })
        .select()
        .single()
      if (error) Alert.alert('Error', error.message)
      else setTodayLog(data)
    }
    setSaving(false)
  }

  async function handleSleepChange(val: number) {
    const newVal = Math.max(0, Math.min(12, val))
    setSleep(newVal)
    await saveLog({ sleep_hours: newVal })
  }

  async function handleWaterChange(val: number) {
    const newVal = Math.max(0, Math.min(15, val))
    setWater(newVal)
    await saveLog({ water_glasses: newVal })
  }

  async function handleMoodSelect(val: number) {
    setMood(val)
    await saveLog({ mood: val })
  }

  async function handleStressSelect(val: number) {
    setStress(val)
    await saveLog({ stress_level: val })
  }

  async function saveJournal() {
    await saveLog({ journal: journalText.trim() })
    setJournalModal(false)
  }

  function getSleepEmoji() {
    if (sleep >= 8) return '😴 Great!'
    if (sleep >= 6) return '🙂 Okay'
    if (sleep > 0) return '😬 Low'
    return '—'
  }

  function getWaterEmoji() {
    if (water >= 8) return '💧 Hydrated!'
    if (water >= 5) return '🙂 Almost'
    if (water > 0) return '😬 Low'
    return '—'
  }

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        <View style={styles.header}>
          <Text style={styles.headerTitle}>🧘 Wellness</Text>
          <Text style={styles.headerSubtitle}>Today · {new Date().toLocaleDateString('en-IN', { weekday: 'long', month: 'short', day: 'numeric' })}</Text>
        </View>

        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator color={Colors.primary} size="large" />
          </View>
        ) : (
          <>
            {/* Mood Section */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>How are you feeling today? 💭</Text>
              <View style={styles.moodRow}>
                {MOODS.map((m, i) => (
                  <TouchableOpacity
                    key={i}
                    style={[styles.moodBtn, mood === i && { backgroundColor: MOOD_COLORS[i] + '33', borderColor: MOOD_COLORS[i] }]}
                    onPress={() => handleMoodSelect(i)}
                  >
                    <Text style={styles.moodEmoji}>{m}</Text>
                    <Text style={[styles.moodLabel, mood === i && { color: MOOD_COLORS[i] }]}>{MOOD_LABELS[i]}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              {mood !== null && (
                <Text style={[styles.moodMessage, { color: MOOD_COLORS[mood] }]}>
                  {['Take it easy today 💙', 'Things will get better 🌤', 'Every day is a fresh start 🙂', 'Keep that positive energy! 😊', 'You\'re crushing it! 🌟'][mood]}
                </Text>
              )}
            </View>

            {/* Sleep Tracker */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <Text style={styles.cardTitle}>😴 Sleep</Text>
                <Text style={styles.cardBadge}>{getSleepEmoji()}</Text>
              </View>
              <Text style={styles.bigNumber}>{sleep}<Text style={styles.unit}> hrs</Text></Text>
              <View style={styles.sliderRow}>
                <TouchableOpacity style={styles.circleBtn} onPress={() => handleSleepChange(sleep - 0.5)}>
                  <Ionicons name="remove" size={22} color={Colors.text} />
                </TouchableOpacity>
                <View style={styles.progressBarBg}>
                  <View style={[styles.progressBarFill, { width: `${(sleep / 12) * 100}%`, backgroundColor: sleep >= 8 ? Colors.success : Colors.warning }]} />
                </View>
                <TouchableOpacity style={styles.circleBtn} onPress={() => handleSleepChange(sleep + 0.5)}>
                  <Ionicons name="add" size={22} color={Colors.text} />
                </TouchableOpacity>
              </View>
              <Text style={styles.goalHint}>Goal: 8 hours</Text>
            </View>

            {/* Water Tracker */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <Text style={styles.cardTitle}>💧 Water Intake</Text>
                <Text style={styles.cardBadge}>{getWaterEmoji()}</Text>
              </View>
              <Text style={styles.bigNumber}>{water}<Text style={styles.unit}> glasses</Text></Text>
              <View style={styles.waterGlasses}>
                {Array.from({ length: 8 }).map((_, i) => (
                  <TouchableOpacity key={i} onPress={() => handleWaterChange(i + 1)}>
                    <Text style={[styles.glassIcon, { opacity: water > i ? 1 : 0.25 }]}>💧</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.sliderRow}>
                <TouchableOpacity style={styles.circleBtn} onPress={() => handleWaterChange(water - 1)}>
                  <Ionicons name="remove" size={22} color={Colors.text} />
                </TouchableOpacity>
                <View style={styles.progressBarBg}>
                  <View style={[styles.progressBarFill, { width: `${Math.min((water / 8) * 100, 100)}%`, backgroundColor: water >= 8 ? Colors.success : '#5DADE2' }]} />
                </View>
                <TouchableOpacity style={styles.circleBtn} onPress={() => handleWaterChange(water + 1)}>
                  <Ionicons name="add" size={22} color={Colors.text} />
                </TouchableOpacity>
              </View>
              <Text style={styles.goalHint}>Goal: 8 glasses</Text>
            </View>

            {/* Stress Level */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>🧠 Stress Level</Text>
              <View style={styles.stressRow}>
                {[1, 2, 3, 4, 5].map(level => (
                  <TouchableOpacity
                    key={level}
                    style={[styles.stressBtn, stress === level && styles.stressBtnActive]}
                    onPress={() => handleStressSelect(level)}
                  >
                    <Text style={[styles.stressBtnText, stress === level && styles.stressBtnTextActive]}>{level}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.stressLabels}>
                <Text style={styles.stressLabel}>Calm 😌</Text>
                <Text style={styles.stressLabel}>Stressed 😤</Text>
              </View>
            </View>

            {/* Journal */}
            <TouchableOpacity style={styles.journalCard} onPress={() => setJournalModal(true)}>
              <View style={styles.journalHeader}>
                <Text style={styles.cardTitle}>📝 Daily Journal</Text>
                <Ionicons name="pencil-outline" size={20} color={Colors.primary} />
              </View>
              {todayLog?.journal ? (
                <Text style={styles.journalPreview} numberOfLines={3}>{todayLog.journal}</Text>
              ) : (
                <Text style={styles.journalPlaceholder}>Tap to write about your day...</Text>
              )}
            </TouchableOpacity>

            {/* Recent History */}
            {history.filter(l => l.log_date !== today).length > 0 && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>📅 Recent Days</Text>
                {history.filter(l => l.log_date !== today).slice(0, 5).map(log => (
                  <View key={log.id} style={styles.historyRow}>
                    <Text style={styles.historyDate}>{log.log_date}</Text>
                    <Text style={styles.historyMood}>{log.mood !== null ? MOODS[log.mood] : '—'}</Text>
                    <Text style={styles.historyDetail}>😴 {log.sleep_hours ?? '—'}h</Text>
                    <Text style={styles.historyDetail}>💧 {log.water_glasses ?? '—'}</Text>
                  </View>
                ))}
              </View>
            )}
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Journal Modal */}
      <Modal visible={journalModal} animationType="slide" transparent>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>📝 Daily Journal</Text>
              <TouchableOpacity onPress={() => setJournalModal(false)}>
                <Ionicons name="close" size={26} color={Colors.subtext} />
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.journalInput}
              placeholder="Write about your day, what you're grateful for, or how you're feeling..."
              placeholderTextColor={Colors.subtext}
              value={journalText}
              onChangeText={setJournalText}
              multiline
              autoFocus
              textAlignVertical="top"
            />
            <TouchableOpacity
              style={[styles.saveButton, saving && { opacity: 0.7 }]}
              onPress={saveJournal}
              disabled={saving}
            >
              {saving
                ? <ActivityIndicator color="#fff" />
                : <Text style={styles.saveButtonText}>Save Journal ✨</Text>
              }
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingHorizontal: 24, paddingBottom: 60 },
  header: { paddingTop: 60, paddingBottom: 20 },
  headerTitle: { fontSize: 28, fontWeight: '700', color: Colors.text },
  headerSubtitle: { fontSize: 14, color: Colors.subtext, marginTop: 4 },
  centerBox: { height: 300, justifyContent: 'center', alignItems: 'center' },
  card: { backgroundColor: Colors.card, borderRadius: 20, padding: 20, marginBottom: 14, borderWidth: 1, borderColor: Colors.border },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: 14 },
  cardBadge: { fontSize: 13, color: Colors.subtext, fontWeight: '600' },
  bigNumber: { fontSize: 42, fontWeight: '800', color: Colors.primary, marginBottom: 12 },
  unit: { fontSize: 18, fontWeight: '500', color: Colors.subtext },
  sliderRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 },
  circleBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  progressBarBg: { flex: 1, height: 10, backgroundColor: Colors.border, borderRadius: 5, overflow: 'hidden' },
  progressBarFill: { height: 10, borderRadius: 5 },
  goalHint: { fontSize: 12, color: Colors.subtext },
  waterGlasses: { flexDirection: 'row', gap: 6, marginBottom: 12, flexWrap: 'wrap' },
  glassIcon: { fontSize: 24 },
  moodRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  moodBtn: { alignItems: 'center', padding: 8, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, flex: 1, marginHorizontal: 2 },
  moodEmoji: { fontSize: 22, marginBottom: 4 },
  moodLabel: { fontSize: 9, color: Colors.subtext, fontWeight: '600' },
  moodMessage: { textAlign: 'center', fontWeight: '600', fontSize: 13, marginTop: 4 },
  stressRow: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  stressBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center', backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border },
  stressBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  stressBtnText: { fontSize: 16, fontWeight: '700', color: Colors.text },
  stressBtnTextActive: { color: '#fff' },
  stressLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  stressLabel: { fontSize: 12, color: Colors.subtext },
  journalCard: { backgroundColor: Colors.card, borderRadius: 20, padding: 20, marginBottom: 14, borderWidth: 1, borderColor: Colors.border },
  journalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  journalPreview: { fontSize: 14, color: Colors.text, lineHeight: 22 },
  journalPlaceholder: { fontSize: 14, color: Colors.subtext, fontStyle: 'italic' },
  historyRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 12 },
  historyDate: { flex: 1, fontSize: 13, color: Colors.subtext },
  historyMood: { fontSize: 18 },
  historyDetail: { fontSize: 12, color: Colors.subtext },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: Colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 22, fontWeight: '700', color: Colors.text },
  journalInput: { backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border, borderRadius: 16, padding: 16, fontSize: 15, color: Colors.text, height: 200, marginBottom: 16 },
  saveButton: { backgroundColor: Colors.primary, borderRadius: 16, padding: 18, alignItems: 'center' },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
})
