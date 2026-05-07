import axios from 'axios'

export const totalModaApi = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
})

totalModaApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})
