import { useCallback, useEffect, useState } from "react"
import api from "../services/api"

export function useApi(path, fallback) {
  const [data, setData] = useState(fallback)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const reload = useCallback(async () => {
    setLoading(true)
    try {
      const response = await api.get(path)
      setData(response.data)
      setError("")
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to reach the SentinelAPI control plane.")
    } finally { setLoading(false) }
  }, [path])
  useEffect(() => { reload() }, [reload])
  return { data, setData, loading, error, reload }
}
