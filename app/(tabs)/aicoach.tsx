import { useState, useRef } from 'react'
import {
  View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, ActivityIndicator
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../constants/colors'

type Message = {
  id: string
  role: 'user' | 'assistant'
  text: string
}

const QUICK_PROMPTS = [
  'Help me plan my day 📅',
  'Motivate me 💪',
  'How to build discipline? 🔥',
  'I\'m feeling lazy today 😴',
  'Give me a morning routine ☀️',
  'How to stay consistent? 🎯',
]

const SYSTEM_PROMPT = `You are a strict but supportive life coach inside an app called "Reset: Life Dashboard". 
Your job is to help users stay disciplined, build habits, achieve goals, manage money, and improve their wellness.
Be direct, motivating, and practical. Keep responses concise (3-5 sentences max unless asked for more).
Use emojis occasionally to keep it engaging. Never be negative — always end on an empowering note.`

export default function AICoachScreen() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '0',
      role: 'assistant',
      text: "Hey! I'm your AI Coach 🏆 I'm here to help you stay disciplined, build better habits, and crush your goals. What's on your mind today?",
    }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const listRef = useRef<FlatList>(null)

  async function sendMessage(text: string) {
    if (!text.trim() || loading) return

    const userMsg: Message = { id: Date.now().toString(), role: 'user', text: text.trim() }
    const newMessages = [...messages, userMsg]
    setMessages(newMessages)
    setInput('')
    setLoading(true)

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-6',
          max_tokens: 1024,
          system: SYSTEM_PROMPT,
          messages: newMessages.map(m => ({
            role: m.role,
            content: m.text,
          })),
        }),
      })

      const data = await response.json()
      const reply = data.content?.[0]?.text || "Sorry, I couldn't respond. Try again!"

      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: reply,
      }])
    } catch (e) {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: "I'm having trouble connecting right now. Check your internet and try again! 💙",
      }])
    }

    setLoading(false)
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100)
  }

  function renderMessage({ item }: { item: Message }) {
    const isUser = item.role === 'user'
    return (
      <View style={[styles.msgRow, isUser && styles.msgRowUser]}>
        {!isUser && (
          <View style={styles.coachAvatar}>
            <Text style={styles.coachAvatarText}>🏆</Text>
          </View>
        )}
        <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleCoach]}>
          <Text style={[styles.bubbleText, isUser && styles.bubbleTextUser]}>{item.text}</Text>
        </View>
      </View>
    )
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🏆 AI Coach</Text>
        <Text style={styles.headerSubtitle}>Your personal accountability partner</Text>
      </View>

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={item => item.id}
        renderItem={renderMessage}
        contentContainerStyle={styles.messageList}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        ListFooterComponent={
          loading ? (
            <View style={styles.typingIndicator}>
              <View style={styles.coachAvatar}>
                <Text style={styles.coachAvatarText}>🏆</Text>
              </View>
              <View style={styles.bubbleCoach}>
                <ActivityIndicator size="small" color={Colors.primary} />
              </View>
            </View>
          ) : null
        }
      />

      {/* Quick prompts — only show at start */}
      {messages.length <= 1 && (
        <View style={styles.quickPrompts}>
          <Text style={styles.quickLabel}>Quick prompts</Text>
          <View style={styles.quickGrid}>
            {QUICK_PROMPTS.map((p, i) => (
              <TouchableOpacity key={i} style={styles.quickChip} onPress={() => sendMessage(p)}>
                <Text style={styles.quickChipText}>{p}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Ask your coach anything..."
          placeholderTextColor={Colors.subtext}
          value={input}
          onChangeText={setInput}
          multiline
          maxLength={500}
          returnKeyType="send"
          onSubmitEditing={() => sendMessage(input)}
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!input.trim() || loading) && styles.sendBtnDisabled]}
          onPress={() => sendMessage(input)}
          disabled={!input.trim() || loading}
        >
          <Ionicons name="send" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: 24, paddingTop: 60, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: Colors.border },
  headerTitle: { fontSize: 28, fontWeight: '700', color: Colors.text },
  headerSubtitle: { fontSize: 14, color: Colors.subtext, marginTop: 4 },
  messageList: { padding: 20, paddingBottom: 10 },
  msgRow: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 14, gap: 10 },
  msgRowUser: { flexDirection: 'row-reverse' },
  coachAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.primary + '22', alignItems: 'center', justifyContent: 'center' },
  coachAvatarText: { fontSize: 18 },
  bubble: { maxWidth: '78%', borderRadius: 18, padding: 14 },
  bubbleCoach: { backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border, borderBottomLeftRadius: 4 },
  bubbleUser: { backgroundColor: Colors.primary, borderBottomRightRadius: 4 },
  bubbleText: { fontSize: 15, color: Colors.text, lineHeight: 22 },
  bubbleTextUser: { color: '#fff' },
  typingIndicator: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14, paddingHorizontal: 4 },
  quickPrompts: { paddingHorizontal: 20, paddingBottom: 8 },
  quickLabel: { fontSize: 12, color: Colors.subtext, fontWeight: '600', marginBottom: 8 },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  quickChip: { paddingHorizontal: 14, paddingVertical: 8, backgroundColor: Colors.card, borderRadius: 20, borderWidth: 1, borderColor: Colors.border },
  quickChipText: { fontSize: 13, color: Colors.text, fontWeight: '500' },
  inputRow: { flexDirection: 'row', padding: 16, gap: 10, alignItems: 'flex-end', borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.background },
  input: { flex: 1, backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, color: Colors.text, maxHeight: 100 },
  sendBtn: { width: 46, height: 46, borderRadius: 23, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  sendBtnDisabled: { opacity: 0.4 },
})
