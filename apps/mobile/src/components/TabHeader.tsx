import type { ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Icon } from '@/components/Icon'
import { gutter, space, type, useColors } from '@/theme'

type IconName = Parameters<typeof Icon>[0]['name']

/** The navy chart-ink shell that tops every tab. */
export function TabHeader({
  title,
  subtitle,
  action,
  children,
}: {
  title: string
  subtitle?: string
  action?: { icon: IconName; label: string; onPress: () => void }
  children?: ReactNode
}) {
  const colors = useColors()
  const insets = useSafeAreaInsets()
  return (
    <View
      style={[styles.shell, { backgroundColor: colors.shell, paddingTop: insets.top + space.sm }]}
    >
      <View style={styles.row}>
        <View style={styles.titles}>
          <Text accessibilityRole="header" style={[type.title, { color: colors.onShell }]}>
            {title}
          </Text>
          {subtitle ? (
            <Text numberOfLines={1} style={[type.supportStrong, { color: colors.tideLine }]}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {action ? <ShellIconButton {...action} /> : null}
      </View>
      {children}
    </View>
  )
}

export function ShellIconButton({
  icon,
  label,
  onPress,
}: {
  icon: IconName
  label: string
  onPress: () => void
}) {
  const colors = useColors()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      android_ripple={{ color: 'rgba(255,255,255,0.16)', borderless: true, radius: 24 }}
      style={styles.iconButton}
    >
      <Icon name={icon} color={colors.onShell} />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  shell: { paddingHorizontal: gutter, paddingBottom: space.md },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 56 },
  titles: { flex: 1 },
  iconButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -12,
  },
})
