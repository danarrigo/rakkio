import { useMutation, useQueryClient } from '@tanstack/react-query'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'

import { client, describeError, unwrap } from '@/api/client'
import { Icon } from '@/components/Icon'
import { Loading } from '@/components/States'
import { noteKeys, useNotes } from '@/notes/data'
import { gutter, space, type, useColors } from '@/theme'

export default function NoteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const creating = id === 'new'
  const colors = useColors()
  const queryClient = useQueryClient()
  const notes = useNotes()
  const note = notes.data?.find((item) => item.id === id)
  const [titleDraft, setTitle] = useState<string | null>(null)
  const [markdownDraft, setMarkdown] = useState<string | null>(null)
  const title = titleDraft ?? note?.title ?? ''
  const markdown = markdownDraft ?? note?.markdown ?? ''

  const dirty = creating
    ? Boolean(title.trim() || markdown.trim())
    : note && (title !== note.title || markdown !== note.markdown)

  const save = useMutation({
    mutationFn: async () => {
      const body = { title: title.trim() || 'Untitled', markdown }
      if (creating) return unwrap(await client.POST('/api/v1/notes', { body }))
      return unwrap(
        await client.PUT('/api/v1/notes/{note_id}', {
          params: { path: { note_id: id } },
          body: {
            ...body,
            project_id: note!.project_id ?? null,
            task_id: note!.task_id ?? null,
            event_id: note!.event_id ?? null,
            expected_version: note!.version,
          },
        }),
      )
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: noteKeys.all })
      router.back()
    },
    onError: () => void queryClient.invalidateQueries({ queryKey: noteKeys.all }),
  })

  const remove = useMutation({
    mutationFn: async () =>
      unwrap(
        await client.DELETE('/api/v1/notes/{note_id}', {
          params: { path: { note_id: id }, query: { expected_version: note!.version } },
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: noteKeys.all })
      router.back()
    },
  })

  const confirmDelete = () =>
    Alert.alert('Delete this note?', 'It is removed from Tidewell everywhere.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => remove.mutate() },
    ])

  if (!creating && !note) return <Loading />

  const error = save.error ?? remove.error
  return (
    <View style={[styles.screen, { backgroundColor: colors.surface }]}>
      <Stack.Screen
        options={{
          title: creating ? 'New note' : 'Note',
          headerRight: () => (
            <View style={styles.actions}>
              {!creating ? (
                <Pressable
                  onPress={confirmDelete}
                  accessibilityRole="button"
                  accessibilityLabel="Delete note"
                  android_ripple={{
                    color: colors.surfaceContainerHigh,
                    borderless: true,
                    radius: 24,
                  }}
                  style={styles.headerButton}
                >
                  <Icon name="delete" color={colors.onSurfaceVariant} />
                </Pressable>
              ) : null}
              <Pressable
                onPress={() => save.mutate()}
                disabled={!dirty || save.isPending}
                accessibilityRole="button"
                style={styles.headerButton}
              >
                {save.isPending ? (
                  <ActivityIndicator color={colors.primary} />
                ) : (
                  <Text
                    style={[
                      type.supportStrong,
                      { color: dirty ? colors.primary : colors.onSurfaceVariant },
                    ]}
                  >
                    Save
                  </Text>
                )}
              </Pressable>
            </View>
          ),
        }}
      />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: space.xxl }}
      >
        {error ? (
          <Text style={[type.support, styles.error, { color: colors.error }]}>
            {describeError(error)}
          </Text>
        ) : null}
        <TextInput
          underlineColorAndroid="transparent"
          value={title}
          onChangeText={setTitle}
          placeholder="Title"
          placeholderTextColor={colors.onSurfaceVariant}
          cursorColor={colors.buoy}
          selectionColor={colors.primaryContainer}
          style={[
            type.title,
            styles.title,
            { color: colors.onSurface, borderBottomColor: colors.outline },
          ]}
          accessibilityLabel="Title"
          autoFocus={creating}
        />
        <TextInput
          underlineColorAndroid="transparent"
          value={markdown}
          onChangeText={setMarkdown}
          multiline
          placeholder="Write in Markdown"
          placeholderTextColor={colors.onSurfaceVariant}
          cursorColor={colors.buoy}
          selectionColor={colors.primaryContainer}
          style={[type.body, styles.body, { color: colors.onSurface }]}
          accessibilityLabel="Note"
          textAlignVertical="top"
        />
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  headerButton: {
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: space.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    paddingHorizontal: gutter,
    paddingVertical: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  body: { paddingHorizontal: gutter, paddingVertical: space.lg, minHeight: 320 },
  error: { paddingHorizontal: gutter, paddingTop: space.md },
})
