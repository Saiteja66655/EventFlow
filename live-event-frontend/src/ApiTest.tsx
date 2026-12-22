import { useEffect, useState } from 'react'
import { getEvents } from './services/servicenow'

export default function ApiTest() {
  const [result, setResult] = useState('Fetching events...')
  
  useEffect(() => {
    getEvents()
      .then((events) => {
        setResult(JSON.stringify(events, null, 2))
      })
      .catch((error) => {
        setResult(`Error: ${error.message}`)
      })
  }, [])

  return (
    <div style={{ padding: 30 }}>
      <h1>ServiceNow API Test</h1>
      <pre style={{ whiteSpace: 'pre-wrap' }}>{result}</pre>
    </div>
  )
}