import { View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator, TextInput, Modal, Animated } from 'react-native'
import { Colors } from '../../constants/colors'
import { useState, useCallback, useRef, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { useFocusEffect, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

const QUOTES = [
  "She believed she could, so she did. 💫",
  "Progress, not perfection. 🌱",
  "Every day is a fresh start. ✨",
  "Small steps every day. 🚀",
  "You are stronger than you think. 💪",
  "Dream it. Plan it. Do it. 🎯",
  "Your only limit is you. 🔥",
]

// Simple confetti component
function Confetti({ visible }: { visible: boolean }) {
  const particles = useRef(
    Array.from({ length: 20 }, (_, i) => ({
      x: useRef(new Animated.Value(Math.random() * 300)).current,
      y: useRef(new Animated.Value(-20)).current,
      opacity: useRef(new Animated.Value(1)).current,
      color: ['#7B5CFF', '#C254A8', '#FFB347', '#6BCB77', '#FF9F9F', '#C8B8FF'][i % 6],
      size: Math.random() * 8 + 6,
    }))
  ).current

  useEffect(() => {
    if (!visible) return
    particles.forEach((p, i) => {
      p.y.setValue(-20)
      p.opacity.setValue(1)
      Animated.parallel([
        Animated.timing(p.y, { toValue: 400 + Math.random() * 200, duration: 1500 + Math.random() * 500, useNativeDriver: true }),
        Animated.timing(p.opacity, { toValue: 0, duration: 1500, useNativeDriver: true }),
      ]).start()
    })
  }, [visible])

  if (!visible) return null
  return (
    <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
      {particles.map((p, i) => (
        <Animated.View key={i} style={{ position: 'absolute', left: p.x, transform: [{ translateY: p.y }], opacity: p.opacity, width: p.size, height: p.size, borderRadius: p.size / 2, backgroundColor: p.color }} />
      ))}
    </View>
  )
}

// Progress ring component
function ProgressRing({ percent, size = 100, stroke = 10, color = Colors.primary }: { percent: number, size?: number, stroke?: number, color?: string }) {
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const filled = circumference * (1 - percent / 100)
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: stroke, borderColor: Colors.border }} />
      <View style={{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: stroke, borderColor: color, borderRightColor: 'transparent', borderBottomColor: percent > 50 ? color : 'transparent', transform: [{ rotate: `${(percent / 100) * 360}deg` }] }} />
      <Text style={{ fontSize: 18, fontWeight: '900', color }}>{percent}%</Text>
    </View>
  )
}

