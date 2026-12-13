import { Image } from 'expo-image'
import * as WebBrowser from 'expo-web-browser'
import { useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useSession } from '@/auth/session'
import { Icon } from '@/components/Icon'
import { Wordmark } from '@/components/Wordmark'
import { gutter, space, type, useColors } from '@/theme'

export default function SignInScreen() {
  const colors = useColors()
  const insets = useSafeAreaInsets()
  const { signIn } = useSession()
  const [accepted, setAccepted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const start = async () => {
    setBusy(true)
    setError(null)
    try {
      setError(await signIn())
    } finally {
      setBusy(false)
    }
  }
  const open = (path: string) => void WebBrowser.openBrowserAsync(`https://tidewell.example${path}`)

  return (
    <View
      style={[
        styles.screen,
        {
          backgroundColor: colors.shell,
          paddingTop: insets.top,
          paddingBottom: insets.bottom + space.xl,
        },
      ]}
    >
      <View style={styles.top}>
        <Wordmark color={colors.onShell} width={102} />
        <Text style={[type.title, styles.lead, { color: colors.onShell }]}>
          Your day in one place: plans, tasks, notes and calendars.
        </Text>
        <Text style={[type.body, { color: colors.onShellMuted }]}>
          Public beta. Sign in with Google to start planning. If you already use tidewell.example,
          everything is here too.
        </Text>
      </View>

      <View style={styles.bottom}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: accepted }}
          onPress={() => setAccepted((value) => !value)}
          style={styles.consent}
        >
          <View
            style={[
              styles.box,
              { borderColor: colors.onShell },
              accepted && { backgroundColor: colors.onShell },
            ]}
          >
            {accepted ? <Icon name="check" color={colors.shell} size={16} /> : null}
          </View>
          <Text style={[type.support, styles.consentText, { color: colors.onShellMuted }]}>
            I confirm that I am at least 18 and agree to the{' '}
            <Text style={[styles.link, { color: colors.onShell }]} onPress={() => open('/terms')}>
              Terms
            </Text>{' '}
            and acknowledge the{' '}
            <Text style={[styles.link, { color: colors.onShell }]} onPress={() => open('/privacy')}>
              Privacy Policy
            </Text>
            .
          </Text>
        </Pressable>

        {error ? (
          <Text accessibilityLiveRegion="polite" style={[type.support, { color: colors.tideOver }]}>
            {error}
          </Text>
        ) : null}

        <View style={styles.action}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sign in with Google"
            accessibilityState={{ disabled: !accepted || busy }}
            disabled={!accepted || busy}
            onPress={start}
            style={{ opacity: accepted && !busy ? 1 : 0.45 }}
          >
            <Image
              source={require('@/assets/images/sign-in-with-google-dark.png')}
              style={styles.google}
              contentFit="contain"
            />
          </Pressable>
          {busy ? <ActivityIndicator color={colors.onShell} /> : null}
        </View>

        <Text style={[type.support, { color: colors.onShellMuted }]}>
          Sign-in shares your Google account identifier, email, name, and profile image with
          Tidewell. Google Calendar access is optional and requested separately when you connect it
          in Settings.
        </Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: gutter, justifyContent: 'space-between' },
  top: { marginTop: 88, gap: space.lg },
  lead: { marginTop: space.xl },
  bottom: { gap: space.xl },
  consent: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start', minHeight: 48 },
  box: {
    width: 22,
    height: 22,
    marginTop: 1,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  consentText: { flex: 1 },
  action: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  google: { width: 216, height: 48 },
  link: { textDecorationLine: 'underline' },
})
