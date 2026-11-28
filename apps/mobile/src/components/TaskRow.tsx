import { router } from 'expo-router'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import type { Task } from '@/api/client'
import { Icon } from '@/components/Icon'
import { gutter, space, type, useColors } from '@/theme'

interface Props {
  task: Task
  meta?: string
  trailing?: string
  trailingTone?: 'warn' | 'plain'
  onToggle: (task: Task) => void
}

export function TaskRow({ task, meta, trailing, trailingTone = 'plain', onToggle }: Props) {
  const colors = useColors()
  const done = task.status === 'completed'
  return (
    <View style={[styles.row, { borderBottomColor: colors.outline }]}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={done ? `Reopen ${task.title}` : `Complete ${task.title}`}
        onPress={() => onToggle(task)}
        android_ripple={{ color: colors.primaryContainer, borderless: true, radius: 24 }}
        style={styles.check}
      >
        <View
          style={[
            styles.box,
            { borderColor: colors.primary },
            done && { backgroundColor: colors.primary },
          ]}
        >
          {done ? <Icon name="check" color={colors.onPrimary} size={16} /> : null}
        </View>
      </Pressable>
      <Pressable
        style={styles.body}
        onPress={() => router.push({ pathname: '/task/[id]', params: { id: task.id } })}
        android_ripple={{ color: colors.surfaceContainerHigh }}
        accessibilityRole="button"
        accessibilityHint="Opens the task"
      >
        <View style={styles.text}>
          <Text
            numberOfLines={2}
            style={[
              type.body,
              { color: done ? colors.onSurfaceVariant : colors.onSurface },
              done && styles.struck,
            ]}
          >
            {task.title}
          </Text>
          {meta ? (
            <Text numberOfLines={1} style={[type.support, { color: colors.onSurfaceVariant }]}>
              {meta}
            </Text>
          ) : null}
        </View>
        {trailing && !done ? (
          <Text
            style={[
              type.label,
              styles.chip,
              trailingTone === 'warn'
                ? { backgroundColor: colors.warnContainer, color: colors.onWarnContainer }
                : { backgroundColor: colors.surfaceContainer, color: colors.onSurfaceVariant },
            ]}
          >
            {trailing}
          </Text>
        ) : null}
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 60,
    paddingLeft: gutter - 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  check: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 60,
    paddingVertical: space.sm,
    paddingLeft: space.xs,
    paddingRight: gutter,
  },
  text: { flex: 1, gap: 2 },
  struck: { textDecorationLine: 'line-through' },
  chip: { paddingHorizontal: space.sm, paddingVertical: 3, borderRadius: 8, overflow: 'hidden' },
})
