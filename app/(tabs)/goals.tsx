import { useState, useEffect, useCallback } from 'react'
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, Modal,
  TextInput, ScrollView, ActivityIndicator, Alert, KeyboardAvoidingView, Platform
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect } from 'expo-router'
import { supabase } from '../../lib/supabase'
import { Colors } from '../../constants/colors'

type Goal = {
  id: string
  title: string
  description: string | null
  category: string
  priority: string
  deadline: string | null
  is_completed: boolean
  created_at: string
}

const CATEGORIES = ['Fitness', 'Money', 'Learning', 'Business', 'Mental Health', 'Relationships', 'Custom']
const PRIORITIES = ['low', 'medium', 'high']

const PRIORITY_COLORS: Record<string, string> = {
  low: Colors.success,
  medium: Colors.warning,
  high: '#E5534B',
}

const CATEGORY_ICONS: Record<string, string> = {
  Fitness: '💪',
  Money: '💰',
  Learning: '📚',
  Business: '🚀',
  'Mental Health': '🧘',
  Relationships: '❤️',
  Custom: '⭐',
}

export default function GoalsScreen() {
  const [goals, setGoals] = useState<Goal[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all')
  const [modalVisible, setModalVisible] = useState(false)
  const [saving, setSaving] = useState(false)

  // form state
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('Custom')
  const [priority, setPriority] = useState('medium')
  const [deadline, setDeadline] = useState('')

  async function fetchGoals() {
    const { data, error } = await supabase
      .from('goals')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      Alert.alert('Error loading goals', error.message)
    } else {
      setGoals(data || [])
    }
    setLoading(false)
  }

  useFocusEffect(
    useCallback(() => {
      fetchGoals()
    }, [])
  )

  function resetForm() {
    setTitle('')
    setDescription('')
    setCategory('Custom')
    setPriority('medium')
    setDeadline('')
  }

  async function handleAddGoal() {
    if (!title.trim()) {
      Alert.alert('Missing title', 'Please give your goal a title.')
      return
    }

    setSaving(true)

    const { data: userData } = await supabase.auth.getUser()
    const userId = userData.user?.id

    if (!userId) {
      Alert.alert('Error', 'Could not find your account. Please log in again.')
      setSaving(false)
      return
    }

    const { error } = await supabase.from('goals').insert({
      user_id: userId,
      title: title.trim(),
      description: description.trim() || null,
      category,
      priority,
      deadline: deadline.trim() || null,
    })

    setSaving(false)

    if (error) {
      Alert.alert('Error saving goal', error.message)
      return
    }

    resetForm()
    setModalVisible(false)
    fetchGoals()
  }

  async function toggleComplete(goal: Goal) {
    const { error } = await supabase
      .from('goals')
      .update({ is_completed: !goal.is_completed })
      .eq('id', goal.id)

    if (error) {
      Alert.alert('Error', error.message)
      return
    }

    setGoals(prev =>
      prev.map(g => (g.id === goal.id ? { ...g, is_completed: !g.is_completed } : g))
    )
  }

  function confirmDelete(goal: Goal) {
    Alert.alert(
      'Delete Goal',
      `Are you sure you want to delete "${goal.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteGoal(goal.id) },
      ]
    )
  }

  async function deleteGoal(id: string) {
    const { error } = await supabase.from('goals').delete().eq('id', id)
    if (error) {
      Alert.alert('Error', error.message)
      return
    }
    setGoals(prev => prev.filter(g => g.id !== id))
  }

  const filteredGoals = goals.filter(g => {
    if (filter === 'active') return !g.is_completed
    if (filter === 'completed') return g.is_completed
    return true
  })

  function renderGoal({ item }: { item: Goal }) {
    return (
      <View style={styles.card}>
        <TouchableOpacity
          style={styles.checkbox}
          onPress={() => toggleComplete(item)}
        >
          {item.is_completed ? (
            <View style={[styles.checkboxInner, { backgroundColor: Colors.success }]}>
              <Ionicons name="checkmark" size={16} color="#fff" />
            </View>
          ) : (
            <View style={styles.checkboxInner} />
          )}
        </TouchableOpacity>

        <View style={styles.cardContent}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.categoryEmoji}>{CATEGORY_ICONS[item.category] || '⭐'}</Text>
            <Text
              style={[
                styles.cardTitle,
                item.is_completed && { textDecorationLine: 'line-through', color: Colors.subtext },
              ]}
            >
              {item.title}
            </Text>
          </View>

          {item.description ? (
            <Text style={styles.cardDescription}>{item.description}</Text>
          ) : null}

          <View style={styles.tagRow}>
            <View style={[styles.priorityDot, { backgroundColor: PRIORITY_COLORS[item.priority] }]} />
            <Text style={styles.tagText}>{item.priority} priority</Text>
            {item.deadline ? (
              <>
                <Text style={styles.tagDivider}>•</Text>
                <Text style={styles.tagText}>{item.deadline}</Text>
              </>
            ) : null}
          </View>
        </View>

        <TouchableOpacity style={styles.deleteButton} onPress={() => confirmDelete(item)}>
          <Ionicons name="trash-outline" size={20} color={Colors.subtext} />
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🎯 Goals</Text>
        <Text style={styles.headerSubtitle}>
          {goals.filter(g => !g.is_completed).length} active · {goals.filter(g => g.is_completed).length} completed
        </Text>
      </View>

      <View style={styles.filterRow}>
        {(['all', 'active', 'completed'] as const).map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.filterChip, filter === f && styles.filterChipActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterChipText, filter === f && styles.filterChipTextActive]}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator color={Colors.primary} size="large" />
        </View>
      ) : filteredGoals.length === 0 ? (
        <View style={styles.centerBox}>
          <Text style={styles.emptyEmoji}>🎯</Text>
          <Text style={styles.emptyText}>
            {filter === 'completed' ? 'No completed goals yet' : 'No goals yet — add your first one!'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredGoals}
          keyExtractor={item => item.id}
          renderItem={renderGoal}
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
              <Text style={styles.modalTitle}>New Goal</Text>
              <TouchableOpacity onPress={() => { setModalVisible(false); resetForm() }}>
                <Ionicons name="close" size={26} color={Colors.subtext} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.label}>Title</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Save ₹500 this month"
                placeholderTextColor={Colors.subtext}
                value={title}
                onChangeText={setTitle}
              />

              <Text style={styles.label}>Description (optional)</Text>
              <TextInput
                style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
                placeholder="Add more detail..."
                placeholderTextColor={Colors.subtext}
                value={description}
                onChangeText={setDescription}
                multiline
              />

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

              <Text style={styles.label}>Priority</Text>
              <View style={styles.priorityRow}>
                {PRIORITIES.map(p => (
                  <TouchableOpacity
                    key={p}
                    style={[
                      styles.priorityPill,
                      priority === p && { backgroundColor: PRIORITY_COLORS[p], borderColor: PRIORITY_COLORS[p] },
                    ]}
                    onPress={() => setPriority(p)}
                  >
                    <Text style={[styles.pillText, priority === p && { color: '#fff' }]}>
                      {p.charAt(0).toUpperCase() + p.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Deadline (optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={Colors.subtext}
                value={deadline}
                onChangeText={setDeadline}
              />

              <TouchableOpacity
                style={[styles.saveButton, saving && { opacity: 0.7 }]}
                onPress={handleAddGoal}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.saveButtonText}>Save Goal</Text>
                )}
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
  header: { paddingHorizontal: 24, paddingTop: 60, paddingBottom: 16 },
  headerTitle: { fontSize: 28, fontWeight: '700', color: Colors.text },
  headerSubtitle: { fontSize: 14, color: Colors.subtext, marginTop: 4 },

  filterRow: { flexDirection: 'row', paddingHorizontal: 24, gap: 10, marginBottom: 12 },
  filterChip: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
    backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border,
  },
  filterChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterChipText: { color: Colors.subtext, fontWeight: '600', fontSize: 13 },
  filterChipTextActive: { color: '#fff' },

  listContent: { paddingHorizontal: 24, paddingBottom: 100 },

  card: {
    flexDirection: 'row', backgroundColor: Colors.card, borderRadius: 18,
    padding: 16, marginBottom: 12, borderWidth: 1, borderColor: Colors.border,
    alignItems: 'flex-start',
  },
  checkbox: { marginRight: 12, marginTop: 2 },
  checkboxInner: {
    width: 24, height: 24, borderRadius: 12, borderWidth: 2,
    borderColor: Colors.primary, alignItems: 'center', justifyContent: 'center',
  },
  cardContent: { flex: 1 },
  cardHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  categoryEmoji: { fontSize: 16 },
  cardTitle: { fontSize: 16, fontWeight: '600', color: Colors.text, flex: 1 },
  cardDescription: { fontSize: 13, color: Colors.subtext, marginBottom: 6 },
  tagRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  priorityDot: { width: 8, height: 8, borderRadius: 4 },
  tagText: { fontSize: 12, color: Colors.subtext, textTransform: 'capitalize' },
  tagDivider: { fontSize: 12, color: Colors.subtext },
  deleteButton: { padding: 4, marginLeft: 8 },

  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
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
    backgroundColor: Colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28,
    padding: 24, maxHeight: '88%',
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 22, fontWeight: '700', color: Colors.text },

  label: { fontSize: 13, fontWeight: '600', color: Colors.subtext, marginBottom: 6, marginTop: 14 },
  input: {
    backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border,
    borderRadius: 14, padding: 14, fontSize: 15, color: Colors.text,
  },

  pill: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18, marginRight: 8,
    backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border,
  },
  pillActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  pillText: { fontSize: 13, color: Colors.text, fontWeight: '500' },
  pillTextActive: { color: '#fff' },

  priorityRow: { flexDirection: 'row', gap: 8 },
  priorityPill: {
    flex: 1, paddingVertical: 10, borderRadius: 14, alignItems: 'center',
    backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border,
  },

  saveButton: {
    backgroundColor: Colors.primary, borderRadius: 16, padding: 18,
    alignItems: 'center', marginTop: 24,
  },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
})
