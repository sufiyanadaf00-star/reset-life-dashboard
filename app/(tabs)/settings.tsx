import { useState, useCallback } from 'react'
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, Modal, KeyboardAvoidingView, Platform
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect, useRouter } from 'expo-router'
import { supabase } from '../../lib/supabase'
import { Colors } from '../../constants/colors'

type IoniconsName = React.ComponentProps<typeof Ionicons>['name']

function SettingRow({
  icon, label, value, onPress, color, rightIcon
}: {
  icon: IoniconsName, label: string, value?: string,
  onPress: () => void, color?: string, rightIcon?: IoniconsName
}) {
  return (
    <TouchableOpacity style={styles.row} onPress={onPress}>
      <View style={[styles.rowIcon, { backgroundColor: (color || Colors.primary) + '20' }]}>
        <Ionicons name={icon} size={20} color={color || Colors.primary} />
      </View>
      <View style={styles.rowContent}>
        <Text style={[styles.rowLabel, color === '#E5534B' && { color }]}>{label}</Text>
        {value ? <Text style={styles.rowValue}>{value}</Text> : null}
      </View>
      <Ionicons name={rightIcon || 'chevron-forward'} size={18} color={Colors.subtext} />
    </TouchableOpacity>
  )
}

export default function SettingsScreen() {
  const router = useRouter()
  const [userName, setUserName] = useState('')
  const [userEmail, setUserEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [nameModal, setNameModal] = useState(false)
  const [newName, setNewName] = useState('')
  const [saving, setSaving] = useState(false)

  async function fetchUser() {
    const { data } = await supabase.auth.getUser()
    const user = data.user
    if (user) {
      setUserName(user.user_metadata?.name || 'User')
      setUserEmail(user.email || '')
    }
    setLoading(false)
  }

  useFocusEffect(useCallback(() => { fetchUser() }, []))

  async function handleUpdateName() {
    if (!newName.trim()) { Alert.alert('Enter a name'); return }
    setSaving(true)
    const { error } = await supabase.auth.updateUser({
      data: { name: newName.trim() }
    })
    setSaving(false)
    if (error) { Alert.alert('Error', error.message); return }
    setUserName(newName.trim())
    setNameModal(false)
    Alert.alert('✅ Updated!', 'Your name has been changed.')
  }

  async function handleLogout() {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out', style: 'destructive', onPress: async () => {
          await supabase.auth.signOut()
          router.replace('/(auth)/login')
        }
      }
    ])
  }

  function handleDeleteAccount() {
    Alert.alert(
      '⚠️ Delete Account',
      'This will permanently delete all your data. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => Alert.alert('Contact Support', 'Please email support to delete your account.') }
      ]
    )
  }

  if (loading) return (
    <View style={styles.centerBox}>
      <ActivityIndicator color={Colors.primary} size="large" />
    </View>
  )

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>⚙️ Settings</Text>
        </View>

        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {userName.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{userName}</Text>
            <Text style={styles.profileEmail}>{userEmail}</Text>
          </View>
        </View>

        {/* Account Section */}
        <Text style={styles.sectionLabel}>ACCOUNT</Text>
        <View style={styles.section}>
          <SettingRow
            icon="person-outline"
            label="Change Name"
            value={userName}
            onPress={() => { setNewName(userName); setNameModal(true) }}
          />
          <View style={styles.divider} />
          <SettingRow
            icon="mail-outline"
            label="Email"
            value={userEmail}
            onPress={() => Alert.alert('Email', 'Email cannot be changed here.')}
          />
        </View>

        {/* App Section */}
        <Text style={styles.sectionLabel}>APP</Text>
        <View style={styles.section}>
          <SettingRow
            icon="notifications-outline"
            label="Notifications"
            onPress={() => Alert.alert('Coming Soon', 'Notification settings coming soon!')}
          />
          <View style={styles.divider} />
          <SettingRow
            icon="moon-outline"
            label="Dark Mode"
            value="Coming soon"
            onPress={() => Alert.alert('Coming Soon', 'Dark mode is coming in the next update!')}
          />
          <View style={styles.divider} />
          <SettingRow
            icon="download-outline"
            label="Export My Data"
            onPress={() => Alert.alert('Coming Soon', 'Data export coming soon!')}
          />
        </View>

        {/* About Section */}
        <Text style={styles.sectionLabel}>ABOUT</Text>
        <View style={styles.section}>
          <SettingRow
            icon="information-circle-outline"
            label="App Version"
            value="1.0.0"
            onPress={() => {}}
            rightIcon="ellipsis-horizontal"
          />
          <View style={styles.divider} />
          <SettingRow
            icon="heart-outline"
            label="Made with ❤️ by Reset"
            onPress={() => {}}
            rightIcon="ellipsis-horizontal"
          />
        </View>

        {/* Danger Zone */}
        <Text style={styles.sectionLabel}>ACCOUNT ACTIONS</Text>
        <View style={styles.section}>
          <SettingRow
            icon="log-out-outline"
            label="Log Out"
            onPress={handleLogout}
            color="#E8A838"
          />
          <View style={styles.divider} />
          <SettingRow
            icon="trash-outline"
            label="Delete Account"
            onPress={handleDeleteAccount}
            color="#E5534B"
          />
        </View>

        <View style={{ height: 60 }} />
      </ScrollView>

      {/* Change Name Modal */}
      <Modal visible={nameModal} animationType="slide" transparent>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Change Name</Text>
              <TouchableOpacity onPress={() => setNameModal(false)}>
                <Ionicons name="close" size={26} color={Colors.subtext} />
              </TouchableOpacity>
            </View>
            <Text style={styles.label}>Your Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your name"
              placeholderTextColor={Colors.subtext}
              value={newName}
              onChangeText={setNewName}
              autoFocus
              autoCapitalize="words"
            />
            <TouchableOpacity
              style={[styles.saveButton, saving && { opacity: 0.7 }]}
              onPress={handleUpdateName}
              disabled={saving}
            >
              {saving
                ? <ActivityIndicator color="#fff" />
                : <Text style={styles.saveButtonText}>Save Name</Text>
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
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.background },
  header: { paddingHorizontal: 24, paddingTop: 60, paddingBottom: 20 },
  headerTitle: { fontSize: 28, fontWeight: '700', color: Colors.text },
  profileCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.card,
    marginHorizontal: 24, borderRadius: 20, padding: 20, marginBottom: 24,
    borderWidth: 1, borderColor: Colors.border, gap: 16,
  },
  avatar: {
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { color: '#fff', fontSize: 26, fontWeight: '700' },
  profileInfo: { flex: 1 },
  profileName: { fontSize: 18, fontWeight: '700', color: Colors.text },
  profileEmail: { fontSize: 13, color: Colors.subtext, marginTop: 4 },
  sectionLabel: {
    fontSize: 11, fontWeight: '700', color: Colors.subtext,
    paddingHorizontal: 24, marginBottom: 8, letterSpacing: 1,
  },
  section: {
    backgroundColor: Colors.card, marginHorizontal: 24, borderRadius: 18,
    marginBottom: 24, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden',
  },
  row: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 14 },
  rowIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  rowContent: { flex: 1 },
  rowLabel: { fontSize: 15, fontWeight: '600', color: Colors.text },
  rowValue: { fontSize: 12, color: Colors.subtext, marginTop: 2 },
  divider: { height: 1, backgroundColor: Colors.border, marginLeft: 66 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: Colors.background, borderTopLeftRadius: 28,
    borderTopRightRadius: 28, padding: 24,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 22, fontWeight: '700', color: Colors.text },
  label: { fontSize: 13, fontWeight: '600', color: Colors.subtext, marginBottom: 8 },
  input: {
    backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border,
    borderRadius: 14, padding: 14, fontSize: 15, color: Colors.text, marginBottom: 16,
  },
  saveButton: { backgroundColor: Colors.primary, borderRadius: 16, padding: 18, alignItems: 'center' },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
})
