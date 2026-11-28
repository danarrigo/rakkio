import { useQueryClient } from '@tanstack/react-query'
import { router } from 'expo-router'
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native'

import { CaptureButton } from '@/components/CaptureButton'
import { ListRow } from '@/components/ListRow'
import { EmptyState, Failure, Loading } from '@/components/States'
import { TabHeader } from '@/components/TabHeader'
import { excerpt, useNotes } from '@/notes/data'
import { useColors } from '@/theme'

export default function NotesScreen() {
  const colors = useColors()
  const queryClient = useQueryClient()
  const notes = useNotes()
  const items = [...(notes.data ?? [])].sort(
    (a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at),
  )

  return (
    <View style={[styles.screen, { backgroundColor: colors.surface }]}>
      <FlatList
        data={items}
        keyExtractor={(note) => note.id}
        contentContainerStyle={{ paddingBottom: 96 }}
        ListHeaderComponent={
          <TabHeader
            title="Notes"
            subtitle={
              notes.data ? `${items.length} ${items.length === 1 ? 'note' : 'notes'}` : undefined
            }
          />
        }
        ListEmptyComponent={
          notes.error ? (
            <Failure error={notes.error} onRetry={() => void notes.refetch()} />
          ) : notes.isPending ? (
            <Loading />
          ) : (
            <EmptyState
              title="No notes yet"
              body="Write in Markdown. Notes can link to projects, tasks and events."
            />
          )
        }
        refreshControl={
          <RefreshControl
            refreshing={notes.isRefetching}
            onRefresh={() => void queryClient.invalidateQueries({ queryKey: ['notes'] })}
            colors={[colors.primary]}
          />
        }
        renderItem={({ item }) => (
          <ListRow
            title={item.title || 'Untitled'}
            meta={[
              new Date(item.updated_at).toLocaleDateString(undefined, {
                day: 'numeric',
                month: 'short',
              }),
              excerpt(item.markdown),
            ]
              .filter(Boolean)
              .join(' · ')}
            onPress={() => router.push({ pathname: '/note/[id]', params: { id: item.id } })}
          />
        )}
      />
      <CaptureButton label="New note" onPress={() => router.push('/note/new')} />
    </View>
  )
}

const styles = StyleSheet.create({ screen: { flex: 1 } })
