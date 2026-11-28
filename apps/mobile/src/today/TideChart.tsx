import { Fragment, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Stop,
  Text as SvgText,
} from 'react-native-svg'

import { space, type, useColors } from '@/theme'
import { smooth, type Span, type Tide } from './tide'

const HEIGHT = 124

export function formatTime(date: Date) {
  return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: false })
}

export function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60)
  const m = Math.round(minutes % 60)
  if (!h) return `${m} m`
  return m ? `${h} h ${m} m` : `${h} h`
}

function spanLabel(span: Span) {
  return `${formatTime(span.start)} – ${formatTime(span.end)}`
}

const minutesOf = (span: Span) => (span.end.getTime() - span.start.getTime()) / 60000

/** The next free stretch in words: "Now – 15:30", "14:00, rest of the day". */
function freeLabel(free: Span, now: Date, dayEnd: Date) {
  const start = free.start.getTime() - now.getTime() < 60000 ? 'Now' : formatTime(free.start)
  return free.end >= dayEnd ? `${start}, rest of the day` : `${start} – ${formatTime(free.end)}`
}

function describe(tide: Tide, now: Date) {
  const upcomingOverlap = tide.overlaps.find((span) => span.end > now)
  const free = tide.nextFree
  const parts = [`${formatDuration(tide.bookedMinutes)} booked today`]
  if (free) parts.push(`next free ${freeLabel(free, now, tide.windowEnd)}`)
  if (upcomingOverlap) {
    parts.push(
      `${formatDuration(minutesOf(upcomingOverlap))} overlap ${spanLabel(upcomingOverlap)}`,
    )
  }
  return parts.join(', ')
}

