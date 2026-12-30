import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { EmptyState } from '../components/Feedback'

export default function NotFound() {
  return (
    <EmptyState icon={Compass} title="Page not found" message="The page you are looking for does not exist."
      action={<Link to="/" className="btn btn-primary">Back to dashboard</Link>} />
  )
}
