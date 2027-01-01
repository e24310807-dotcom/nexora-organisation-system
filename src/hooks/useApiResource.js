import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'

export function useApiResource(path) {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const refresh = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setData(await api(path))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [path])
  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const result = await api(path)
        if (active) { setData(result); setError('') }
      } catch (requestError) {
        if (active) setError(requestError.message)
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [path])
  useEffect(() => {
    const resource = path.split('/').filter(Boolean)[0]
    const handleChange = (event) => {
      const changedResource = event.detail?.path?.split('/').filter(Boolean)[0]
      if (resource === changedResource) refresh()
    }
    window.addEventListener('api:changed', handleChange)
    return () => window.removeEventListener('api:changed', handleChange)
  }, [path, refresh])
  return { data, setData, loading, error, refresh }
}
