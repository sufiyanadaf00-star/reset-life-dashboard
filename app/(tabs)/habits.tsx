import { useState, useCallback } from 'react'
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, Modal,
  TextInput, ScrollView, ActivityIndicator, Alert, KeyboardAvoidingView, Platform
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect } from 'expo-router'
import { supabase } from '../../lib/supabase'
import { Colors } from '../../constants/colors'

type Habit = {
  id: string
  title: string
  icon: string
  category: string
  current_streak: number
  best_streak: number
  created_at: string
  done_today?: boolean
}

const CATEGORY_ICONS: Record<string, string> = {
  Fitness: '💪', Money: '💰', Learning: '📚',
  Business: '🚀', 'Mental Health': '🧘', Relationships: '❤️', Custom: '⭐',
}
const CATEGORIES = Object.keys(CATEGORY_ICONS)

const HABIT_EMOJIS = ['✅','💪','📚','💧','🏃','🧘','💰','🥗','😴','📝','🎯','🚀']

export default function HabitsScreen() {
  const [habits, setHabits] = useState<Habit[]>([])
  const [loading, setLoading] = useState(true)
  const [modalVisible, setModalVisible] = useState(false)
  const [saving, setSaving] = useState(false)
  const [title, setTitle] = useState('')
  const [icon, setIcon] = useState('✅')
  const [category, setCategory] = useState('Custom')

  const today = new Date().toISOString().split('T')[0]

  async function fetchHabits() {
    setLoading(true)
    const { data: userData } = await supabase.auth.getUser()
    const userId = userData.user?.id
    if (!userId) return

    // Get all habits
    const { data: habitsData, error } = await supabase
      .from('habits')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (error) { Alert.alert('Error', error.message); setLoading(false); return }

    // Get today's completions
    const { data: completions } = await supabase
      .from('habit_completions')
      .select('habit_id')
      .eq('user_id', userId)
      .eq('completed_date', today)

    const doneToday = new Set((completions || []).map(c => c.habit_id))

    const merged = (habitsData || []).map(h => ({
      ...h,
      done_today: doneToday.has(h.id),
    }))

    setHabits(merged)
    setLoading(false)
  }

  useFocusEffect(useCallback(() => { fetchHabits() }, []))

  async function markDone(habit: Habit) {
    if (habit.done_today) {
      Alert.alert('Already done!', "You've already completed this habit today. Come back tomorrow! 🔥")
      return
    }

    const { data: userData } = await supabase.auth.getUser()
    const userId = userData.user?.id
    if (!userId) return

    // Insert today's completion
    const { error: insertError } = await supabase.from('habit_completions').insert({
      habit_id: habit.id,
      user_id: userId,
      completed_date: today,
    })

    if (insertError) { Alert.alert('Error', insertError.message); return }

    // Calculate new streak
    const newStreak = habit.current_streak + 1
    const newBest = Math.max(newStreak, habit.best_streak)

    await supabase.from('habits').update({
      current_streak: newStreak,
      best_streak: newBest,
    }).eq('id', habit.id)

    // Update local state instantly (no need to re-fetch)
    setHabits(prev => prev.map(h =>
      h.id === habit.id
        ? { ...h, done_today: true, current_streak: newStreak, best_streak: newBest }
        : h
    ))
  }

  function confirmDelete(habit: Habit) {
    Alert.alert(
      'Delete Habit',
      `Delete "${habit.title}"? Your streak and completion history will be lost.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteHabit(habit.id) },
      ]
    )
  }

  async function deleteHabit(id: string) {
    const { error } = await supabase.from('habits').delete().eq('id', id)
    if (error) { Alert.alert('Error', error.message); return }
    setHabits(prev => prev.filter(h => h.id !== id))
  }

  function resetForm() {
    setTitle(''); setIcon('✅'); setCategory('Custom')
  }

  async function handleAddHabit() {
    if (!title.trim()) { Alert.alert('Missing title', 'Please give your habit a name.'); return }

    setSaving(true)
    const { data: userData } = await supabase.auth.getUser()
    const userId = userData.user?.id
    if (!userId) { setSaving(false); return }

    const { error } = await supabase.from('habits').insert({
      user_id: userId,
      title: title.trim(),
      icon,
      category,
    })

    setSaving(false)
    if (error) { Alert.alert('Error', error.message); return }

    resetForm()
    setModalVisible(false)
    fetchHabits()
  }

  function renderHabit({ item }: { item: Habit }) {
    return (
      <View style={[styles.card, item.done_today && styles.cardDone]}>
        <View style={styles.iconBox}>
          <Text style={styles.habitIcon}>{item.icon}</Text>
        </View>

        <View style={styles.cardContent}>
          <Text style={styles.habitTitle}>{item.title}</Text>
          <Text style={styles.habitCategory}>
            {CATEGORY_ICONS[item.category] || '⭐'} {item.category}
          </Text>
          <View style={styles.streakRow}>
            <Text style={styles.streakFire}>🔥</Text>
            <Text style={styles.streakText}>{item.current_streak} day streak</Text>
            {item.best_streak > 0 && (
              <Text style={styles.bestText}>  Best: {item.best_streak}</Text>
            )}
          </View>
        </View>

        <View style={styles.cardActions}>
          <TouchableOpacity
            style={[styles.doneButton, item.done_today && styles.doneButtonActive]}
            onPress={() => markDone(item)}
          >
            <Ionicons
              name={item.done_today ? 'checkmark-circle' : 'checkmark-circle-outline'}
              size={32}
              color={item.done_today ? Colors.success : Colors.border}
            />
          </TouchableOpacity>

          <TouchableOpacity onPress={() => confirmDelete(item)} style={styles.deleteBtn}>
            <Ionicons name="trash-outline" size={18} color={Colors.subtext} />
          </TouchableOpacity>
        </View>
      </View>
    )
  }

  const doneCount = habits.filter(h => h.done_today).length

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>✅ Habits</Text>
        <Text style={styles.headerSubtitle}>
          {doneCount}/{habits.length} done today
        </Text>
      </View>

      {habits.length > 0 && (
        <View style={styles.progressBarContainer}>
          <View style={styles.progressBarBg}>
            <View style={[
              styles.progressBarFill,
              { width: `${habits.length > 0 ? (doneCount / habits.length) * 100 : 0}%` }
            ]} />
          </View>
          <Text style={styles.progressPercent}>
            {habits.length > 0 ? Math.round((doneCount / habits.length) * 100) : 0}%
          </Text>
        </View>
      )}

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator color={Colors.primary} size="large" />
        </View>
      ) : habits.length === 0 ? (
        <View style={styles.centerBox}>
          <Text style={styles.emptyEmoji}>✅</Text>
          <Text style={styles.emptyText}>No habits yet{'\n'}Add your first daily habit!</Text>
        </View>
      ) : (
        <FlatList
          data={habits}
          keyExtractor={item => item.id}
          renderItem={renderHabit}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      <TouchableOpacity style={styles.fab} onPress={() => setModalVisible(true)}>
        <Ionicons name="add" size={32} color="#fff" />
      </TouchableOpacity>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New Habit</Text>
              <TouchableOpacity onPress={() => { setModalVisible(false); resetForm() }}>
                <Ionicons name="close" size={26} color={Colors.subtext} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.label}>Habit Name</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Drink 2L of water"
                placeholderTextColor={Colors.subtext}
                value={title}
                onChangeText={setTitle}
              />

              <Text style={styles.label}>Pick an Icon</Text>
              <View style={styles.emojiGrid}>
                {HABIT_EMOJIS.map(e => (
                  <TouchableOpacity
                    key={e}
                    style={[styles.emojiOption, icon === e && styles.emojiOptionActive]}
                    onPress={() => setIcon(e)}
                  >
                    <Text style={styles.emojiText}>{e}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
                {CATEGORIES.map(cat => (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.pill, category === cat && styles.pillActive]}
                    onPress={() => setCategory(cat)}
                  >
                    <Text style={[styles.pillText, category === cat && styles.pillTextActive]}>
                      {CATEGORY_ICONS[cat]} {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <TouchableOpacity
                style={[styles.saveButton, saving && { opacity: 0.7 }]}
                onPress={handleAddHabit}
                disabled={saving}
              >
                {saving
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={styles.saveButtonText}>Add Habit 🔥</Text>
                }
              </TouchableOpacity>

              <View style={{ height: 30 }} />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: 24, paddingTop: 60, paddingBottom: 12 },
  headerTitle: { fontSize: 28, fontWeight: '700', color: Colors.text },
  headerSubtitle: { fontSize: 14, color: Colors.subtext, marginTop: 4 },

  progressBarContainer: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24, marginBottom: 16, gap: 10 },
  progressBarBg: { flex: 1, height: 8, backgroundColor: Colors.border, borderRadius: 4, overflow: 'hidden' },
  progressBarFill: { height: 8, backgroundColor: Colors.success, borderRadius: 4 },
  progressPercent: { fontSize: 13, fontWeight: '700', color: Colors.primary, width: 36, textAlign: 'right' },

  listContent: { paddingHorizontal: 24, paddingBottom: 100 },

  card: {
    flexDirection: 'row', backgroundColor: Colors.card, borderRadius: 18,
    padding: 16, marginBottom: 12, borderWidth: 1, borderColor: Colors.border,
    alignItems: 'center',
  },
  cardDone: { borderColor: Colors.success + '55', backgroundColor: '#F6FBF4' },
  iconBox: {
    width: 48, height: 48, borderRadius: 14, backgroundColor: Colors.background,
    alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  habitIcon: { fontSize: 26 },
  cardContent: { flex: 1 },
  habitTitle: { fontSize: 16, fontWeight: '600', color: Colors.text, marginBottom: 2 },
  habitCategory: { fontSize: 12, color: Colors.subtext, marginBottom: 4 },
  streakRow: { flexDirection: 'row', alignItems: 'center' },
  streakFire: { fontSize: 14 },
  streakText: { fontSize: 13, color: Colors.warning, fontWeight: '600', marginLeft: 2 },
  bestText: { fontSize: 12, color: Colors.subtext },

  cardActions: { alignItems: 'center', gap: 8 },
  doneButton: { padding: 4 },
  doneButtonActive: {},
  deleteBtn: { padding: 4 },

  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyEmoji: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 15, color: Colors.subtext, textAlign: 'center' },

  fab: {
    position: 'absolute', right: 24, bottom: 24, width: 56, height: 56,
    borderRadius: 28, backgroundColor: Colors.primary, alignItems: 'center',
    justifyContent: 'center', elevation: 4,
    shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 6, shadowOffset: { width: 0, height: 3 },
  },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: Colors.background, borderTopLeftRadius: 28,
    borderTopRightRadius: 28, padding: 24, maxHeight: '85%',
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 22, fontWeight: '700', color: Colors.text },

  label: { fontSize: 13, fontWeight: '600', color: Colors.subtext, marginBottom: 6, marginTop: 14 },
  input: {
    backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border,
    borderRadius: 14, padding: 14, fontSize: 15, color: Colors.text,
  },

  emojiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  emojiOption: {
    width: 48, height: 48, borderRadius: 14, backgroundColor: Colors.card,
    borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center',
  },
  emojiOptionActive: { borderColor: Colors.primary, backgroundColor: Colors.primary + '20' },
  emojiText: { fontSize: 22 },

  pill: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18, marginRight: 8,
    backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border,
  },
  pillActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  pillText: { fontSize: 13, color: Colors.text, fontWeight: '500' },
  pillTextActive: { color: '#fff' },

  saveButton: {
    backgroundColor: Colors.primary, borderRadius: 16, padding: 18,
    alignItems: 'center', marginTop: 24,
  },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
})
