import { View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native'
import { Colors } from '../../constants/colors'
import { useState, useCallback } from 'react'
import { supabase } from '../../lib/supabase'
import { useFocusEffect, useRouter } from 'expo-router'

const QUOTES = [
  "She believed she could, so she did. 💫",
  "Progress, not perfection. 🌱",
  "Every day is a fresh start. ✨",
  "Small steps every day. 🚀",
  "You are stronger than you think. 💪",
  "Dream it. Plan it. Do it. 🎯",
  "Your only limit is you. 🔥",
]

export default function HomeScreen() {
  const router = useRouter()
  const [userName, setUserName] = useState('')
  const [currentTime, setCurrentTime] = useState(new Date())
  const [loading, setLoading] = useState(true)
  const [selectedMood, setSelectedMood] = useState<number | null>(null)
  const [habitsTotal, setHabitsTotal] = useState(0)
  const [habitsDoneToday, setHabitsDoneToday] = useState(0)
  const [goalsTotal, setGoalsTotal] = useState(0)
  const [goalsDone, setGoalsDone] = useState(0)
  const [tasksTotal, setTasksTotal] = useState(0)
  const [tasksDone, setTasksDone] = useState(0)
  const [todayHabits, setTodayHabits] = useState<any[]>([])
  const [todayTasks, setTodayTasks] = useState<any[]>([])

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

    setHabitsTotal(habits.length)
    setHabitsDoneToday(completions.length)
    setGoalsTotal(goals.length)
    setGoalsDone(goals.filter((g: any) => g.is_completed).length)
    setTasksTotal(tasks.length)
    setTasksDone(tasks.filter((t: any) => t.is_completed).length)
    setTodayHabits(habits.slice(0, 4).map((h: any) => ({ ...h, done_today: doneHabitIds.has(h.id) })))
    setTodayTasks(tasks.slice(0, 4))
    setLoading(false)
  }

  async function toggleTask(task: any) {
    await supabase.from('tasks').update({ is_completed: !task.is_completed }).eq('id', task.id)
    setTodayTasks(prev => prev.map(t => t.id === task.id ? { ...t, is_completed: !t.is_completed } : t))
    setTasksDone(prev => task.is_completed ? prev - 1 : prev + 1)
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
            {/* Score card */}
            <View style={styles.scoreCard}>
              <View>
                <Text style={styles.scoreLabel}>Today's Score</Text>
                <Text style={styles.scoreNum}>{score}%</Text>
                <Text style={styles.scoreMsg}>{score === 100 ? 'Perfect day! 🎉' : score >= 75 ? 'Almost there!' : score >= 50 ? 'Good progress!' : 'Keep going!'}</Text>
              </View>
              <Text style={styles.scoreBadge}>{scoreEmoji}</Text>
            </View>

            {/* Stats */}
            <View style={styles.statsRow}>
              {[
                { emoji: '✅', val: `${habitsDoneToday}/${habitsTotal}`, label: 'Habits', color: Colors.primary },
                { emoji: '🎯', val: `${goalsDone}/${goalsTotal}`, label: 'Goals', color: Colors.secondary },
                { emoji: '📋', val: `${tasksDone}/${tasksTotal}`, label: 'Tasks', color: Colors.success },
                { emoji: '🔥', val: `${score}%`, label: 'Score', color: Colors.warning },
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

            {/* Today's Tasks */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Today's Tasks 📋</Text>
              {todayTasks.length === 0
                ? <Text style={styles.emptyHint}>No tasks yet.</Text>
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

            {/* More screens */}
            <Text style={styles.moreTitle}>Explore More ✦</Text>
            <View style={styles.moreGrid}>
              {MORE_ITEMS.map((item, i) => (
                <TouchableOpacity
                  key={i}
                  style={[styles.moreCard, { backgroundColor: item.color }]}
                  onPress={() => router.push(item.route as any)}
                >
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
  scoreCard: { backgroundColor: Colors.card, borderRadius: 20, padding: 20, marginBottom: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1.5, borderColor: Colors.border, elevation: 2, shadowColor: Colors.primary, shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  scoreLabel: { fontSize: 13, color: Colors.subtext, fontWeight: '600' },
  scoreNum: { fontSize: 48, fontWeight: '900', color: Colors.primary },
  scoreMsg: { fontSize: 13, color: Colors.text, fontWeight: '600' },
  scoreBadge: { fontSize: 52 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  statCard: { flex: 1, backgroundColor: Colors.card, borderRadius: 14, padding: 10, alignItems: 'center', borderWidth: 1.5, borderColor: Colors.border, borderTopWidth: 3, elevation: 1, shadowColor: Colors.primary, shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  statEmoji: { fontSize: 18, marginBottom: 4 },
  statVal: { fontSize: 13, fontWeight: '800', color: Colors.text },
  statLabel: { fontSize: 9, color: Colors.subtext, marginTop: 2, fontWeight: '600' },
  section: { backgroundColor: Colors.card, borderRadius: 20, padding: 18, marginBottom: 14, borderWidth: 1.5, borderColor: Colors.border },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: Colors.text, marginBottom: 14 },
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
  moreGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 20 },
  moreCard: { width: '47%', borderRadius: 18, padding: 18, alignItems: 'center', gap: 8, borderWidth: 1.5, borderColor: Colors.border },
  moreEmoji: { fontSize: 32 },
  moreLabel: { fontSize: 14, fontWeight: '800', color: Colors.text },
})
