import { useQueryClient } from '@tanstack/react-query'
import { router } from 'expo-router'
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native'

import { CaptureButton } from '@/components/CaptureButton'
import { ListRow } from '@/components/ListRow'
import { EmptyState, Failure, Loading } from '@/components/States'
import { TabHeader } from '@/components/TabHeader'
import { useProjects } from '@/projects/data'
import { useColors } from '@/theme'

const STATUS = {
  planned: 'Planned',
  active: 'Active',
  on_hold: 'On hold',
  completed: 'Completed',
  archived: 'Archived',
} as Record<string, string>

export default function ProjectsScreen() {
  const colors = useColors()
  const queryClient = useQueryClient()
  const projects = useProjects()
  const items = [...(projects.data ?? [])].sort(
    (a, b) =>
      Number(a.status === 'completed' || a.status === 'archived') -
      Number(b.status === 'completed' || b.status === 'archived'),
  )

  return (
    <View style={[styles.screen, { backgroundColor: colors.surface }]}>
      <FlatList
        data={items}
        keyExtractor={(project) => project.id}
        contentContainerStyle={{ paddingBottom: 96 }}
        ListHeaderComponent={
          <TabHeader
            title="Projects"
            subtitle={
              projects.data
                ? `${items.filter((p) => p.status === 'active').length} active`
                : undefined
            }
          />
        }
        ListEmptyComponent={
          projects.error ? (
            <Failure error={projects.error} onRetry={() => void projects.refetch()} />
          ) : projects.isPending ? (
            <Loading />
          ) : (
            <EmptyState
              title="No projects yet"
              body="Group tasks and notes around an outcome. Create one on tidewell.example for now."
            />
          )
        }
        refreshControl={
          <RefreshControl
            refreshing={projects.isRefetching}
            onRefresh={() => void queryClient.invalidateQueries()}
            colors={[colors.primary]}
          />
        }
        renderItem={({ item }) => (
          <ListRow
            icon="folder"
            title={item.name}
            meta={[
              STATUS[item.status] ?? item.status,
              `${item.completed_tasks} of ${item.total_tasks} done`,
              item.target_date &&
                `target ${new Date(`${item.target_date}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`,
            ]
              .filter(Boolean)
              .join(' · ')}
            onPress={() => router.push({ pathname: '/project/[id]', params: { id: item.id } })}
          />
        )}
      />
      <CaptureButton />
    </View>
  )
}

const styles = StyleSheet.create({ screen: { flex: 1 } })
