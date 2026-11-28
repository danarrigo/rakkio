import { useQuery } from '@tanstack/react-query'

import { client, unwrap, type Project } from '@/api/client'

export const projectKeys = { all: ['projects'] as const }

export function useProjects() {
  return useQuery({
    queryKey: projectKeys.all,
    queryFn: async () => {
      const projects: Project[] = []
      let cursor: string | undefined
      for (let page = 0; page < 20; page++) {
        const result = unwrap(
          await client.GET('/api/v1/projects', { params: { query: { cursor, limit: 100 } } }),
        )
        projects.push(...result.items)
        cursor = result.next_cursor ?? undefined
        if (!cursor) break
      }
      return projects
    },
  })
}
