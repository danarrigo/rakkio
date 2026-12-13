import { useQuery } from '@tanstack/react-query'
import Constants from 'expo-constants'
import { router } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native'

import { client, unwrap, usesDevelopmentUser } from '@/api/client'
import { useSession } from '@/auth/session'
import { ListRow, SectionLabel } from '@/components/ListRow'
import { TabHeader } from '@/components/TabHeader'
import { gutter, space, type, useColors } from '@/theme'
import { useTasks } from '@/today/data'

export default function MoreScreen() {
  const colors = useColors()
  const { signOut } = useSession()
  const tasks = useTasks()
  const session = useQuery({
    queryKey: ['session'],
    queryFn: async () => unwrap(await client.GET('/api/v1/session')),
  })
  const inbox = (tasks.data ?? []).filter(
    (task) => task.status !== 'completed' && !task.project_id && !task.parent_task_id,
  ).length
  const user = session.data?.user
  const web = (path: string) => void WebBrowser.openBrowserAsync(`https://tidewell.example${path}`)
  const confirmSignOut = () =>
    Alert.alert('Sign out of Tidewell?', 'Your data stays in your account.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void signOut() },
    ])

  return (
    <View style={[styles.screen, { backgroundColor: colors.surface }]}>
      <ScrollView contentContainerStyle={{ paddingBottom: space.xxl }}>
        <TabHeader title="More" />
        <ListRow
          icon="inbox"
          title="Inbox"
          meta={
            inbox
              ? `${inbox} open ${inbox === 1 ? 'task' : 'tasks'} without a project`
              : 'Nothing waiting'
          }
          onPress={() => router.push('/inbox')}
        />
        <ListRow icon="search" title="Search" onPress={() => router.push('/search')} />

        <SectionLabel>On tidewell.example</SectionLabel>
        <ListRow
          icon="group"
          title="Groups"
          meta="Shared assignments and events for a class or team"
          external
          onPress={() => web('/groups')}
        />
        <ListRow
          icon="folder_open"
          title="Files"
          meta="Attachments for notes, tasks and projects"
          external
          onPress={() => web('/files')}
        />
        <ListRow
          icon="settings"
          title="Settings and integrations"
          meta="Google Calendar and Tasks, Discord, imports, exports, account"
          external
          onPress={() => web('/settings')}
        />

        <SectionLabel>Account</SectionLabel>
        {user ? (
          <ListRow
            icon="account_circle"
            title={user.display_name || user.email}
            meta={user.display_name ? user.email : undefined}
          />
        ) : null}
        {!usesDevelopmentUser ? (
          <ListRow icon="logout" title="Sign out" onPress={confirmSignOut} />
        ) : null}
        <ListRow icon="description" title="Terms" external onPress={() => web('/terms')} />
        <ListRow icon="shield" title="Privacy Policy" external onPress={() => web('/privacy')} />

        <Text style={[type.support, styles.version, { color: colors.onSurfaceVariant }]}>
          Tidewell {Constants.expoConfig?.version} · open source under AGPL-3.0
        </Text>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  version: { paddingHorizontal: gutter, paddingTop: space.xl },
})
