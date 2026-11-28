import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'

import { describeError } from '@/api/client'
import { gutter, space, type, useColors } from '@/theme'

export function Loading({ label = 'Loading…' }: { label?: string }) {
  const colors = useColors()
  return (
    <View style={styles.box} accessibilityLiveRegion="polite">
      <ActivityIndicator color={colors.primary} />
      <Text style={[type.support, { color: colors.onSurfaceVariant }]}>{label}</Text>
    </View>
  )
}

export function Failure({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const colors = useColors()
  return (
    <View style={styles.box}>
      <Text style={[type.body, { color: colors.onSurface }]}>{describeError(error)}</Text>
      <Pressable onPress={onRetry} accessibilityRole="button" style={styles.retry}>
        <Text style={[type.supportStrong, { color: colors.primary }]}>Try again</Text>
      </Pressable>
    </View>
  )
}

export function EmptyState({ title, body }: { title: string; body?: string }) {
  const colors = useColors()
  return (
    <View style={styles.box}>
      <Text style={[type.bodyStrong, { color: colors.onSurface }]}>{title}</Text>
      {body ? <Text style={[type.support, { color: colors.onSurfaceVariant }]}>{body}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  box: { padding: gutter, paddingTop: space.xxl, gap: space.sm },
  retry: { minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start' },
})
