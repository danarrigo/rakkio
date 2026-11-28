import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import * as SystemUI from 'expo-system-ui'
import { useEffect, useState } from 'react'
import { useColorScheme } from 'react-native'

import { SessionProvider, useSession } from '@/auth/session'
import { useColors } from '@/theme'

void SplashScreen.preventAutoHideAsync()

export default function RootLayout() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
      }),
  )
  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <Navigator />
      </SessionProvider>
    </QueryClientProvider>
  )
}

function Navigator() {
  const { state } = useSession()
  const colors = useColors()
  // Status bar icons follow what sits under them: the navy shell or the mist surface.
  const surfaceBar = useColorScheme() === 'dark' ? 'light' : 'dark'

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.surface)
  }, [colors.surface])
  useEffect(() => {
    if (state !== 'loading') void SplashScreen.hideAsync()
  }, [state])
  if (state === 'loading') return null

  const sheet = {
    presentation: 'modal' as const,
    headerShown: false,
    contentStyle: { backgroundColor: colors.surface },
  }
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.onSurface,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.surface },
        animation: 'fade_from_bottom',
        statusBarStyle: surfaceBar,
      }}
    >
      <Stack.Protected guard={state === 'signed-in'}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, statusBarStyle: 'light' }} />
        <Stack.Screen name="capture" options={sheet} />
        <Stack.Screen name="focus" options={{ title: 'Focus' }} />
        <Stack.Screen name="search" options={{ title: 'Search' }} />
        <Stack.Screen name="task/[id]" options={{ title: 'Task' }} />
        <Stack.Screen name="event/[id]" options={{ title: 'Event' }} />
        <Stack.Screen name="project/[id]" options={{ title: 'Project' }} />
        <Stack.Screen name="note/[id]" options={{ title: 'Note' }} />
        <Stack.Screen name="inbox" options={{ title: 'Inbox' }} />
      </Stack.Protected>
      <Stack.Protected guard={state === 'signed-out'}>
        <Stack.Screen name="sign-in" options={{ headerShown: false, statusBarStyle: 'light' }} />
      </Stack.Protected>
    </Stack>
  )
}
