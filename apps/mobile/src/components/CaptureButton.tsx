import { router } from 'expo-router'
import { Pressable, StyleSheet } from 'react-native'

import { Icon } from '@/components/Icon'
import { useColors } from '@/theme'

/** Each tab's one primary action, in buoy orange: capture, or a new note on Notes. Material FAB, 56dp. */
export function CaptureButton({
  label = 'Capture a task',
  onPress = () => router.push('/capture'),
}: {
  label?: string
  onPress?: () => void
}) {
  const colors = useColors()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      android_ripple={{ color: 'rgba(255,255,255,0.24)' }}
      style={[styles.fab, { backgroundColor: colors.buoy, shadowColor: colors.shell }]}
    >
      <Icon name="add" color={colors.onBuoy} size={28} />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    elevation: 3,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
})
