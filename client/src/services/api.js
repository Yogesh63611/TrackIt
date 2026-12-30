import axios from 'axios'

// Base URL is relative: Vite proxies /api to Express in development.
const http = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', timeout: 15000 })

/** Turns any axios failure into { message, fieldErrors } so UI code deals with one shape. */
export function normalizeError(err) {
  if (err.response) {
    const { message, errors } = err.response.data || {}
    const fieldErrors = {}
    ;(errors || []).forEach((e) => { if (e.field && !fieldErrors[e.field]) fieldErrors[e.field] = e.message })
    return { status: err.response.status, message: message || 'Something went wrong', fieldErrors }
  }
  if (err.code === 'ECONNABORTED') return { status: 0, message: 'The request timed out. Please try again.', fieldErrors: {} }
  return { status: 0, message: 'Cannot reach the server. Check that the backend is running.', fieldErrors: {} }
}

async function call(promise) {
  try {
    const res = await promise
    return res.data
  } catch (err) {
    throw normalizeError(err)
  }
}

export const getApplications = (params) =>
  call(http.get('/applications', { params })).then((r) => r.data)
export const getApplication = (id) => call(http.get(`/applications/${id}`)).then((r) => r.data)
export const getStats = () => call(http.get('/applications/stats')).then((r) => r.data)
export const createApplication = (body) => call(http.post('/applications', body)).then((r) => r.data)
export const updateApplication = (id, body) => call(http.put(`/applications/${id}`, body)).then((r) => r.data)
export const deleteApplication = (id) => call(http.delete(`/applications/${id}`))
