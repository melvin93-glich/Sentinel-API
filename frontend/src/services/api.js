import axios from "axios"

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://127.0.0.1:5000",
  headers: { "Content-Type": "application/json" }
})

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("sentinel_token")
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export const getErrorMessage = (error) => error.response?.data?.message || error.response?.data?.error || "Something went wrong. Try again."
export default api
