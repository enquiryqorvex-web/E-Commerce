import { Navigate, useLocation } from 'react-router-dom'

/** /welcome — old entrance URL. Everyone now starts at the sign-in page. */
export default function Welcome() {
  const { search } = useLocation()
  return <Navigate to={`/login${search}`} replace />
}
