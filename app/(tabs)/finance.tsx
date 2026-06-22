import { useState, useCallback } from 'react'
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, Modal,
  TextInput, ScrollView, ActivityIndicator, Alert, KeyboardAvoidingView, Platform
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect } from 'expo-router'
import { supabase } from '../../lib/supabase'
import { Colors } from '../../constants/colors'

type Entry = {
  id: string
  type: 'income' | 'expense'
  amount: number
  category: string
  note: string | null
  entry_date: string
  created_at: string
}

const EXPENSE_CATS = ['Food', 'Transport', 'Shopping', 'Bills', 'Health', 'Education', 'Entertainment', 'Other']
const INCOME_CATS = ['Salary', 'Freelance', 'Business', 'Gift', 'Investment', 'Other']

const CAT_ICONS: Record<string, string> = {
  Food: '🍔', Transport: '🚗', Shopping: '🛍️', Bills: '📄', Health: '💊',
  Education: '📚', Entertainment: '🎬', Other: '💸',
  Salary: '💼', Freelance: '💻', Business: '🚀', Gift: '🎁', Investment: '📈',
}

export default function FinanceScreen() {
  const [entries, setEntries] = useState<Entry[]>([])
  const [loading, setLoading] = useState(true)
  const [modalVisible, setModalVisible] = useState(false)
  const [saving, setSaving] = useState(false)
  const [filter, setFilter] = useState<'all' | 'income' | 'expense'>('all')

  // form
  const [type, setType] = useState<'income' | 'expense'>('expense')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('Food')
  const [note, setNote] = useState('')
  const [entryDate, setEntryDate] = useState(new Date().toISOString().split('T')[0])

  async function fetchEntries() {
    setLoading(true)
    const { data: userData } = await supabase.auth.getUser()
    const userId = userData.user?.id
    if (!userId) return

    const { data, error } = await supabase
      .from('finance_entries')
      .select('*')
      .eq('user_id', userId)
      .order('entry_date', { ascending: false })

    if (error) Alert.alert('Error', error.message)
    else setEntries(data || [])
    setLoading(false)
  }

  useFocusEffect(useCallback(() => { fetchEntries() }, []))

  function resetForm() {
    setType('expense'); setAmount(''); setCategory('Food'); setNote('')
    setEntryDate(new Date().toISOString().split('T')[0])
  }

  async function handleSave() {
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      Alert.alert('Invalid amount', 'Please enter a valid amount.')
      return
    }
    setSaving(true)
    const { data: userData } = await supabase.auth.getUser()
    const userId = userData.user?.id
    if (!userId) { setSaving(false); return }

    const { error } = await supabase.from('finance_entries').insert({
      user_id: userId,
      type,
      amount: Number(amount),
      category,
      note: note.trim() || null,
      entry_date: entryDate,
    })

    setSaving(false)
    if (error) { Alert.alert('Error', error.message); return }
    resetForm()
    setModalVisible(false)
    fetchEntries()
  }

  function confirmDelete(entry: Entry) {
    Alert.alert('Delete Entry', 'Remove this transaction?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteEntry(entry.id) },
    ])
  }

  async function deleteEntry(id: string) {
    const { error } = await supabase.from('finance_entries').delete().eq('id', id)
    if (error) { Alert.alert('Error', error.message); return }
    setEntries(prev => prev.filter(e => e.id !== id))
  }

  const totalIncome = entries.filter(e => e.type === 'income').reduce((s, e) => s + e.amount, 0)
  const totalExpense = entries.filter(e => e.type === 'expense').reduce((s, e) => s + e.amount, 0)
  const balance = totalIncome - totalExpense

  const filtered = entries.filter(e => filter === 'all' ? true : e.type === filter)

  const cats = type === 'income' ? INCOME_CATS : EXPENSE_CATS

  function renderEntry({ item }: { item: Entry }) {
    const isIncome = item.type === 'income'
    return (
      <View style={styles.entryCard}>
        <View style={styles.entryIconBox}>
          <Text style={styles.entryIcon}>{CAT_ICONS[item.category] || '💸'}</Text>
        </View>
        <View style={styles.entryContent}>
          <Text style={styles.entryCategory}>{item.category}</Text>
          {item.note ? <Text style={styles.entryNote}>{item.note}</Text> : null}
          <Text style={styles.entryDate}>{item.entry_date}</Text>
        </View>
        <View style={styles.entryRight}>
          <Text style={[styles.entryAmount, { color: isIncome ? Colors.success : '#E5534B' }]}>
            {isIncome ? '+' : '-'}₹{item.amount.toLocaleString('en-IN')}
          </Text>
          <TouchableOpacity onPress={() => confirmDelete(item)} style={styles.deleteBtn}>
            <Ionicons name="trash-outline" size={16} color={Colors.subtext} />
          </TouchableOpacity>
        </View>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>💰 Finance</Text>
        <Text style={styles.headerSubtitle}>Track your money</Text>
      </View>

      {/* Summary Cards */}
      <View style={styles.summaryRow}>
        <View style={[styles.summaryCard, { borderColor: Colors.success + '44' }]}>
          <Text style={styles.summaryLabel}>Income</Text>
          <Text style={[styles.summaryAmount, { color: Colors.success }]}>
            ₹{totalIncome.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.summaryCard, { borderColor: '#E5534B44' }]}>
          <Text style={styles.summaryLabel}>Expense</Text>
          <Text style={[styles.summaryAmount, { color: '#E5534B' }]}>
            ₹{totalExpense.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.summaryCard, { borderColor: Colors.primary + '44' }]}>
          <Text style={styles.summaryLabel}>Balance</Text>
          <Text style={[styles.summaryAmount, { color: balance >= 0 ? Colors.primary : '#E5534B' }]}>
            ₹{Math.abs(balance).toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      {/* Filter */}
      <View style={styles.filterRow}>
        {(['all', 'income', 'expense'] as const).map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.filterChip, filter === f && styles.filterChipActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator color={Colors.primary} size="large" />
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.centerBox}>
          <Text style={styles.emptyEmoji}>💸</Text>
          <Text style={styles.emptyText}>No entries yet{'\n'}Tap + to add a transaction</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          renderItem={renderEntry}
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
              <Text style={styles.modalTitle}>Add Transaction</Text>
              <TouchableOpacity onPress={() => { setModalVisible(false); resetForm() }}>
                <Ionicons name="close" size={26} color={Colors.subtext} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Type toggle */}
              <View style={styles.typeRow}>
                <TouchableOpacity
                  style={[styles.typeBtn, type === 'expense' && styles.typeBtnExpense]}
                  onPress={() => { setType('expense'); setCategory('Food') }}
                >
                  <Text style={[styles.typeBtnText, type === 'expense' && { color: '#fff' }]}>
                    − Expense
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.typeBtn, type === 'income' && styles.typeBtnIncome]}
                  onPress={() => { setType('income'); setCategory('Salary') }}
                >
                  <Text style={[styles.typeBtnText, type === 'income' && { color: '#fff' }]}>
                    + Income
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.label}>Amount (₹)</Text>
              <TextInput
                style={styles.input}
                placeholder="0"
                placeholderTextColor={Colors.subtext}
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
              />

              <Text style={styles.label}>Category</Text>
              <View style={styles.catGrid}>
                {cats.map(cat => (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.catPill, category === cat && styles.catPillActive]}
                    onPress={() => setCategory(cat)}
                  >
                    <Text style={styles.catIcon}>{CAT_ICONS[cat]}</Text>
                    <Text style={[styles.catText, category === cat && styles.catTextActive]}>{cat}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Note (optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Lunch with team"
                placeholderTextColor={Colors.subtext}
                value={note}
                onChangeText={setNote}
              />

              <Text style={styles.label}>Date</Text>
              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={Colors.subtext}
                value={entryDate}
                onChangeText={setEntryDate}
              />

              <TouchableOpacity
                style={[styles.saveButton, saving && { opacity: 0.7 }]}
                onPress={handleSave}
                disabled={saving}
              >
                {saving
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={styles.saveButtonText}>Save Transaction</Text>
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
  summaryRow: { flexDirection: 'row', paddingHorizontal: 24, gap: 10, marginBottom: 14 },
  summaryCard: { flex: 1, backgroundColor: Colors.card, borderRadius: 16, padding: 12, borderWidth: 1, alignItems: 'center' },
  summaryLabel: { fontSize: 11, color: Colors.subtext, marginBottom: 4, fontWeight: '600' },
  summaryAmount: { fontSize: 14, fontWeight: '800' },
  filterRow: { flexDirection: 'row', paddingHorizontal: 24, gap: 10, marginBottom: 12 },
  filterChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border },
  filterChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterText: { color: Colors.subtext, fontWeight: '600', fontSize: 13 },
  filterTextActive: { color: '#fff' },
  listContent: { paddingHorizontal: 24, paddingBottom: 100 },
  entryCard: { flexDirection: 'row', backgroundColor: Colors.card, borderRadius: 16, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: Colors.border, alignItems: 'center' },
  entryIconBox: { width: 42, height: 42, borderRadius: 12, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  entryIcon: { fontSize: 22 },
  entryContent: { flex: 1 },
  entryCategory: { fontSize: 15, fontWeight: '600', color: Colors.text },
  entryNote: { fontSize: 12, color: Colors.subtext, marginTop: 2 },
  entryDate: { fontSize: 11, color: Colors.subtext, marginTop: 2 },
  entryRight: { alignItems: 'flex-end', gap: 6 },
  entryAmount: { fontSize: 15, fontWeight: '700' },
  deleteBtn: { padding: 2 },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyEmoji: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 15, color: Colors.subtext, textAlign: 'center' },
  fab: { position: 'absolute', right: 24, bottom: 24, width: 56, height: 56, borderRadius: 28, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', elevation: 4, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 6, shadowOffset: { width: 0, height: 3 } },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: Colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 22, fontWeight: '700', color: Colors.text },
  typeRow: { flexDirection: 'row', gap: 12, marginBottom: 8 },
  typeBtn: { flex: 1, paddingVertical: 12, borderRadius: 14, alignItems: 'center', backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border },
  typeBtnExpense: { backgroundColor: '#E5534B', borderColor: '#E5534B' },
  typeBtnIncome: { backgroundColor: Colors.success, borderColor: Colors.success },
  typeBtnText: { fontWeight: '700', fontSize: 15, color: Colors.text },
  label: { fontSize: 13, fontWeight: '600', color: Colors.subtext, marginBottom: 6, marginTop: 14 },
  input: { backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border, borderRadius: 14, padding: 14, fontSize: 15, color: Colors.text },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border },
  catPillActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  catIcon: { fontSize: 14 },
  catText: { fontSize: 13, color: Colors.text, fontWeight: '500' },
  catTextActive: { color: '#fff' },
  saveButton: { backgroundColor: Colors.primary, borderRadius: 16, padding: 18, alignItems: 'center', marginTop: 24 },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
})