export default function HomeScreen() {
  const router = useRouter()
  const [userName, setUserName] = useState('')
  const [currentTime, setCurrentTime] = useState(new Date())
  const [loading, setLoading] = useState(true)
  const [selectedMood, setSelectedMood] = useState<number | null>(null)
  const [showConfetti, setShowConfetti] = useState(false)
  const [quickTask, setQuickTask] = useState('')
  const [showQuickAdd, setShowQuickAdd] = useState(false)
  const [addingTask, setAddingTask] = useState(false)

  const [habitsTotal, setHabitsTotal] = useState(0)
  const [habitsDoneToday, setHabitsDoneToday] = useState(0)
  const [goalsTotal, setGoalsTotal] = useState(0)
  const [goalsDone, setGoalsDone] = useState(0)
  const [tasksTotal, setTasksTotal] = useState(0)
  const [tasksDone, setTasksDone] = useState(0)
  const [todayHabits, setTodayHabits] = useState<any[]>([])
  const [todayTasks, setTodayTasks] = useState<any[]>([])
  const [longestStreak, setLongestStreak] = useState(0)
  const streakAnim = useRef(new Animated.Value(1)).current

  const today = new Date().toISOString().split('T')[0]
  const quote = QUOTES[new Date().getDay() % QUOTES.length]

  useFocusEffect(useCallback(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    fetchDashboardData()
    return () => clearInterval(timer)
  }, []))

  async function fetchDashboardData() {
    setLoading(true)
    const { data: userData } = await supabase.auth.getUser()
    const user = userData.user
    if (!user) return
    if (user.user_metadata?.name) setUserName(user.user_metadata.name)

    const [habitsRes, completionsRes, goalsRes, tasksRes] = await Promise.all([
      supabase.from('habits').select('*').eq('user_id', user.id),
      supabase.from('habit_completions').select('habit_id').eq('user_id', user.id).eq('completed_date', today),
      supabase.from('goals').select('*').eq('user_id', user.id),
      supabase.from('tasks').select('*').eq('user_id', user.id).eq('task_date', today),
    ])

    const habits = habitsRes.data || []
    const completions = completionsRes.data || []
    const goals = goalsRes.data || []
    const tasks = tasksRes.data || []
    const doneHabitIds = new Set(completions.map((c: any) => c.habit_id))
    const best = habits.reduce((max: number, h: any) => Math.max(max, h.current_streak || 0), 0)

    setHabitsTotal(habits.length)
    setHabitsDoneToday(completions.length)
    setGoalsTotal(goals.length)
    setGoalsDone(goals.filter((g: any) => g.is_completed).length)
    setTasksTotal(tasks.length)
    setTasksDone(tasks.filter((t: any) => t.is_completed).length)
    setTodayHabits(habits.slice(0, 4).map((h: any) => ({ ...h, done_today: doneHabitIds.has(h.id) })))
    setTodayTasks(tasks.slice(0, 4))
    setLongestStreak(best)
    setLoading(false)
  }

  async function toggleTask(task: any) {
    await supabase.from('tasks').update({ is_completed: !task.is_completed }).eq('id', task.id)
    if (!task.is_completed) {
      triggerConfetti()
    }
    setTodayTasks(prev => prev.map(t => t.id === task.id ? { ...t, is_completed: !t.is_completed } : t))
    setTasksDone(prev => task.is_completed ? prev - 1 : prev + 1)
  }

  function triggerConfetti() {
    setShowConfetti(true)
    setTimeout(() => setShowConfetti(false), 2000)
    Animated.sequence([
      Animated.timing(streakAnim, { toValue: 1.3, duration: 150, useNativeDriver: true }),
      Animated.timing(streakAnim, { toValue: 1, duration: 150, useNativeDriver: true }),
    ]).start()
  }

  async function handleQuickAddTask() {
    if (!quickTask.trim()) return
    setAddingTask(true)
    const { data: userData } = await supabase.auth.getUser()
    const userId = userData.user?.id
    if (!userId) { setAddingTask(false); return }
    const { data, error } = await supabase.from('tasks').insert({ user_id: userId, title: quickTask.trim(), task_date: today }).select().single()
    if (!error && data) {
      setTodayTasks(prev => [...prev.slice(0, 3), data])
      setTasksTotal(prev => prev + 1)
    }
    setQuickTask('')
    setAddingTask(false)
    setShowQuickAdd(false)
  }

  function getGreeting() {
    const h = currentTime.getHours()
    if (h < 12) return 'Good Morning'
    if (h < 17) return 'Good Afternoon'
    return 'Good Evening'
  }

  function getScore() {
    const total = habitsTotal + tasksTotal
    const done = habitsDoneToday + tasksDone
    if (total === 0) return 0
    return Math.round((done / total) * 100)
  }

  const score = getScore()
  const scoreEmoji = score === 100 ? '🏆' : score >= 75 ? '🔥' : score >= 50 ? '💪' : score >= 25 ? '🌱' : '☀️'

  const MORE_ITEMS = [
    { label: 'Finance', emoji: '💰', route: '/(tabs)/finance', color: '#FFF3E0' },
    { label: 'Wellness', emoji: '🧘', route: '/(tabs)/wellness', color: '#E8F5E9' },
    { label: 'Statistics', emoji: '📊', route: '/(tabs)/statistics', color: '#EDE7F6' },
    { label: 'AI Coach', emoji: '🏆', route: '/(tabs)/aicoach', color: '#FCE4EC' },
  ]

  return (
    <View style={{ flex: 1 }}>
      <Confetti visible={showConfetti} />
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {/* Purple Header */}
        <View style={styles.header}>
          <View style={styles.topBlob} />
          <View style={styles.topBlob2} />
          <View style={styles.headerContent}>
            <View>
              <Text style={styles.greeting}>{getGreeting()}{userName ? `, ${userName}` : ''} ✨</Text>
              <Text style={styles.date}>{currentTime.toLocaleDateString('en-IN', { weekday: 'long', month: 'long', day: 'numeric' })}</Text>
            </View>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{userName ? userName.charAt(0).toUpperCase() : '✦'}</Text>
            </View>
          </View>
          <View style={styles.quoteCard}>
            <Text style={styles.quoteText}>"{quote}"</Text>
          </View>
        </View>

        <View style={styles.body}>
          {loading ? (
            <View style={styles.loadingBox}><ActivityIndicator color={Colors.primary} size="large" /></View>
          ) : (
            <>
              {/* Score + Ring + Streak row */}
              <View style={styles.heroRow}>
                <View style={styles.scoreCard}>
                  <Text style={styles.scoreLabel}>Today's Score</Text>
                  <Text style={styles.scoreNum}>{score}%</Text>
                  <Text style={styles.scoreMsg}>{score === 100 ? 'Perfect! 🎉' : score >= 75 ? 'Almost there!' : score >= 50 ? 'Good progress!' : 'Keep going!'}</Text>
                </View>

                <View style={styles.ringCard}>
                  <ProgressRing percent={score} size={90} stroke={9} color={Colors.primary} />
                </View>

                <Animated.View style={[styles.streakCard, { transform: [{ scale: streakAnim }] }]}>
                  <Text style={styles.streakFire}>🔥</Text>
                  <Text style={styles.streakNum}>{longestStreak}</Text>
                  <Text style={styles.streakLabel}>Day{'\n'}Streak</Text>
                </Animated.View>
              </View>

              {/* Stats */}
              <View style={styles.statsRow}>
                {[
                  { emoji: '✅', val: `${habitsDoneToday}/${habitsTotal}`, label: 'Habits', color: Colors.primary },
                  { emoji: '🎯', val: `${goalsDone}/${goalsTotal}`, label: 'Goals', color: Colors.secondary },
                  { emoji: '📋', val: `${tasksDone}/${tasksTotal}`, label: 'Tasks', color: Colors.success },
                  { emoji: '⭐', val: `${score}%`, label: 'Score', color: Colors.warning },
                ].map((s, i) => (
                  <View key={i} style={[styles.statCard, { borderTopColor: s.color }]}>
                    <Text style={styles.statEmoji}>{s.emoji}</Text>
                    <Text style={styles.statVal}>{s.val}</Text>
                    <Text style={styles.statLabel}>{s.label}</Text>
                  </View>
                ))}
              </View>

              {/* Today's Habits */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Today's Habits 🌟</Text>
                {todayHabits.length === 0
                  ? <Text style={styles.emptyHint}>No habits yet — add some in the Habits tab!</Text>
                  : todayHabits.map(habit => (
                    <View key={habit.id} style={styles.habitItem}>
                      <View style={styles.habitLeft}>
                        <Text style={styles.habitEmoji}>{habit.icon}</Text>
                        <Text style={[styles.habitName, habit.done_today && styles.strikethrough]}>{habit.title}</Text>
                      </View>
                      <View style={[styles.check, habit.done_today && styles.checkDone]}>
                        {habit.done_today && <Text style={styles.checkMark}>✓</Text>}
                      </View>
                    </View>
                  ))
                }
              </View>

              {/* Today's Tasks + Quick Add */}
              <View style={styles.section}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.sectionTitle}>Today's Tasks 📋</Text>
                  <TouchableOpacity style={styles.addBtn} onPress={() => setShowQuickAdd(true)}>
                    <Ionicons name="add" size={18} color="#fff" />
                  </TouchableOpacity>
                </View>
                {todayTasks.length === 0
                  ? <Text style={styles.emptyHint}>Tap + to add a task for today!</Text>
                  : todayTasks.map(task => (
                    <TouchableOpacity key={task.id} style={styles.taskItem} onPress={() => toggleTask(task)}>
                      <View style={[styles.check, task.is_completed && styles.taskCheckDone]}>
                        {task.is_completed && <Text style={styles.checkMark}>✓</Text>}
                      </View>
                      <Text style={[styles.taskTitle, task.is_completed && styles.strikethrough]}>{task.title}</Text>
                    </TouchableOpacity>
                  ))
                }
              </View>

              {/* Mood */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>How are you feeling? 💭</Text>
                <View style={styles.moodRow}>
                  {['😢', '😔', '😐', '😊', '🤩'].map((mood, i) => (
                    <TouchableOpacity key={i} style={[styles.moodBtn, selectedMood === i && styles.moodBtnActive]} onPress={() => setSelectedMood(i)}>
                      <Text style={styles.moodEmoji}>{mood}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                {selectedMood !== null && (
                  <Text style={styles.moodMsg}>{['Hang in there 💙', 'It gets better 🌤', 'Not bad! 🙂', 'Great to hear! 😊', 'Amazing! 🌟'][selectedMood]}</Text>
                )}
              </View>

              {/* More */}
              <Text style={styles.moreTitle}>Explore More ✦</Text>
              <View style={styles.moreGrid}>
                {MORE_ITEMS.map((item, i) => (
                  <TouchableOpacity key={i} style={[styles.moreCard, { backgroundColor: item.color }]} onPress={() => router.push(item.route as any)}>
                    <Text style={styles.moreEmoji}>{item.emoji}</Text>
                    <Text style={styles.moreLabel}>{item.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}
        </View>
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Quick Add Task Modal */}
      <Modal visible={showQuickAdd} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Quick Add Task ⚡</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="What do you need to do today?"
              placeholderTextColor={Colors.subtext}
              value={quickTask}
              onChangeText={setQuickTask}
              autoFocus
              onSubmitEditing={handleQuickAddTask}
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => { setShowQuickAdd(false); setQuickTask('') }}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalSave, addingTask && { opacity: 0.7 }]} onPress={handleQuickAddTask} disabled={addingTask}>
                {addingTask ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.modalSaveText}>Add Task</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.primary, paddingHorizontal: 24, paddingTop: 60, paddingBottom: 28, position: 'relative', overflow: 'hidden' },
  topBlob: { position: 'absolute', top: -40, right: -40, width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(255,255,255,0.15)' },
  topBlob2: { position: 'absolute', bottom: -30, left: -20, width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(255,255,255,0.1)' },
  headerContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  greeting: { fontSize: 20, fontWeight: '800', color: '#fff' },
  date: { fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 3 },
  avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(255,255,255,0.25)', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.4)' },
  avatarText: { color: '#fff', fontSize: 20, fontWeight: '800' },
  quoteCard: { backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  quoteText: { color: '#fff', fontSize: 13, fontStyle: 'italic', lineHeight: 20 },
  body: { padding: 20 },
  loadingBox: { height: 300, justifyContent: 'center', alignItems: 'center' },
  heroRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  scoreCard: { flex: 1.4, backgroundColor: Colors.card, borderRadius: 20, padding: 16, justifyContent: 'center', borderWidth: 1.5, borderColor: Colors.border },
  scoreLabel: { fontSize: 11, color: Colors.subtext, fontWeight: '700' },
  scoreNum: { fontSize: 38, fontWeight: '900', color: Colors.primary },
  scoreMsg: { fontSize: 11, color: Colors.text, fontWeight: '600' },
  ringCard: { flex: 1, backgroundColor: Colors.card, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: Colors.border, padding: 8 },
  streakCard: { flex: 0.9, backgroundColor: Colors.primaryLight, borderRadius: 20, alignItems: 'center', justifyContent: 'center', padding: 12, borderWidth: 1.5, borderColor: Colors.border },
  streakFire: { fontSize: 24 },
  streakNum: { fontSize: 26, fontWeight: '900', color: Colors.primary },
  streakLabel: { fontSize: 10, color: Colors.subtext, fontWeight: '700', textAlign: 'center' },
  statsRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  statCard: { flex: 1, backgroundColor: Colors.card, borderRadius: 14, padding: 10, alignItems: 'center', borderWidth: 1.5, borderColor: Colors.border, borderTopWidth: 3 },
  statEmoji: { fontSize: 16, marginBottom: 3 },
  statVal: { fontSize: 12, fontWeight: '800', color: Colors.text },
  statLabel: { fontSize: 8, color: Colors.subtext, marginTop: 2, fontWeight: '700' },
  section: { backgroundColor: Colors.card, borderRadius: 20, padding: 18, marginBottom: 14, borderWidth: 1.5, borderColor: Colors.border },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: Colors.text },
  addBtn: { width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  emptyHint: { fontSize: 13, color: Colors.subtext, textAlign: 'center', paddingVertical: 8 },
  habitItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border },
  habitLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  habitEmoji: { fontSize: 20 },
  habitName: { fontSize: 14, color: Colors.text, fontWeight: '600' },
  check: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: Colors.border, justifyContent: 'center', alignItems: 'center' },
  checkDone: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  taskCheckDone: { backgroundColor: Colors.success, borderColor: Colors.success },
  checkMark: { color: '#fff', fontSize: 12, fontWeight: '800' },
  taskItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border },
  taskTitle: { flex: 1, fontSize: 14, color: Colors.text, fontWeight: '600' },
  strikethrough: { textDecorationLine: 'line-through', color: Colors.subtext },
  moodRow: { flexDirection: 'row', justifyContent: 'space-around' },
  moodBtn: { padding: 8, borderRadius: 40 },
  moodBtnActive: { backgroundColor: Colors.primaryLight },
  moodEmoji: { fontSize: 30 },
  moodMsg: { textAlign: 'center', color: Colors.primary, fontWeight: '700', marginTop: 10, fontSize: 13 },
  moreTitle: { fontSize: 15, fontWeight: '800', color: Colors.text, marginBottom: 12 },
  moreGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  moreCard: { width: '47%', borderRadius: 18, padding: 18, alignItems: 'center', gap: 8, borderWidth: 1.5, borderColor: Colors.border },
  moreEmoji: { fontSize: 32 },
  moreLabel: { fontSize: 14, fontWeight: '800', color: Colors.text },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: Colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24 },
  modalTitle: { fontSize: 20, fontWeight: '800', color: Colors.text, marginBottom: 16 },
  modalInput: { backgroundColor: Colors.card, borderWidth: 1.5, borderColor: Colors.border, borderRadius: 16, padding: 16, fontSize: 15, color: Colors.text, marginBottom: 16 },
  modalBtns: { flexDirection: 'row', gap: 12 },
  modalCancel: { flex: 1, padding: 16, borderRadius: 14, borderWidth: 1.5, borderColor: Colors.border, alignItems: 'center' },
  modalCancelText: { color: Colors.subtext, fontWeight: '700' },
  modalSave: { flex: 1, padding: 16, borderRadius: 14, backgroundColor: Colors.primary, alignItems: 'center' },
  modalSaveText: { color: '#fff', fontWeight: '800' },
})
