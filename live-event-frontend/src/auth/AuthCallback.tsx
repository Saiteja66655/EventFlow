import { useEffect, useState } from 'react'

const INSTANCE_URL = import.meta.env.VITE_SERVICENOW_INSTANCE_URL
const CLIENT_ID = import.meta.env.VITE_SERVICENOW_CLIENT_ID
const REDIRECT_URI = import.meta.env.VITE_SERVICENOW_REDIRECT_URI

export default function AuthCallback() {
  const [message, setMessage] = useState('Connecting to ServiceNow...')

  useEffect(() => {
    async function exchangeCode() {
      try {
        const params = new URLSearchParams(window.location.search)

        const code = params.get('code')
        const returnedState = params.get('state')
        const savedState = sessionStorage.getItem('oauth_state')
        const verifier = sessionStorage.getItem('pkce_verifier')

        // Check for OAuth errors
        const oauthError = params.get('error')

        if (oauthError) {
          const errorMessage =
            params.get('error_description') ??
            oauthError ??
            'Authorization failed.'

          throw new Error(errorMessage)
        }

        // Validate authorization response
        if (!code || !returnedState || returnedState !== savedState) {
          throw new Error(
            'Invalid authorization response or state mismatch.',
          )
        }

        // Validate PKCE verifier
        if (!verifier) {
          throw new Error(
            'PKCE verifier not found. Please log in again.',
          )
        }

        // Validate environment configuration
        if (!INSTANCE_URL || !CLIENT_ID || !REDIRECT_URI) {
          throw new Error(
            'ServiceNow configuration is missing. Check your .env file.',
          )
        }

        // Prepare token exchange request
        const body = new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: REDIRECT_URI,
          client_id: CLIENT_ID,
          code_verifier: verifier,
          state: savedState,
        })

        const response = await fetch(`${INSTANCE_URL}/oauth_token.do`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body,
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(
            data.error_description ||
              data.error ||
              'Token exchange failed.',
          )
        }

        if (!data.access_token) {
          throw new Error('ServiceNow did not return an access token.')
        }

        // Store access token
        sessionStorage.setItem(
          'servicenow_access_token',
          data.access_token,
        )

        // Clear temporary OAuth values
        sessionStorage.removeItem('pkce_verifier')
        sessionStorage.removeItem('oauth_state')

        // Redirect to dashboard
        window.history.replaceState({}, document.title, '/')
        window.location.href = '/'
      } catch (error) {
        setMessage(
          error instanceof Error
            ? error.message
            : 'ServiceNow login failed.',
        )
      }
    }

    exchangeCode()
  }, [])

  return (
    <div style={{ padding: '40px', fontFamily: 'Arial' }}>
      <h2>{message}</h2>
    </div>
  )
}