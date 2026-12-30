import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { createApplication, getApplication, updateApplication } from '../services/api'
import useFetch from '../hooks/useFetch'
import { useToast } from '../components/Toast'
import { Spinner, ErrorState } from '../components/Feedback'
import PageHeader from '../components/PageHeader'
import ApplicationForm from '../components/ApplicationForm'

/** Handles both /applications/new (create) and /applications/:id/edit (update). */
export default function ApplicationFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const toast = useToast()
  const [submitting, setSubmitting] = useState(false)
  const [serverErrors, setServerErrors] = useState({})

  const { data: existing, loading, error, reload } = useFetch(
    () => (isEdit ? getApplication(id) : Promise.resolve(null)),
    [id],
  )

  const handleSubmit = async (body) => {
    setSubmitting(true)
    setServerErrors({})
    try {
      if (isEdit) await updateApplication(id, body)
      else await createApplication(body)
      toast(isEdit ? 'Application updated' : 'Application added')
      navigate('/applications')
    } catch (err) {
      setServerErrors(err.fieldErrors || {})
      toast(err.message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <Spinner label="Loading application…" />
  if (error) return <ErrorState error={error.status === 404 ? { message: 'This application no longer exists.' } : error} onRetry={error.status === 404 ? undefined : reload} />

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <PageHeader title={isEdit ? 'Edit application' : 'Add application'}
        subtitle={isEdit ? `${existing.position} at ${existing.companyName}` : 'Fields marked * are required.'} />
      <ApplicationForm initial={existing} onSubmit={handleSubmit} submitting={submitting} serverErrors={serverErrors}
        submitLabel={isEdit ? 'Save changes' : 'Add application'} />
    </div>
  )
}
