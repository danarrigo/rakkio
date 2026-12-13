import { describe, expect, it } from 'vitest'
import { apiUrl } from './client'

describe('apiUrl', () => {
  it('targets the configured production API origin', () => {
    expect(apiUrl('/api/v1/auth/google/start', 'https://api.tidewell.example/')).toBe(
      'https://api.tidewell.example/api/v1/auth/google/start',
    )
  })

  it('keeps same-origin paths in local development', () => {
    expect(apiUrl('/api/v1/auth/google/start', '')).toBe('/api/v1/auth/google/start')
  })
})
