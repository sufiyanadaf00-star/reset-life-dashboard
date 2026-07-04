import { useEffect, useRef } from 'react'
import { View, Text, StyleSheet, Animated, Easing } from 'react-native'
import { useRouter } from 'expo-router'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { supabase } from '../lib/supabase'
import { Colors } from '../constants/colors'

export default function SplashScreen() {
  const router = useRouter()
  const scaleAnim = useRef(new Animated.Value(0)).current
  const fadeAnim = useRef(new Animated.Value(0)).current
  const textFade = useRef(new Animated.Value(0)).current
  const ringAnim = useRef(new Animated.Value(0)).current

  useEffect(() => {
    // Logo pop in
    Animated.sequence([
      Animated.parallel([
        Animated.spring(scaleAnim, { toValue: 1, tension: 60, friction: 6, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      ]),
      Animated.timing(textFade, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.timing(ringAnim, { toValue: 1, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start()

    // Navigate after animation
    setTimeout(async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.replace('/(auth)/login'); return }
      const onboardingDone = await AsyncStorage.getItem('onboarding_done')
      if (!onboardingDone) router.replace('/onboarding')
      else router.replace('/(tabs)')
    }, 2200)
  }, [])

  const ringScale = ringAnim.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.4] })
  const ringOpacity = ringAnim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.6, 0.3, 0] })

  return (
    <View style={styles.container}>
      {/* Animated ring */}
      <Animated.View style={[styles.ring, { transform: [{ scale: ringScale }], opacity: ringOpacity }]} />
      <Animated.View style={[styles.ring2, { transform: [{ scale: ringScale }], opacity: ringOpacity }]} />

      {/* Logo */}
      <Animated.View style={[styles.logoCircle, { transform: [{ scale: scaleAnim }], opacity: fadeAnim }]}>
        <Text style={styles.logoText}>✦</Text>
      </Animated.View>

      {/* App name */}
      <Animated.View style={{ opacity: textFade, alignItems: 'center', marginTop: 24 }}>
        <Text style={styles.appName}>Reset</Text>
        <Text style={styles.tagline}>Your life dashboard 💜</Text>
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 180, height: 180, borderRadius: 90, borderWidth: 2, borderColor: Colors.primary },
  ring2: { position: 'absolute', width: 240, height: 240, borderRadius: 120, borderWidth: 1, borderColor: Colors.primaryMid },
  logoCircle: { width: 100, height: 100, borderRadius: 50, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', shadowColor: Colors.primary, shadowOpacity: 0.5, shadowRadius: 20, shadowOffset: { width: 0, height: 8 }, elevation: 12 },
  logoText: { fontSize: 44, color: '#fff' },
  appName: { fontSize: 40, fontWeight: '900', color: Colors.text, letterSpacing: 1 },
  tagline: { fontSize: 16, color: Colors.subtext, marginTop: 6 },
})
