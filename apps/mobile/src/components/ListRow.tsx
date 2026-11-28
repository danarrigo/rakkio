import type { ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { Icon } from '@/components/Icon'
import { gutter, space, type, useColors } from '@/theme'

type IconName = Parameters<typeof Icon>[0]['name']

export function ListRow({
  title,
  meta,
  icon,
  trailing,
  onPress,
  chevron = Boolean(onPress),
  external = false,
}: {
  title: string
  meta?: string
  icon?: IconName
  trailing?: ReactNode
  onPress?: () => void
  chevron?: boolean
  /** Opens outside the app: shows open-in-new instead of a chevron. */
  external?: boolean
}) {
  const colors = useColors()
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={external ? 'link' : onPress ? 'button' : undefined}
      android_ripple={{ color: colors.surfaceContainerHigh }}
      style={[styles.row, { borderBottomColor: colors.outline }]}
    >
      {icon ? (
        <View style={styles.lead}>
          <Icon name={icon} color={colors.primary} />
        </View>
      ) : null}
      <View style={[styles.text, !icon && { paddingLeft: gutter }]}>
        <Text numberOfLines={2} style={[type.body, { color: colors.onSurface }]}>
          {title}
        </Text>
        {meta ? (
          <Text numberOfLines={2} style={[type.support, { color: colors.onSurfaceVariant }]}>
            {meta}
          </Text>
        ) : null}
      </View>
      {trailing}
      {external ? (
        <Icon name="open_in_new" color={colors.onSurfaceVariant} size={20} />
      ) : chevron ? (
        <Icon name="chevron_right" color={colors.onSurfaceVariant} />
      ) : null}
    </Pressable>
  )
}

export function SectionLabel({ children }: { children: string }) {
  const colors = useColors()
  return (
    <Text
      accessibilityRole="header"
      style={[type.label, styles.section, { color: colors.onSurfaceVariant }]}
    >
      {children}
    </Text>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    minHeight: 60,
    paddingVertical: space.sm,
    paddingRight: gutter - 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  lead: { width: 48, marginLeft: gutter - 12, alignItems: 'center' },
  text: { flex: 1, gap: 2, paddingRight: space.sm },
  section: { paddingHorizontal: gutter, paddingTop: space.xl, paddingBottom: space.sm },
})
