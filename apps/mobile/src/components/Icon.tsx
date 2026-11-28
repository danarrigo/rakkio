import { SymbolView } from 'expo-symbols'
import type { ComponentProps } from 'react'
import type { ColorValue } from 'react-native'

type AndroidName = NonNullable<
  Extract<ComponentProps<typeof SymbolView>['name'], object>['android']
>

/** Material Symbols, the Android system icon set. */
export function Icon({
  name,
  color,
  size = 24,
}: {
  name: AndroidName
  color: ColorValue
  size?: number
}) {
  return <SymbolView name={{ android: name, web: name }} tintColor={color} size={size} />
}
