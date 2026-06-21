import { View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native'
import { Colors } from '../../constants/colors'
import { useState, useCallback } from 'react'
import { supabase } from '../../lib/supabase'
import { useFocusEffect } from 'expo-router'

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

  useFocusEffect(
    useCallback(() => {
      const timer = setInterval(() => setCurrentTime(new Date()), 1000)
      fetchDashboardData()
      return () => clearInterval(timer)
    }, [])
  )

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
    const { error } = await supabase.from('tasks').update({ is_completed: !task.is_completed }).eq('id', task.id)
    if (error) return
    setTodayTasks(prev => prev.map(t => t.id === task.id ? { ...t, is_completed: !t.is_completed } : t))
    setTasksDone(prev => task.is_completed ? prev - 1 : prev + 1)
  }

  function getGreeting() {
    const hour = currentTime.getHours()
    if (hour < 12) return 'Good Morning'
    if (hour < 17) return 'Good Afternoon'
    return 'Good Evening'
  }

  function getScore() {
    const total = habitsTotal + tasksTotal
    const done = habitsDoneToday + tasksDone
    if (total === 0) return 0
    return Math.round((done / total) * 100)
  }

  function getScoreEmoji() {
    const s = getScore()
    if (s === 100) return '🏆'
    if (s >= 75) return '🔥'
    if (s >= 50) return '💪'
    if (s >= 25) return '🌱'
    return '☀️'
  }

  const score = getScore()

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>{getGreeting()}{userName ? `, ${userName}` : ''} ✨</Text>
          <Text style={styles.date}>{currentTime.toLocaleDateString('en-IN', { weekday: 'long', month: 'long', day: 'numeric' })}</Text>
        </View>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{userName ? userName.charAt(0).toUpperCase() : '✨'}</Text>
        </View>
      </View>

      <View style={styles.quoteCard}>
        <Text style={styles.quoteEmoji}>💫</Text>
        <Text style={styles.quoteText}>"{quote}"</Text>
      </View>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator color={Colors.primary} size="large" />
        </View>
      ) : (
        <>
          <View style={styles.scoreCard}>
            <View>
              <Text style={styles.scoreTitle}>Today's Score</Text>
              <Text style={styles.scoreNumber}>{score}%</Text>
              <Text style={styles.scoreSubtext}>{score === 100 ? 'Perfect day! 🎉' : score >= 75 ? 'Almost there!' : score >= 50 ? 'Good progress!' : 'Keep going!'}</Text>
            </View>
            <Text style={styles.scoreBadgeText}>{getScoreEmoji()}</Text>
          </View>

          <View style={styles.statsRow}>
            {[
              { emoji: '✅', value: `${habitsDoneToday}/${habitsTotal}`, label: 'Habits' },
              { emoji: '🎯', value: `${goalsDone}/${goalsTotal}`, label: 'Goals' },
              { emoji: '📋', value: `${tasksDone}/${tasksTotal}`, label: 'Tasks' },
              { emoji: '🔥', value: `${score}%`, label: 'Score' },
            ].map((s, i) => (
              <View key={i} style={styles.statCard}>
                <Text style={styles.statEmoji}>{s.emoji}</Text>
                <Text style={styles.statValue}>{s.value}</Text>
                <Text style={styles.statLabel}>{s.label}</Text>
              </View>
            ))}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Today's Habits 🌟</Text>
            {todayHabits.length === 0 ? <Text style={styles.emptyHint}>No habits yet — add some in the Habits tab!</Text> :
              todayHabits.map(habit => (
                <View key={habit.id} style={styles.habitItem}>
                  <View style={styles.habitLeft}>
                    <Text style={styles.habitEmoji}>{habit.icon}</Text>
                    <Text style={[styles.habitName, habit.done_today && styles.strikethrough]}>{habit.title}</Text>
                  </View>
                  <View style={[styles.habitCheck, habit.done_today && styles.habitCheckDone]}>
                    {habit.done_today && <Text style={styles.checkMark}>✓</Text>}
                  </View>
                </View>
              ))
            }
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Today's Tasks 📋</Text>
            {todayTasks.length === 0 ? <Text style={styles.emptyHint}>No tasks for today yet.</Text> :
              todayTasks.map(task => (
                <TouchableOpacity key={task.id} style={styles.taskItem} onPress={() => toggleTask(task)}>
                  <View style={[styles.taskCheck, task.is_completed && styles.taskCheckDone]}>
                    {task.is_completed && <Text style={styles.checkMark}>✓</Text>}
                  </View>
                  <Text style={[styles.taskTitle, task.is_completed && styles.strikethrough]}>{task.title}</Text>
                </TouchableOpacity>
              ))
            }
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>How are you feeling? 💭</Text>
            <View style={styles.moodRow}>
              {['😢', '😔', '😐', '😊', '🤩'].map((mood, index) => (
                <TouchableOpacity key={index} style={[styles.moodButton, selectedMood === index && styles.moodButtonActive]} onPress={() => setSelectedMood(index)}>
                  <Text style={styles.moodEmoji}>{mood}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {selectedMood !== null && (
              <Text style={styles.moodConfirm}>{['Hang in there 💙', 'It gets better 🌤', 'Not bad! 🙂', 'Great to hear! 😊', 'Amazing! Keep it up! 🌟'][selectedMood]}</Text>
            )}
          </View>
        </>
      )}
      <View style={{ height: 40 }} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, padding: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 50, marginBottom: 24 },
  greeting: { fontSize: 22, fontWeight: '700', color: Colors.text },
  date: { fontSize: 14, color: Colors.subtext, marginTop: 4 },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center' },
  avatarText: { color: '#fff', fontSize: 20, fontWeight: '700' },
  quoteCard: { backgroundColor: Colors.primary, borderRadius: 20, padding: 20, marginBottom: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  quoteEmoji: { fontSize: 24 },
  quoteText: { flex: 1, color: '#fff', fontSize: 14, fontStyle: 'italic', fontWeight: '500' },
  loadingBox: { height: 300, justifyContent: 'center', alignItems: 'center' },
  scoreCard: { backgroundColor: Colors.card, borderRadius: 20, padding: 20, marginBottom: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8 },
  scoreTitle: { fontSize: 14, color: Colors.subtext },
  scoreNumber: { fontSize: 48, fontWeight: '800', color: Colors.primary },
  scoreSubtext: { fontSize: 14, color: Colors.text },
  scoreBadgeText: { fontSize: 48 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  statCard: { flex: 1, backgroundColor: Colors.card, borderRadius: 16, padding: 12, alignItems: 'center', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8 },
  statEmoji: { fontSize: 20, marginBottom: 4 },
  statValue: { fontSize: 15, fontWeight: '700', color: Colors.text },
  statLabel: { fontSize: 10, color: Colors.subtext, marginTop: 2 },
  section: { backgroundColor: Colors.card, borderRadius: 20, padding: 20, marginBottom: 16, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: 14 },
  emptyHint: { fontSize: 13, color: Colors.subtext, textAlign: 'center', paddingVertical: 8 },
  habitItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border },
  habitLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  habitEmoji: { fontSize: 20 },
  habitName: { fontSize: 14, color: Colors.text, fontWeight: '500' },
  habitCheck: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: Colors.border, justifyContent: 'center', alignItems: 'center' },
  habitCheckDone: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  checkMark: { color: '#fff', fontSize: 12, fontWeight: '700' },
  taskItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border },
  taskCheck: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: Colors.border, justifyContent: 'center', alignItems: 'center' },
  taskCheckDone: { backgroundColor: Colors.success, borderColor: Colors.success },
  taskTitle: { flex: 1, fontSize: 14, color: Colors.text, fontWeight: '500' },
  strikethrough: { textDecorationLine: 'line-through', color: Colors.subtext },
  moodRow: { flexDirection: 'row', justifyContent: 'space-around' },
  moodButton: { padding: 8, borderRadius: 40 },
  moodButtonActive: { backgroundColor: Colors.border },
  moodEmoji: { fontSize: 32 },
  moodConfirm: { textAlign: 'center', color: Colors.primary, fontWeight: '600', marginTop: 10, fontSize: 14 },
})
