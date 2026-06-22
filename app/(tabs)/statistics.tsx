import { useState, useCallback } from 'react'
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity } from 'react-native'
import { useFocusEffect } from 'expo-router'
import { supabase } from '../../lib/supabase'
import { Colors } from '../../constants/colors'

export default function StatisticsScreen() {
  const [loading, setLoading] = useState(true)
  const [goalStats, setGoalStats] = useState({ total: 0, done: 0 })
  const [habitStats, setHabitStats] = useState({ total: 0, bestStreak: 0, totalCompletions: 0 })
  const [taskStats, setTaskStats] = useState({ total: 0, done: 0 })
  const [financeStats, setFinanceStats] = useState({ income: 0, expense: 0 })
  const [weeklyHabits, setWeeklyHabits] = useState<{ date: string, count: number }[]>([])
  const [topHabits, setTopHabits] = useState<any[]>([])
  const [selectedTab, setSelectedTab] = useState<'overview' | 'habits' | 'finance'>('overview')

  useFocusEffect(
    useCallback(() => { fetchStats() }, [])
  )

  async function fetchStats() {
    setLoading(true)
    const { data: userData } = await supabase.auth.getUser()
    const userId = userData.user?.id
    if (!userId) return

    // Get last 7 days dates
    const last7 = Array.from({ length: 7 }, (_, i) => {
      const d = new Date()
      d.setDate(d.getDate() - (6 - i))
      return d.toISOString().split('T')[0]
    })

    const [goalsRes, habitsRes, completionsRes, tasksRes, financeRes] = await Promise.all([
      supabase.from('goals').select('*').eq('user_id', userId),
      supabase.from('habits').select('*').eq('user_id', userId),
      supabase.from('habit_completions').select('*').eq('user_id', userId),
      supabase.from('tasks').select('*').eq('user_id', userId),
      supabase.from('finance_entries').select('*').eq('user_id', userId),
    ])

    const goals = goalsRes.data || []
    const habits = habitsRes.data || []
    const completions = completionsRes.data || []
    const tasks = tasksRes.data || []
    const finance = financeRes.data || []

    setGoalStats({ total: goals.length, done: goals.filter(g => g.is_completed).length })
    setTaskStats({ total: tasks.length, done: tasks.filter(t => t.is_completed).length })

    const bestStreak = habits.reduce((max, h) => Math.max(max, h.best_streak || 0), 0)
    setHabitStats({ total: habits.length, bestStreak, totalCompletions: completions.length })

    const income = finance.filter(f => f.type === 'income').reduce((s, f) => s + f.amount, 0)
    const expense = finance.filter(f => f.type === 'expense').reduce((s, f) => s + f.amount, 0)
    setFinanceStats({ income, expense })

    // Weekly habit completions
    const weekly = last7.map(date => ({
      date,
      count: completions.filter(c => c.completed_date === date).length,
    }))
    setWeeklyHabits(weekly)

    // Top habits by streak
    const sorted = [...habits].sort((a, b) => (b.current_streak || 0) - (a.current_streak || 0)).slice(0, 5)
    setTopHabits(sorted)

    setLoading(false)
  }

  function getDayLabel(dateStr: string) {
    const d = new Date(dateStr)
    return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()]
  }

  const maxHabits = Math.max(...weeklyHabits.map(w => w.count), 1)

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>📊 Statistics</Text>
        <Text style={styles.headerSubtitle}>Your progress at a glance</Text>
      </View>

      <View style={styles.tabRow}>
        {(['overview', 'habits', 'finance'] as const).map(t => (
          <TouchableOpacity
            key={t}
            style={[styles.tab, selectedTab === t && styles.tabActive]}
            onPress={() => setSelectedTab(t)}
          >
            <Text style={[styles.tabText, selectedTab === t && styles.tabTextActive]}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator color={Colors.primary} size="large" />
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

          {selectedTab === 'overview' && (
            <>
              {/* Summary Cards */}
              <View style={styles.grid}>
                <View style={[styles.summaryCard, { borderLeftColor: Colors.primary }]}>
                  <Text style={styles.summaryEmoji}>🎯</Text>
                  <Text style={styles.summaryValue}>{goalStats.done}/{goalStats.total}</Text>
                  <Text style={styles.summaryLabel}>Goals Done</Text>
                  <View style={styles.miniBar}>
                    <View style={[styles.miniBarFill, { width: `${goalStats.total ? (goalStats.done / goalStats.total) * 100 : 0}%`, backgroundColor: Colors.primary }]} />
                  </View>
                </View>
                <View style={[styles.summaryCard, { borderLeftColor: Colors.success }]}>
                  <Text style={styles.summaryEmoji}>✅</Text>
                  <Text style={styles.summaryValue}>{habitStats.totalCompletions}</Text>
                  <Text style={styles.summaryLabel}>Habit Check-ins</Text>
                  <Text style={styles.summaryHint}>All time</Text>
                </View>
                <View style={[styles.summaryCard, { borderLeftColor: Colors.warning }]}>
                  <Text style={styles.summaryEmoji}>📋</Text>
                  <Text style={styles.summaryValue}>{taskStats.done}/{taskStats.total}</Text>
                  <Text style={styles.summaryLabel}>Tasks Done</Text>
                  <View style={styles.miniBar}>
                    <View style={[styles.miniBarFill, { width: `${taskStats.total ? (taskStats.done / taskStats.total) * 100 : 0}%`, backgroundColor: Colors.warning }]} />
                  </View>
                </View>
                <View style={[styles.summaryCard, { borderLeftColor: '#E5534B' }]}>
                  <Text style={styles.summaryEmoji}>🔥</Text>
                  <Text style={styles.summaryValue}>{habitStats.bestStreak}</Text>
                  <Text style={styles.summaryLabel}>Best Streak</Text>
                  <Text style={styles.summaryHint}>Days</Text>
                </View>
              </View>

              {/* Overall progress rings */}
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Overall Completion</Text>
                <View style={styles.progressList}>
                  {[
                    { label: 'Goals', value: goalStats.total ? goalStats.done / goalStats.total : 0, color: Colors.primary, emoji: '🎯' },
                    { label: 'Tasks', value: taskStats.total ? taskStats.done / taskStats.total : 0, color: Colors.warning, emoji: '📋' },
                    { label: 'Finance Balance', value: financeStats.income > 0 ? Math.min(1, (financeStats.income - financeStats.expense) / financeStats.income) : 0, color: Colors.success, emoji: '💰' },
                  ].map(item => (
                    <View key={item.label} style={styles.progressRow}>
                      <Text style={styles.progressEmoji}>{item.emoji}</Text>
                      <Text style={styles.progressLabel}>{item.label}</Text>
                      <View style={styles.progressBarBg}>
                        <View style={[styles.progressBarFill, { width: `${Math.max(0, item.value * 100)}%`, backgroundColor: item.color }]} />
                      </View>
                      <Text style={styles.progressPct}>{Math.round(Math.max(0, item.value * 100))}%</Text>
                    </View>
                  ))}
                </View>
              </View>
            </>
          )}

          {selectedTab === 'habits' && (
            <>
              {/* Weekly bar chart */}
              <View style={styles.card}>
                <Text style={styles.cardTitle}>This Week's Habit Completions 📅</Text>
                <View style={styles.barChart}>
                  {weeklyHabits.map((day, i) => (
                    <View key={i} style={styles.barCol}>
                      <Text style={styles.barValue}>{day.count > 0 ? day.count : ''}</Text>
                      <View style={styles.barWrapper}>
                        <View style={[
                          styles.bar,
                          { height: Math.max(4, (day.count / maxHabits) * 120), backgroundColor: day.count > 0 ? Colors.primary : Colors.border }
                        ]} />
                      </View>
                      <Text style={styles.barLabel}>{getDayLabel(day.date)}</Text>
                    </View>
                  ))}
                </View>
              </View>

              {/* Top habits */}
              <View style={styles.card}>
                <Text style={styles.cardTitle}>🔥 Top Habits by Streak</Text>
                {topHabits.length === 0 ? (
                  <Text style={styles.emptyText}>No habits yet</Text>
                ) : (
                  topHabits.map((habit, i) => (
                    <View key={habit.id} style={styles.topHabitRow}>
                      <Text style={styles.topRank}>#{i + 1}</Text>
                      <Text style={styles.topIcon}>{habit.icon}</Text>
                      <Text style={styles.topName}>{habit.title}</Text>
                      <Text style={styles.topStreak}>🔥 {habit.current_streak} days</Text>
                    </View>
                  ))
                )}
              </View>

              <View style={styles.card}>
                <Text style={styles.cardTitle}>All-Time Stats</Text>
                <View style={styles.statsList}>
                  <View style={styles.statsRow2}>
                    <Text style={styles.statsLabel}>Total Habits</Text>
                    <Text style={styles.statsValue}>{habitStats.total}</Text>
                  </View>
                  <View style={styles.statsRow2}>
                    <Text style={styles.statsLabel}>Total Check-ins</Text>
                    <Text style={styles.statsValue}>{habitStats.totalCompletions}</Text>
                  </View>
                  <View style={styles.statsRow2}>
                    <Text style={styles.statsLabel}>Best Streak Ever</Text>
                    <Text style={styles.statsValue}>🔥 {habitStats.bestStreak} days</Text>
                  </View>
                </View>
              </View>
            </>
          )}

          {selectedTab === 'finance' && (
            <>
              <View style={styles.card}>
                <Text style={styles.cardTitle}>💰 Finance Overview</Text>
                <View style={styles.financeRow}>
                  <View style={styles.financeBox}>
                    <Text style={styles.financeLabel}>Total Income</Text>
                    <Text style={[styles.financeAmount, { color: Colors.success }]}>₹{financeStats.income.toLocaleString('en-IN')}</Text>
                  </View>
                  <View style={styles.financeBox}>
                    <Text style={styles.financeLabel}>Total Expense</Text>
                    <Text style={[styles.financeAmount, { color: '#E5534B' }]}>₹{financeStats.expense.toLocaleString('en-IN')}</Text>
                  </View>
                </View>

                <View style={styles.balanceBox}>
                  <Text style={styles.balanceLabel}>Net Balance</Text>
                  <Text style={[styles.balanceAmount, { color: (financeStats.income - financeStats.expense) >= 0 ? Colors.success : '#E5534B' }]}>
                    {(financeStats.income - financeStats.expense) >= 0 ? '+' : '-'}₹{Math.abs(financeStats.income - financeStats.expense).toLocaleString('en-IN')}
                  </Text>
                </View>

                {/* Income vs Expense bar */}
                <Text style={styles.vsLabel}>Income vs Expense</Text>
                {financeStats.income > 0 && (
                  <View style={styles.vsBar}>
                    <View style={[styles.vsIncome, { flex: financeStats.income }]} />
                    <View style={[styles.vsExpense, { flex: Math.max(financeStats.expense, 0) }]} />
                  </View>
                )}
                <View style={styles.vsLegend}>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: Colors.success }]} />
                    <Text style={styles.legendText}>Income</Text>
                  </View>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: '#E5534B' }]} />
                    <Text style={styles.legendText}>Expense</Text>
                  </View>
                </View>
              </View>

              <View style={styles.card}>
                <Text style={styles.cardTitle}>Savings Rate</Text>
                <Text style={styles.savingsRate}>
                  {financeStats.income > 0
                    ? `${Math.max(0, Math.round(((financeStats.income - financeStats.expense) / financeStats.income) * 100))}%`
                    : '—'
                  }
                </Text>
                <Text style={styles.savingsHint}>of income saved</Text>
                {financeStats.income > 0 && (
                  <View style={styles.savingsBar}>
                    <View style={[styles.savingsBarFill, {
                      width: `${Math.max(0, Math.min(100, ((financeStats.income - financeStats.expense) / financeStats.income) * 100))}%`
                    }]} />
                  </View>
                )}
              </View>
            </>
          )}

          <View style={{ height: 40 }} />
        </ScrollView>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: 24, paddingTop: 60, paddingBottom: 12 },
  headerTitle: { fontSize: 28, fontWeight: '700', color: Colors.text },
  headerSubtitle: { fontSize: 14, color: Colors.subtext, marginTop: 4 },
  tabRow: { flexDirection: 'row', paddingHorizontal: 24, gap: 10, marginBottom: 12 },
  tab: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border },
  tabActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  tabText: { color: Colors.subtext, fontWeight: '600', fontSize: 13 },
  tabTextActive: { color: '#fff' },
  scroll: { paddingHorizontal: 24, paddingBottom: 60 },
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 14 },
  summaryCard: { width: '47%', backgroundColor: Colors.card, borderRadius: 16, padding: 16, borderLeftWidth: 4, borderWidth: 1, borderColor: Colors.border },
  summaryEmoji: { fontSize: 24, marginBottom: 8 },
  summaryValue: { fontSize: 22, fontWeight: '800', color: Colors.text, marginBottom: 2 },
  summaryLabel: { fontSize: 12, color: Colors.subtext, marginBottom: 6 },
  summaryHint: { fontSize: 11, color: Colors.subtext },
  miniBar: { height: 4, backgroundColor: Colors.border, borderRadius: 2, overflow: 'hidden' },
  miniBarFill: { height: 4, borderRadius: 2 },
  card: { backgroundColor: Colors.card, borderRadius: 20, padding: 20, marginBottom: 14, borderWidth: 1, borderColor: Colors.border },
  cardTitle: { fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: 16 },
  progressList: { gap: 14 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  progressEmoji: { fontSize: 18, width: 24 },
  progressLabel: { width: 80, fontSize: 13, color: Colors.text, fontWeight: '500' },
  progressBarBg: { flex: 1, height: 8, backgroundColor: Colors.border, borderRadius: 4, overflow: 'hidden' },
  progressBarFill: { height: 8, borderRadius: 4 },
  progressPct: { width: 36, fontSize: 12, color: Colors.subtext, textAlign: 'right', fontWeight: '600' },
  barChart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 160 },
  barCol: { alignItems: 'center', flex: 1 },
  barValue: { fontSize: 11, color: Colors.primary, fontWeight: '700', marginBottom: 4, height: 16 },
  barWrapper: { height: 120, justifyContent: 'flex-end', alignItems: 'center', width: '100%' },
  bar: { width: '60%', borderRadius: 6 },
  barLabel: { fontSize: 11, color: Colors.subtext, marginTop: 6, fontWeight: '600' },
  topHabitRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 10 },
  topRank: { fontSize: 14, fontWeight: '800', color: Colors.subtext, width: 24 },
  topIcon: { fontSize: 20 },
  topName: { flex: 1, fontSize: 14, fontWeight: '600', color: Colors.text },
  topStreak: { fontSize: 13, color: Colors.warning, fontWeight: '700' },
  statsList: { gap: 2 },
  statsRow2: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.border },
  statsLabel: { fontSize: 14, color: Colors.subtext },
  statsValue: { fontSize: 14, fontWeight: '700', color: Colors.text },
  emptyText: { fontSize: 14, color: Colors.subtext, textAlign: 'center', paddingVertical: 12 },
  financeRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  financeBox: { flex: 1, backgroundColor: Colors.background, borderRadius: 14, padding: 14, alignItems: 'center' },
  financeLabel: { fontSize: 12, color: Colors.subtext, marginBottom: 6 },
  financeAmount: { fontSize: 18, fontWeight: '800' },
  balanceBox: { backgroundColor: Colors.background, borderRadius: 14, padding: 16, alignItems: 'center', marginBottom: 16 },
  balanceLabel: { fontSize: 13, color: Colors.subtext, marginBottom: 4 },
  balanceAmount: { fontSize: 28, fontWeight: '800' },
  vsLabel: { fontSize: 13, color: Colors.subtext, marginBottom: 8 },
  vsBar: { flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden', marginBottom: 8 },
  vsIncome: { backgroundColor: Colors.success },
  vsExpense: { backgroundColor: '#E5534B' },
  vsLegend: { flexDirection: 'row', gap: 16 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 12, color: Colors.subtext },
  savingsRate: { fontSize: 48, fontWeight: '800', color: Colors.primary, textAlign: 'center' },
  savingsHint: { fontSize: 14, color: Colors.subtext, textAlign: 'center', marginBottom: 16 },
  savingsBar: { height: 10, backgroundColor: Colors.border, borderRadius: 5, overflow: 'hidden' },
  savingsBarFill: { height: 10, backgroundColor: Colors.success, borderRadius: 5 },
})
