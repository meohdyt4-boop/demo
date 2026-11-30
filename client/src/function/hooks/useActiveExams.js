import { useEffect, useState } from 'react'
import { apiRequest, mapExam } from '../api/apiClient'

export default function useActiveExams() {
  const [exams, setExams] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    apiRequest('/api/exams/active')
      .then(data => { if (active) setExams(data.map(mapExam)) })
      .catch(requestError => { if (active) setError(requestError.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  return { exams, loading, error }
}
