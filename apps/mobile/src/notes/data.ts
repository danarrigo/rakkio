import { useQuery } from '@tanstack/react-query'

import { client, unwrap } from '@/api/client'

export const noteKeys = { all: ['notes'] as const }

export function useNotes() {
  return useQuery({
    queryKey: noteKeys.all,
    queryFn: async () => unwrap(await client.GET('/api/v1/notes')).items,
  })
}

/** First meaningful line of Markdown, without syntax, for list previews. */
export function excerpt(markdown: string) {
  const line = markdown
    .split('\n')
    .map((value) =>
      value
        .replace(/^[#>*\-\s\d.[\]x]+/i, '')
        .replace(/[*_`~]/g, '')
        .trim(),
    )
    .find(Boolean)
  return line ?? ''
}
