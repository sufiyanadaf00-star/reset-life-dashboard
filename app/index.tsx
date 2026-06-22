import { useEffect } from 'react'
import { View, ActivityIndicator } from 'react-native'
import { useRouter } from 'expo-router'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { supabase } from '../lib/supabase'
import { Colors } from '../constants/colors'

export default function Index() {
  const router = useRouter()

  useEffect(() => {
    async function checkState() {
      const { data: { session } } = await supabase.auth.getSession()

      if (!session) {
        router.replace('/(auth)/login')
        return
      }

      const onboardingDone = await AsyncStorage.getItem('onboarding_done')
      if (!onboardingDone) {
        router.replace('/onboarding')
      } else {
        router.replace('/(tabs)')
      }
    }
    checkState()
  }, [])

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.background }}>
      <ActivityIndicator size="large" color={Colors.primary} />
    </View>
  )
}
