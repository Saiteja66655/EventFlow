const INSTANCE_URL = import.meta.env.VITE_SERVICENOW_INSTANCE_URL

const EVENT_TABLE = 'x_724896_live_ev_0_event'
const ARTIST_TABLE = 'x_724896_live_ev_0_artist'

export async function getEvents() {
  const token = sessionStorage.getItem('servicenow_access_token')

  if (!token) {
    throw new Error('No ServiceNow access token found. Please log in again.')
  }

  const response = await fetch(
    `${INSTANCE_URL}/api/now/table/${EVENT_TABLE}?sysparm_display_value=true`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    },
  )

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`ServiceNow API error (${response.status}): ${errorText}`)
  }

  const data = await response.json()

  return data.result
}
export async function getArtists() {
    const token = sessionStorage.getItem('servicenow_access_token')

    if (!token) {
        throw new Error('No ServiceNow access token found. Please log in again.')
    }

    const response = await fetch(
        `${INSTANCE_URL}/api/now/table/${ARTIST_TABLE}?sysparm_display_value=true`,
        {
            method: 'GET',
            headers: {
                Authorization: `Bearer ${token}`,
                Accept: 'application/json',
            },
        },
    )

    if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`ServiceNow API error (${response.status}): ${errorText}`)
    }

    const data = await response.json()

    return data.result
}
export async function createArtist(artist: any) {
  const token = sessionStorage.getItem('servicenow_access_token')

  if (!token) {
    throw new Error('No ServiceNow access token found. Please log in again.')
  }

  const response = await fetch(
    `${INSTANCE_URL}/api/now/table/${ARTIST_TABLE}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(artist),
    },
  )

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`ServiceNow API error (${response.status}): ${errorText}`)
  }

  const data = await response.json()

  return data.result
}