/** The day as a tide: water rises with booked time and overtops the bank on overlaps. */
export function TideChart({ tide, now }: { tide: Tide; now: Date }) {
  const colors = useColors()
  const [width, setWidth] = useState(0)
  const levels = smooth(tide.levels, 3)
  const peak = Math.max(2, ...tide.levels)
  // Headroom above the highest water for the overlap cap and its minutes.
  const top = 22
  const base = HEIGHT - 2
  const y = (level: number) => base - (Math.min(level, peak) / peak) * (base - top) - 2
  const bank = y(1)
  const span = tide.windowEnd.getTime() - tide.windowStart.getTime()
  const x = (date: Date) => ((date.getTime() - tide.windowStart.getTime()) / span) * width
  const stepWidth = width / levels.length

  // Quadratic segments through step midpoints: the water eases instead of stepping.
  const points = levels.map((level, i) => [i * stepWidth + stepWidth / 2, y(level)] as const)
  let line = points.length ? `M0 ${points[0][1].toFixed(1)}` : ''
  points.forEach(([px, py], i) => {
    const [nx, ny] = points[i + 1] ?? [width, py]
    line += `Q${px.toFixed(1)} ${py.toFixed(1)} ${((px + nx) / 2).toFixed(1)} ${((py + ny) / 2).toFixed(1)}`
  })
  if (points.length) line += `L${width} ${points[points.length - 1][1].toFixed(1)}`
  const area = width ? `${line}L${width} ${HEIGHT}L0 ${HEIGHT}Z` : ''
  const nowVisible = now >= tide.windowStart && now <= tide.windowEnd
  const nowX = x(now)
  const nowIndex = Math.min(levels.length - 1, Math.max(0, Math.floor(nowX / (stepWidth || 1))))
  const hours: Date[] = []
  for (
    let t = new Date(tide.windowStart);
    t.getTime() <= tide.windowEnd.getTime() - 2 * 3600000;
    t = new Date(t.getTime() + 3 * 3600000)
  ) {
    hours.push(t)
  }
  const overlap = tide.overlaps.find((item) => item.end > now)
  const free = tide.nextFree

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={describe(tide, now)}>
      <View style={styles.readout}>
        <View style={styles.readoutItem}>
          <Text style={[type.label, { color: colors.onShellMuted }]}>Next free</Text>
          <Text style={[type.bodyStrong, { color: colors.onShell, fontVariant: ['tabular-nums'] }]}>
            {free ? freeLabel(free, now, tide.windowEnd) : 'Not today'}
          </Text>
        </View>
        <View style={[styles.readoutItem, styles.readoutEnd]}>
          <Text style={[type.label, { color: overlap ? colors.tideOver : colors.onShellMuted }]}>
            {overlap ? 'Overlap' : 'Booked'}
          </Text>
          <Text style={[type.bodyStrong, { color: colors.onShell, fontVariant: ['tabular-nums'] }]}>
            {overlap
              ? `${formatDuration(minutesOf(overlap))} · ${spanLabel(overlap)}`
              : formatDuration(tide.bookedMinutes)}
          </Text>
        </View>
      </View>
      <View
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        style={{ height: HEIGHT }}
      >
        {width ? (
          <Svg width={width} height={HEIGHT}>
            <Defs>
              <LinearGradient id="water" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={colors.tideFill} stopOpacity="1" />
                <Stop offset="1" stopColor={colors.tideFill} stopOpacity="0.55" />
              </LinearGradient>
            </Defs>
            <Line
              x1={0}
              x2={width}
              y1={bank}
              y2={bank}
              stroke={colors.tideLine}
              strokeOpacity={0.45}
              strokeDasharray="3 4"
            />
            <SvgText
              x={width}
              y={bank - 5}
              textAnchor="end"
              fill={colors.onShellMuted}
              fontSize={10}
              fontWeight="700"
              fontFamily={type.label.fontFamily}
              letterSpacing={0.8}
            >
              FULL
            </SvgText>
            <Path d={area} fill="url(#water)" />
            <Path d={line} stroke={colors.tideLine} strokeWidth={2} fill="none" />
            {tide.overlaps.map((item) => (
              <Fragment key={item.start.toISOString()}>
                {/* Overlaps already behind now stay on the chart, quieter. */}
                <Line
                  x1={x(item.start)}
                  x2={x(item.end)}
                  y1={y(peak) - 5}
                  y2={y(peak) - 5}
                  stroke={colors.tideOver}
                  strokeOpacity={item.end > now ? 1 : 0.45}
                  strokeWidth={3}
                  strokeLinecap="round"
                />
                <SvgText
                  x={x(item.end) + 6}
                  y={y(peak) - 10}
                  fill={colors.tideOver}
                  fillOpacity={item.end > now ? 1 : 0.6}
                  fontSize={11}
                  fontWeight="700"
                  fontFamily={type.label.fontFamily}
                >
                  {`+${formatDuration(minutesOf(item))}`}
                </SvgText>
              </Fragment>
            ))}
            {nowVisible ? (
              <>
                <Line
                  x1={nowX}
                  x2={nowX}
                  y1={0}
                  y2={HEIGHT}
                  stroke={colors.buoy}
                  strokeWidth={1.5}
                />
                <Circle
                  cx={nowX}
                  cy={y(levels[nowIndex] ?? 0)}
                  r={6}
                  fill={colors.buoy}
                  stroke={colors.shell}
                  strokeWidth={3}
                />
              </>
            ) : null}
          </Svg>
        ) : null}
      </View>
      <View style={styles.axis}>
        {hours.map((hour) => (
          <Text
            key={hour.toISOString()}
            style={[
              type.label,
              styles.tick,
              { color: colors.onShellMuted, left: width ? x(hour) : 0 },
            ]}
          >
            {String(hour.getHours()).padStart(2, '0')}
          </Text>
        ))}
        <Text style={[type.label, styles.tick, styles.tickEnd, { color: colors.onShellMuted }]}>
          24
        </Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  readout: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: space.md },
  readoutItem: { gap: 2 },
  readoutEnd: { alignItems: 'flex-end' },
  axis: { height: 22, marginTop: space.xs },
  tick: { position: 'absolute', top: 2, letterSpacing: 0.4 },
  tickEnd: { right: 0 },
})
