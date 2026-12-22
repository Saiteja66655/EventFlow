import { useEffect, useMemo, useState } from 'react'
import './App.css'
import AuthCallback from './auth/AuthCallback'
import ApiTest from './ApiTest'
import { loginWithServiceNow } from './auth/servicenowAuth'
const API_URL = 'http://localhost:5000/api'

interface Event {
sys_id: string
number?: string
event_name: string
description?: string
event_type?: string
venue_name?: string
venue_address?: string
city?: string
start_date_time?: string
end_date_time?: string
event_status?: string
expected_attendance?: string
budget?: string
}

interface DashboardStats {
totalEvents: number
totalArtists: number
totalVendors: number
totalSettlements: number
}

interface EventForm {
event_name: string
description: string
event_type: string
venue_name: string
venue_address: string
city: string
start_date_time: string
end_date_time: string
event_status: string
expected_attendance: string
budget: string
}

const emptyForm: EventForm = {
event_name: '',
description: '',
event_type: 'Music Concert',
venue_name: '',
venue_address: '',
city: '',
start_date_time: '',
end_date_time: '',
event_status: 'Draft',
expected_attendance: '',
budget: '',
}

const modules = [
{ icon: '🎤', name: 'Events', description: 'Manage live events and schedules' },
{ icon: '🎸', name: 'Artists', description: 'Manage artist profiles and bookings' },
{ icon: '🏢', name: 'Vendors', description: 'Manage vendors and contracts' },
{ icon: '📋', name: 'Assignments', description: 'Manage artist performances' },
{ icon: '💳', name: 'Settlements', description: 'Track payments and finances' },
]

function toDateTimeInput(value?: string) {
if (!value) return ''
return value.replace(' ', 'T').slice(0, 16)
}

function toServiceNowDate(value: string) {
return value ? value.replace('T', ' ') + ':00' : ''
}

function App() {
const [events, setEvents] = useState<Event[]>([])
const [artists, setArtists] = useState<any[]>([])
const [artistModalOpen, setArtistModalOpen] = useState(false)
const [editingArtist, setEditingArtist] = useState<any | null>(null)
const [artistForm, setArtistForm] = useState({
  artist_name: '',
  artist_genre: '',
  artist_email: '',
  contact_number: '',
  associated_event: '',
  artist_fee: '',
  artist_status: 'confirmed',
})
const [assignmentModalOpen, setAssignmentModalOpen] = useState(false)
const [editingAssignment, setEditingAssignment] = useState<any>(null)
const [assignmentError, setAssignmentError] = useState('')
const [assignmentForm, setAssignmentForm] = useState<any>({
  event: '',
  artist: '',
  agreed_fee: '',
  performance_date: '',
  performance_start_time: '',
  performance_end_time: '',
  performance_order: '',
  performance_status: 'scheduled',
})
const [artistSaving, setArtistSaving] = useState(false)
const [artistError, setArtistError] = useState('')
// Vendor Management State
const [vendors, setVendors] = useState<any[]>([])
const [vendorModalOpen, setVendorModalOpen] = useState(false)
const [editingVendor, setEditingVendor] = useState<any | null>(null)

const [vendorForm, setVendorForm] = useState({
    vendor_name: '',
    vendor_type: '',
    email: '',
    phone_number: '',
    contact_person: '',
    address: '',
    contract_status: 'Active',
    contract_start_date: '',
    contract_end_date: '',
    payment_terms: '',
    active: true,
})

const [vendorSaving, setVendorSaving] = useState(false)
const [vendorError, setVendorError] = useState('')
// Contract Management State
const [contracts, setContracts] = useState<any[]>([])
const [artistAssignments, setArtistAssignments] = useState<any[]>([])
const [contractModalOpen, setContractModalOpen] = useState(false)
const [editingContract, setEditingContract] = useState<any | null>(null)

const [contractForm, setContractForm] = useState({
  contract_title: '',
  vendor: '',
  event: '',
  contract_date: '',
  start_date: '',
  end_date: '',
  contract_amount: '',
  contract_status: 'draft',
  payment_terms: '',
  description: '',
})

const [contractSaving, setContractSaving] = useState(false)
const [contractError, setContractError] = useState('')
// Financial Settlement State
const [settlements, setSettlements] = useState<any[]>([])
const [settlementModalOpen, setSettlementModalOpen] = useState(false)
const [editingSettlement, setEditingSettlement] = useState<any | null>(null)

const [settlementForm, setSettlementForm] = useState({
  contract_vendor: '',
  event: '',
  artist: '',
  total_revenue: '',
  vendor_payment: '',
  artist_payment: '',
  total_expenses: '',
  net_profit: '',
  settlement_status: 'pending',
  settlement_date: '',
  payment_reference: '',
  remarks: '',
})

const [settlementSaving, setSettlementSaving] = useState(false)
const [settlementError, setSettlementError] = useState('')
const [stats, setStats] = useState<DashboardStats>({
totalEvents: 0,
totalArtists: 0,
totalVendors: 0,
totalSettlements: 0,
})

const [loading, setLoading] = useState(true)
const [statsLoading, setStatsLoading] = useState(true)
const [error, setError] = useState('')
const [search, setSearch] = useState('')
const [modalOpen, setModalOpen] = useState(false)
const [editingEvent, setEditingEvent] = useState<Event | null>(null)
const [form, setForm] = useState<EventForm>(emptyForm)
const [saving, setSaving] = useState(false)
const [message, setMessage] = useState('')
const [formError, setFormError] = useState('')
const [authenticated, setAuthenticated] = useState(false)
const [currentUser, setCurrentUser] = useState<any>(null)
const [userRoles, setUserRoles] = useState<string[]>([])
const isAdmin = userRoles.includes('admin')

const hasRole = (role: string) =>
  isAdmin || userRoles.includes(`x_724896_live_ev_0.${role}`)

const canManageEvents = hasRole('event_manager')
const canManageArtists = hasRole('artist_coordinator')
const canManageVendors = hasRole('vendor_manager')
const canManageContracts = hasRole('vendor_manager') || hasRole('finance_head')
const canManageSettlements = hasRole('finance') || hasRole('finance_head')
const [authLoading, setAuthLoading] = useState(true)
const [authError, setAuthError] = useState('')

const checkAuthStatus = async () => {
  try {
    const response = await fetch('http://localhost:5000/auth/status', {
      credentials: 'include',
    })
    if (!response.ok) throw new Error('Unable to check login status')
    const result = await response.json()
    setAuthenticated(Boolean(result.authenticated))
    setCurrentUser(result.user || null)
    setUserRoles(result.roles || [])
    console.log('Frontend User Roles:', result.roles)
    setAuthError('')
  } catch (err) {
    setAuthError(err instanceof Error ? err.message : 'Unable to check login status')
  } finally {
    setAuthLoading(false)
  }
}

const logoutFromServiceNow = async () => {
  try {
    const response = await fetch('http://localhost:5000/auth/logout', {
      method: 'POST',
      credentials: 'include',
    })
    const result = await response.json()
    if (!response.ok) throw new Error(result.message || 'Logout failed')
    setAuthenticated(false)
    setMessage('Logged out successfully.')
  } catch (err) {
    setAuthError(err instanceof Error ? err.message : 'Logout failed')
  }
}

const fetchEvents = async () => {
setLoading(true)
setError('')

try {
  const response = await fetch(`${API_URL}/events`)
  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.message || 'Unable to load events')
  }

  setEvents(result.data || [])
} catch (err) {
  setError(err instanceof Error ? err.message : 'Unable to load events')
} finally {
  setLoading(false)
}

}
const fetchArtists = async () => {
  try {
    const response = await fetch(`${API_URL}/artists`)
    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.message || 'Unable to load artists')
    }

    setArtists(result.data || [])
  } catch (err) {
    console.error('Unable to load artists:', err)
  }
}
const fetchVendors = async () => {
  try {
    const response = await fetch(`${API_URL}/vendors`)
    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.message || 'Unable to load vendors')
    }

    setVendors(result.data || [])
  } catch (err) {
    console.error('Unable to load vendors:', err)
  }
}
const fetchContracts = async () => {
  try {
    const response = await fetch(`${API_URL}/contracts`, {
      credentials: 'include',
    })

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.message || 'Unable to load contracts')
    }

    setContracts(result.data || [])
  } catch (err) {
    console.error('Unable to load contracts:', err)
  }
}
const fetchArtistAssignments = async () => {
  try {
    const response = await fetch(`${API_URL}/artist-assignments`, {
      credentials: 'include',
    })

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.message || 'Unable to load artist assignments')
    }

    setArtistAssignments(result.data || [])
  } catch (err) {
    console.error('Unable to load artist assignments:', err)
  }
}
const openEditAssignmentModal = (assignment: any) => {
  setEditingAssignment(assignment)

  setAssignmentForm({
    event: assignment.event?.value || assignment.event || '',
    artist: assignment.artist?.value || assignment.artist || '',
    agreed_fee: assignment.agreed_fee || '',
    performance_date: assignment.performance_date || '',
    performance_start_time: toDateTimeInput(assignment.performance_start_time),
    performance_end_time: toDateTimeInput(assignment.performance_end_time),
    performance_order: assignment.performance_order || '',
    performance_status: assignment.performance_status || 'scheduled',
  })

  setAssignmentError('')
  setAssignmentModalOpen(true)
}
const saveArtistAssignment = async (e: React.FormEvent) => {
  e.preventDefault()

  try {
    const url = editingAssignment
      ? `${API_URL}/artist-assignments/${editingAssignment.sys_id}`
      : `${API_URL}/artist-assignments`

    const response = await fetch(url, {
      method: editingAssignment ? 'PATCH' : 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
     body: JSON.stringify({
  ...assignmentForm,
  performance_start_time: toServiceNowDate(assignmentForm.performance_start_time),
  performance_end_time: toServiceNowDate(assignmentForm.performance_end_time),
}),
    })

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.message || 'Unable to save artist assignment')
    }

    setAssignmentModalOpen(false)
    setEditingAssignment(null)
    setAssignmentError('')

    await fetchArtistAssignments()

  } catch (err: any) {
    setAssignmentError(err.message || 'Unable to save artist assignment')
  }
}
const fetchSettlements = async () => {
  try {
    const response = await fetch(`${API_URL}/settlements`, {
      credentials: 'include',
    })

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.message || 'Unable to load settlements')
    }

    setSettlements(result.data || [])
  } catch (err) {
    console.error('Unable to load settlements:', err)
  }
}
const openSettlementModal = () => {
  setEditingSettlement(null)

  setSettlementForm({
    contract_vendor: '',
    event: '',
    artist: '',
    total_revenue: '',
    vendor_payment: '',
    artist_payment: '',
    total_expenses: '',
    net_profit: '',
    settlement_status: 'pending',
    settlement_date: '',
    payment_reference: '',
    remarks: '',
  })

  setSettlementError('')
  setSettlementModalOpen(true)
}
const openEditSettlementModal = (settlement: any) => {
  setEditingSettlement(settlement)

  setSettlementForm({
    contract_vendor: settlement.contract_vendor?.value || '',
    event: settlement.event?.value || '',
    artist: settlement.artist?.value || '',
    total_revenue: settlement.total_revenue || '',
    vendor_payment: settlement.vendor_payment || '',
    artist_payment: settlement.artist_payment || '',
    total_expenses: settlement.total_expenses || '',
    net_profit: settlement.net_profit || '',
    settlement_status: settlement.settlement_status || 'pending',
    settlement_date: settlement.settlement_date || '',
    payment_reference: settlement.payment_reference || '',
    remarks: settlement.remarks || '',
  })

  setSettlementError('')
  setSettlementModalOpen(true)
}
const saveSettlement = async (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault()
  setSettlementError('')

  const totalRevenue = Number(settlementForm.total_revenue) || 0
  const totalExpenses = Number(settlementForm.total_expenses) || 0
  const vendorPayment = Number(settlementForm.vendor_payment) || 0
  const artistPayment = Number(settlementForm.artist_payment) || 0

  if (!settlementForm.event || !settlementForm.settlement_status) {
    setSettlementError('Please select an event and settlement status.')
    return
  }

  if (totalRevenue < 0 || totalExpenses < 0 ||
      vendorPayment < 0 || artistPayment < 0) {
    setSettlementError('Amounts cannot be negative.')
    return
  }

  const payload = {
    ...settlementForm,
    total_revenue: totalRevenue,
    total_expenses: totalExpenses,
    vendor_payment: vendorPayment,
    artist_payment: artistPayment,
    net_profit: totalRevenue - totalExpenses,
  }

  setSettlementSaving(true)

  try {
    const response = await fetch(
      editingSettlement
        ? `${API_URL}/settlements/${editingSettlement.sys_id}`
        : `${API_URL}/settlements`,
      {
        method: editingSettlement ? 'PATCH' : 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      }
    )

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.message || 'Unable to save settlement')
    }

    setSettlementModalOpen(false)
    setEditingSettlement(null)
    setSettlementError('')

    await refreshAll()
  } catch (err) {
    setSettlementError(
      err instanceof Error ? err.message : 'Unable to save settlement'
    )
  } finally {
    setSettlementSaving(false)
  }
}
const saveVendor = async (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault()
  setVendorError('')

  if (!vendorForm.vendor_name.trim()) {
    setVendorError('Vendor name is required.')
    return
  }

  setVendorSaving(true)

  try {
    const payload = {
      ...vendorForm,
      vendor_name: vendorForm.vendor_name.trim(),
      vendor_type: vendorForm.vendor_type,
      contract_status: vendorForm.contract_status.toLowerCase(),
      payment_terms: vendorForm.payment_terms,
    }

    const response = await fetch(`${API_URL}/vendors`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.message || 'Unable to create vendor')
    }

    setVendorModalOpen(false)

    await refreshAll()
    setMessage('Vendor created successfully!')
  } catch (error) {
    setVendorError(
      error instanceof Error ? error.message : 'Unable to create vendor',
    )
  } finally {
    setVendorSaving(false)
  }
}
const updateVendor = async (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault()
  setVendorError('')

  if (!editingVendor) return

  if (!vendorForm.vendor_name.trim()) {
    setVendorError('Vendor name is required.')
    return
  }

  setVendorSaving(true)

  try {
    const payload = {
      ...vendorForm,
      vendor_name: vendorForm.vendor_name.trim(),
      vendor_type: vendorForm.vendor_type,
      contract_status: vendorForm.contract_status.toLowerCase(),
      payment_terms: vendorForm.payment_terms,
    }

    const response = await fetch(
      `${API_URL}/vendors/${editingVendor.sys_id}`,
      {
        method: 'PATCH',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      },
    )

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.message || 'Unable to update vendor')
    }

    setVendorModalOpen(false)
    setEditingVendor(null)

    await refreshAll()
    setMessage('Vendor updated successfully!')
  } catch (error) {
    setVendorError(
      error instanceof Error ? error.message : 'Unable to update vendor',
    )
  } finally {
    setVendorSaving(false)
  }
}
const openEditVendorModal = (vendor: any) => {
  setEditingVendor(vendor)

  setVendorForm({
    vendor_name: vendor.vendor_name || '',
    vendor_type: vendor.vendor_type || '',
    email: vendor.email || '',
    phone_number: vendor.phone_number || '',
    contact_person: vendor.contact_person || '',
    address: vendor.address || '',
    contract_status: vendor.contract_status || 'Active',
    contract_start_date: vendor.contract_start_date || '',
    contract_end_date: vendor.contract_end_date || '',
    payment_terms: vendor.payment_terms || '',
    active: vendor.active === 'true' || vendor.active === true,
  })

  setVendorError('')
  setVendorModalOpen(true)
}
const removeVendor = async (sysId: string) => {
  const confirmed = window.confirm(
    'Are you sure you want to delete this vendor?',
  )

  if (!confirmed) return

  try {
    const response = await fetch(`${API_URL}/vendors/${sysId}`, {
      method: 'DELETE',
      credentials: 'include',
    })

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.message || 'Unable to delete vendor')
    }

    await refreshAll()
    setMessage('Vendor deleted successfully!')
  } catch (error) {
    setMessage(
      error instanceof Error ? error.message : 'Unable to delete vendor',
    )
  }
}
const saveContract = async (e: React.FormEvent) => {
  e.preventDefault()
  setContractSaving(true)
  setContractError('')

  try {
    const payload = {
      ...contractForm,
      contract_amount: Number(contractForm.contract_amount),
    }

    const url = editingContract
      ? `${API_URL}/contracts/${editingContract.sys_id}`
      : `${API_URL}/contracts`

    const response = await fetch(url, {
      method: editingContract ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    })

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.message || 'Unable to save contract')
    }

    setContractModalOpen(false)
    setEditingContract(null)
    await fetchContracts()
  } catch (error: any) {
    setContractError(error.message || 'Unable to save contract')
  } finally {
    setContractSaving(false)
  }
}
const openAddContractModal = () => {
  console.log('Add Contract clicked')
  setEditingContract(null)

  setContractForm({
    contract_title: '',
    vendor: '',
    event: '',
    contract_date: '',
    start_date: '',
    end_date: '',
    contract_amount: '',
    contract_status: 'draft',
    payment_terms: '',
    description: '',
  })

  setContractError('')
  setContractModalOpen(true)
}
const openEditContractModal = (contract: any) => {
  setEditingContract(contract)

  setContractForm({
    contract_title: contract.contract_title || '',
    vendor: contract.vendor?.value || contract.vendor || '',
    event: contract.event?.value || contract.event || '',
    contract_date: contract.contract_date || '',
    start_date: contract.start_date || '',
    end_date: contract.end_date || '',
    contract_amount: contract.contract_amount || '',
    contract_status: contract.contract_status || 'draft',
    payment_terms: contract.payment_terms || '',
    description: contract.description || '',
  })

  setContractError('')
  setContractModalOpen(true)
}
const saveArtist = async (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault()
  setArtistError('')

  if (!artistForm.artist_name.trim()) {
    setArtistError('Artist name is required.')
    return
  }

  setArtistSaving(true)

  try {
    const payload = {
  ...artistForm,
  artist_name: artistForm.artist_name.trim(),
  artist_fee: artistForm.artist_fee
    ? Number(artistForm.artist_fee)
    : 0,
  artist_status: artistForm.artist_status.toLowerCase(),
}

    const response = await fetch(`${API_URL}/artists`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.message || 'Unable to create artist')
    }

    setArtistModalOpen(false)

    setArtistForm({
      artist_name: '',
      artist_genre: '',
      artist_email: '',
      contact_number: '',
      associated_event: '',
      artist_fee: '',
      artist_status: 'Confirmed',
    })

    await refreshAll()
    setMessage('Artist created successfully!')
  } catch (error) {
    setArtistError(
      error instanceof Error ? error.message : 'Unable to create artist',
    )
  } finally {
    setArtistSaving(false)
  }
}
const openEditArtistModal = (artist: any) => {
  setEditingArtist(artist)

  setArtistForm({
    artist_name: artist.artist_name || '',
    artist_genre: artist.artist_genre || '',
    artist_email: artist.artist_email || '',
    contact_number: artist.contact_number || '',
    associated_event:
      artist.associated_event?.value || artist.associated_event || '',
    artist_fee: artist.artist_fee || '',
    artist_status: artist.artist_status || 'confirmed',
  })

  setArtistError('')
  setArtistModalOpen(true)
}
const fetchStats = async () => {
setStatsLoading(true)

try {
  const response = await fetch(`${API_URL}/dashboard-stats`)
  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.message || 'Unable to load statistics')
  }

  setStats(result.data)
} catch (err) {
  console.error('Statistics error:', err)
} finally {
  setStatsLoading(false)
}

}
const updateArtist = async (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault()
  setArtistError('')

  if (!editingArtist) return

  if (!artistForm.artist_name.trim()) {
    setArtistError('Artist name is required.')
    return
  }

  setArtistSaving(true)

  try {
    const payload = {
      ...artistForm,
      artist_name: artistForm.artist_name.trim(),
      artist_fee: artistForm.artist_fee
        ? Number(artistForm.artist_fee)
        : 0,
      artist_status: artistForm.artist_status.toLowerCase(),
    }

    const response = await fetch(
      `${API_URL}/artists/${editingArtist.sys_id}`,
      {
        method: 'PATCH',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      },
    )

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.message || 'Unable to update artist')
    }

    setArtistModalOpen(false)
    setEditingArtist(null)

    await refreshAll()
    setMessage('Artist updated successfully!')
  } catch (error) {
    setArtistError(
      error instanceof Error ? error.message : 'Unable to update artist',
    )
  } finally {
    setArtistSaving(false)
  }
}
const removeArtist = async (sysId: string) => {
  const confirmed = window.confirm(
    'Are you sure you want to delete this artist?',
  )

  if (!confirmed) return

  try {
    const response = await fetch(`${API_URL}/artists/${sysId}`, {
      method: 'DELETE',
      credentials: 'include',
    })

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.message || 'Unable to delete artist')
    }

    await refreshAll()
    setMessage('Artist deleted successfully!')
  } catch (error) {
    setMessage(
      error instanceof Error ? error.message : 'Unable to delete artist',
    )
  }
}
const refreshAll = async () => {
  await Promise.all([
    fetchEvents(),
    fetchArtists(),
    fetchArtistAssignments(),
    fetchVendors(),
    fetchContracts(),
    fetchSettlements(),
    fetchStats()
  ])
}

useEffect(() => {
  refreshAll()
  checkAuthStatus()
}, [])

if (window.location.pathname === '/auth/callback') {
return <AuthCallback />
}

if (window.location.pathname === '/test-api') {
return <ApiTest />
}

const filteredEvents = useMemo(() => {
const term = search.toLowerCase().trim()

if (!term) return events

return events.filter((event) =>
  [
    event.event_name,
    event.number,
    event.venue_name,
    event.city,
    event.event_status,
  ].some((value) => String(value || '').toLowerCase().includes(term))
)

}, [events, search])

const openAddModal = () => {
setEditingEvent(null)
setForm(emptyForm)
setFormError('')
setMessage('')
setModalOpen(true)
}

const openEditModal = (event: Event) => {
setEditingEvent(event)

setForm({
  event_name: event.event_name || '',
  description: event.description || '',
  event_type: event.event_type || 'Music Concert',
  venue_name: event.venue_name || '',
  venue_address: event.venue_address || '',
  city: event.city || '',
  start_date_time: toDateTimeInput(event.start_date_time),
  end_date_time: toDateTimeInput(event.end_date_time),
  event_status: event.event_status || 'Draft',
  expected_attendance: event.expected_attendance || '',
  budget: event.budget ? String(event.budget).replace(/[^0-9.]/g, '') : '',
})

setFormError('')
setMessage('')
setModalOpen(true)

}

const handleFormChange = (
field: keyof EventForm,
value: string
) => {
setForm((previous) => ({
...previous,
[field]: value,
}))
}

const saveEvent = async (e: React.FormEvent<HTMLFormElement>) => {
e.preventDefault()
setFormError('')
setMessage('')

if (!form.event_name.trim() || !form.venue_name.trim() || !form.city.trim()) {
  setFormError('Event name, venue name, and city are required.')
  return
}

if (
  form.start_date_time &&
  form.end_date_time &&
  new Date(form.end_date_time) <= new Date(form.start_date_time)
) {
  setFormError('End date and time must be after the start date and time.')
  return
}

const payload = {
...form,
event_name: form.event_name.trim(),
venue_name: form.venue_name.trim(),
city: form.city.trim(),
venue_address: form.venue_address.trim(),
description: form.description.trim(),
start_date_time: toServiceNowDate(form.start_date_time),
end_date_time: toServiceNowDate(form.end_date_time),
expected_attendance: form.expected_attendance
? Number(form.expected_attendance)
: 0,
budget: form.budget ? Number(form.budget) : 0,
}

setSaving(true)

try {
  const url = editingEvent
    ? `${API_URL}/events/${editingEvent.sys_id}`
    : `${API_URL}/events`

console.log('EVENT PAYLOAD SENT TO BACKEND:', payload);
  const response = await fetch(url, {
    method: editingEvent ? 'PATCH' : 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.message || 'Unable to save event')
  }

  setModalOpen(false)
  setMessage(
    editingEvent
      ? 'Event updated successfully!'
      : 'Event created successfully!'
  )

  await refreshAll()
} catch (err) {
  setFormError(err instanceof Error ? err.message : 'Unable to save event')
} finally {
  setSaving(false)
}

}

const removeEvent = async (event: Event) => {
const confirmed = window.confirm(
  `Are you sure you want to delete "${event.event_name}"? This will delete the record from ServiceNow.`
);

if (!confirmed) return

setMessage('')
setError('')

try {
  const response = await fetch(`${API_URL}/events/${event.sys_id}`, {
    method: 'DELETE',
  })

  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.message || 'Unable to delete event')
  }

  setMessage('Event deleted successfully!')
  await refreshAll()
} catch (err) {
  setError(err instanceof Error ? err.message : 'Unable to delete event')
}

}
const parseAmount = (value: any) =>
  Number(String(value || '0').replace(/,/g, ''))
const totalSettlementRevenue = settlements.reduce(
  (sum, item) => sum + parseAmount(item.total_revenue), 0
)

const totalSettlementExpenses = settlements.reduce(
  (sum, item) => sum + parseAmount(item.total_expenses), 0
)

const totalSettlementProfit = totalSettlementRevenue - totalSettlementExpenses

const pendingSettlements = settlements.filter(
 (item) => String(item.settlement_status).toLowerCase() === 'pending'
).length
const statCards = [
{
title: 'Total Events',
value: stats.totalEvents,
change: 'Live ServiceNow records',
icon: '🎤',
},
{
title: 'Artists',
value: stats.totalArtists,
change: 'Registered artists',
icon: '🎸',
},
{
title: 'Vendors',
value: stats.totalVendors,
change: 'Registered vendors',
icon: '🏢',
},
{
title: 'Settlements',
value: stats.totalSettlements,
change: 'Financial records',
icon: '💰',
},
]

return (
<div className="app">
<aside className="sidebar">
<div className="brand">
<span className="brand-icon">✦</span>
<div>
<h2>EVENTFLOW</h2>
<p>OPERATIONS PLATFORM</p>
</div>
</div>

    <div className="nav-label">MAIN MENU</div>

   <nav>
  <a className="nav-item active" href="#dashboard">▦ Dashboard</a>

  {canManageEvents && (
    <a className="nav-item" href="#events">🎤 Events</a>
  )}

  {canManageArtists && (
    <a className="nav-item" href="#artists">🎸 Artists</a>
    
  )}
  {canManageEvents && (
    <a className="nav-item" href="#assignments">📋 Artist Assignments</a>
  )}

  {canManageVendors && (
    <a className="nav-item" href="#vendors">🏢 Vendors</a>
  )}


  {canManageSettlements && (
    <a className="nav-item" href="#settlements">💳 Settlements</a>
  )}
  </nav>
<div className="sidebar-bottom">
    <div className="profile">
    <div className="avatar">
    {currentUser?.displayName?.split(' ').map((name: string) => name[0]).join('').toUpperCase() || 'U'}
</div>
<div>
    <strong>
        {currentUser?.displayName || currentUser?.username || 'User'}
    </strong>
    <p>
        {userRoles.find(role =>
  role.startsWith('x_724896_live_ev_0.') &&
  !role.endsWith('.user')
  )
  ?.split('.').pop()
  ?.replace(/_/g, ' ') || 'User'}
    </p>
</div>
        </div>
      </div>
  </aside>

  <main className="main" id="dashboard">
    <header className="topbar">
      <div>
        <p className="breadcrumb">Workspace / Overview</p>
        <h1>Dashboard</h1>
      </div>

      <div className="top-actions">
        <span className="today">📅 December 2026</span>
        <button className="notification">🔔</button>
        <div className="avatar">
  {currentUser?.displayName?.split(' ').map((name: string) => name[0]).join('').toUpperCase() || 'G'}
</div>
      </div>
    </header>

    <section className="welcome">
      <div>
        <p className="welcome-tag">EVENT OPERATIONS OVERVIEW</p>
        <h2>Welcome back, {currentUser?.displayName || 'Guest'}! 👋</h2>
        <p>Here's what's happening across your event operations.</p>
      </div>

      <div>
        {authLoading ? (
          <button className="primary-button" disabled>Checking login...</button>
        ) : authenticated ? (
          <button className="primary-button" onClick={logoutFromServiceNow}>
            Logout from ServiceNow
          </button>
        ) : (
          <button className="primary-button" onClick={loginWithServiceNow}>
            Connect to ServiceNow →
          </button>
        )}
        {authError && <p style={{ color: '#c0392b', marginTop: '8px' }}>{authError}</p>}
        {authenticated && <p style={{ color: '#16845b', marginTop: '8px' }}>✓ ServiceNow session active</p>}
      </div>
    </section>

    <section className="stats-grid">
      {statCards.map((stat) => (
        <div className="stat-card" key={stat.title}>
          <div className="stat-top">
            <span>{stat.title}</span>
            <span className="stat-icon">{stat.icon}</span>
          </div>
          <h2>{statsLoading ? '...' : stat.value}</h2>
          <p>{stat.change}</p>
        </div>
      ))}
    </section>

    <section className="content-grid">
      <div className="panel events-panel">
        <div className="panel-heading">
          <div>
            <h3>Upcoming Events</h3>
            <p>Live data from ServiceNow</p>
          </div>
          <button className="text-button" onClick={refreshAll}>
            Refresh ↻
          </button>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>EVENT NAME</th>
                <th>DATE</th>
                <th>CITY</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {events.slice(0, 5).map((event) => (
                <tr key={event.sys_id}>
                  <td>
                    <strong>{event.event_name}</strong>
                    <small>{event.venue_name}</small>
                  </td>
                  <td>
                    {event.start_date_time
                      ? new Date(
                          event.start_date_time.replace(' ', 'T')
                        ).toLocaleDateString('en-IN')
                      : '—'}
                  </td>
                  <td>{event.city || '—'}</td>
                  <td>
                    <span className={`status ${(event.event_status || '').toLowerCase()}`}>
                      {event.event_status || 'Unknown'}
                    </span>
                  </td>
                </tr>
              ))}
              {!loading && events.length === 0 && (
                <tr><td colSpan={4}>No events found.</td></tr>
              )}
              {loading && (
                <tr><td colSpan={4}>Loading events...</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel activity-panel">
        <div className="panel-heading">
          <div>
            <h3>Operations Snapshot</h3>
            <p>Current project overview</p>
          </div>
        </div>

        <div className="activity-item">
          <span className="activity-icon purple">🎸</span>
          <div>
            <strong>Artist Management</strong>
            <p>{stats.totalArtists} artists registered</p>
          </div>
        </div>

        <div className="activity-item">
          <span className="activity-icon orange">🏢</span>
          <div>
            <strong>Vendor Management</strong>
            <p>{stats.totalVendors} vendors registered</p>
          </div>
        </div>


        <div className="activity-item">
          <span className="activity-icon blue">💳</span>
          <div>
            <strong>Financial Settlements</strong>
            <p>{stats.totalSettlements} settlement records</p>
          </div>
        </div>
      </div>
    </section>

    <section className="panel modules-panel">
      <div className="panel-heading">
        <div>
          <h3>Management Modules</h3>
          <p>Access your event operations modules</p>
        </div>
      </div>

      <div className="modules-grid">
        {modules.map((module) => (
          <a className="module-card" href={`#${module.name.toLowerCase()}`} key={module.name}>
            <span className="module-icon">{module.icon}</span>
            <h4>{module.name}</h4>
            <p>{module.description}</p>
            <span className="module-arrow">Explore →</span>
          </a>
        ))}
      </div>
    </section>

    {/* EVENTS MANAGEMENT */}
    <section className="panel modules-panel" id="events">
      <div className="panel-heading">
        <div>
          <h3>🎤 Events Management</h3>
          <p>Create, view, update and manage ServiceNow events</p>
        </div>

        {canManageEvents && (
  <button className="primary-button" onClick={openAddModal}>
    + Add Event
  </button>
)}
      </div>

      {message && (
        <p style={{ color: '#16845b', padding: '10px 0' }}>{message}</p>
      )}

      {error && (
        <p style={{ color: '#c0392b', padding: '10px 0' }}>
          {error}
        </p>
      )}

      <div style={{
        display: 'flex',
        gap: '12px',
        flexWrap: 'wrap',
        margin: '20px 0',
      }}>
        <input
          type="search"
          placeholder="Search event name, venue, city or status..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            flex: 1,
            minWidth: '220px',
            padding: '13px 15px',
            border: '1px solid #ddd',
            borderRadius: '9px',
            fontSize: '14px',
          }}
        />

        <button className="text-button" onClick={refreshAll}>
          ↻ Refresh
        </button>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th>EVENT</th>
              <th>VENUE</th>
              <th>DATE</th>
              <th>ATTENDANCE</th>
              <th>STATUS</th>
              <th>ACTIONS</th>
            </tr>
          </thead>

          <tbody>
            {loading && (
              <tr><td colSpan={6}>Loading events from ServiceNow...</td></tr>
            )}

            {!loading && filteredEvents.map((event) => (
              <tr key={event.sys_id}>
                <td>
                  <strong>{event.event_name}</strong>
                  <small>{event.number || ''}</small>
                </td>
                <td>
                  {event.venue_name || '—'}
                  <small>{event.city || ''}</small>
                </td>
                <td>
                  {event.start_date_time
                    ? new Date(
                        event.start_date_time.replace(' ', 'T')
                      ).toLocaleDateString('en-IN')
                    : '—'}
                </td>
                <td>{event.expected_attendance || '—'}</td>
                <td>
                  <span className={`status ${(event.event_status || '').toLowerCase()}`}>
                    {event.event_status || 'Unknown'}
                  </span>
                </td>
                <td>
  {canManageEvents && (
    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
      <button
        onClick={() => openEditModal(event)}
        style={{
          padding: '7px 12px',
          border: 'none',
          borderRadius: '6px',
          background: '#eee9ff',
          color: '#59439a',
          cursor: 'pointer',
        }}
      >
        Edit
      </button>

      <button
        onClick={() => removeEvent(event)}
        style={{
          padding: '7px 12px',
          border: 'none',
          borderRadius: '6px',
          background: '#ffe9e9',
          color: '#c0392b',
          cursor: 'pointer',
        }}
      >
        Delete
      </button>
    </div>
  )}
</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
{/* ARTISTS MANAGEMENT */}
<section className="panel modules-panel" id="artists">
  <div className="panel-heading">
  <div>
    <h3>🎸 Artists Management</h3>
    <p>View and manage registered artists from ServiceNow</p>
  </div>

  {canManageArtists && (
  <button
    className="primary-button"
    onClick={() => {
  setEditingArtist(null)
  setArtistForm({
    artist_name: '',
    artist_genre: '',
    artist_email: '',
    contact_number: '',
    associated_event: '',
    artist_fee: '',
    artist_status: 'confirmed',
  })
  setArtistError('')
  setArtistModalOpen(true)
}}
  >
    + Add Artist
  </button>
)}
</div>

  <div className="table-container">
    <table>
      <thead>
        <tr>
          <th>Artist Name</th>
          <th>Genre</th>
          <th>Email</th>
          <th>Contact</th>
          <th>Associated Event</th>
          <th>Artist Fee</th>
          <th>Status</th>
        </tr>
      </thead>

      <tbody>
        {artists.length > 0 ? (
          artists.map((artist: any) => (
            <tr key={artist.sys_id}>
              <td>{artist.artist_name}</td>
              <td>{artist.artist_genre}</td>
              <td>{artist.artist_email}</td>
              <td>{artist.contact_number}</td>
              <td>
  {typeof artist.associated_event === 'object' &&
  artist.associated_event !== null
    ? artist.associated_event.display_value || ''
    : artist.associated_event || ''}
</td>
              <td>{artist.artist_fee}</td>
             <td>{artist.artist_status}</td>

<td>
  {canManageArtists && (
    <>
      <button
        className="secondary-button"
        onClick={() => openEditArtistModal(artist)}
      >
        Edit
      </button>

      <button
        className="danger-button"
        onClick={() => removeArtist(artist.sys_id)}
      >
        Delete
      </button>
    </>
  )}
</td>
            </tr>
          ))
        ) : (
          <tr>
            <td colSpan={8} style={{ textAlign: 'center', padding: '25px' }}>
              No artists available.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
</section>

{/* ARTIST ASSIGNMENTS */}

<section className="panel modules-panel" id="assignments">
  <div className="panel-heading">
    <div>
      <h3>📋 Artist Assignments</h3>
      <p>Manage artist schedules and event allocations</p>
    </div>

{canManageEvents && (
  <button
    className="primary-button"
    onClick={() => {
      setEditingAssignment(null)
      setAssignmentForm({
        event: '',
        artist: '',
        agreed_fee: '',
        performance_date: '',
        performance_start_time: '',
        performance_end_time: '',
        performance_order: '',
        performance_status: 'scheduled',
      })
      setAssignmentError('')
      setAssignmentModalOpen(true)
    }}
  >
    + Add Assignment
  </button>
)}

  </div>

  <div className="table-container">
    <table>
      <thead>
        <tr>
          <th>Event</th>
          <th>Artist</th>
          <th>Agreed Fee</th>
          <th>Performance Date</th>
          <th>Start Time</th>
          <th>End Time</th>
          <th>Order</th>
          <th>Status</th>
          <th>Actions</th>
        </tr>
      </thead>

  <tbody>
    {artistAssignments.length > 0 ? (
      artistAssignments.map((assignment: any) => (
        <tr key={assignment.sys_id}>
          <td>{assignment.event?.display_value || assignment.event || ''}</td>
          <td>{assignment.artist?.display_value || assignment.artist || ''}</td>
          <td>₹{assignment.agreed_fee || '0'}</td>
          <td>{assignment.performance_date || ''}</td>
          <td>{assignment.performance_start_time || ''}</td>
          <td>{assignment.performance_end_time || ''}</td>
          <td>{assignment.performance_order || ''}</td>
          <td>{assignment.performance_status || ''}</td>
          <td>
            {canManageEvents && (
              <button
                className="secondary-button"
                onClick={() => openEditAssignmentModal(assignment)}
              >
                Edit
              </button>
            )}
          </td>
        </tr>
      ))
    ) : (
      <tr>
        <td colSpan={9} style={{ textAlign: 'center', padding: '25px' }}>
          No artist assignments available.
        </td>
      </tr>
    )}
  </tbody>
</table>

  </div>
</section>
    {/* VENDORS MANAGEMENT */}
<section className="panel modules-panel" id="vendors">
  <div className="panel-heading">
    <div>
      <h3>🏢 Vendor Management</h3>
      <p>View and manage registered vendors from ServiceNow</p>
    </div>

    {canManageVendors && (
      <button
        className="primary-button"
        onClick={() => {
          setEditingVendor(null)
          setVendorForm({
            vendor_name: '',
            vendor_type: '',
            email: '',
            phone_number: '',
            contact_person: '',
            address: '',
            contract_status: 'Active',
            contract_start_date: '',
            contract_end_date: '',
            payment_terms: '',
            active: true,
          })
          setVendorError('')
          setVendorModalOpen(true)
        }}
      >
        + Add Vendor
      </button>
    )}
  </div>

  <div className="vendor-table-container">
    <table className="vendor-table">
      <thead>
        <tr>
          <th>Vendor Name</th>
          <th>Type</th>
          <th>Contact Person</th>
          <th>Email</th>
          <th>Phone</th>
          <th>Address</th>
          <th>Contract Status</th>
          <th>Start Date</th>
          <th>End Date</th>
          <th>Payment Terms</th>
          <th>Active</th>
          <th>Actions</th>
        </tr>
      </thead>

      <tbody>
        {vendors.length > 0 ? (
          vendors.map((vendor: any) => (
            <tr key={vendor.sys_id}>
              <td>{vendor.vendor_name}</td>
              <td>{vendor.vendor_type}</td>
              <td>{vendor.contact_person}</td>
              <td>{vendor.email}</td>
              <td>{vendor.phone_number}</td>
              <td>{vendor.address}</td>
              <td>{vendor.contract_status}</td>
              <td>{vendor.contract_start_date}</td>
              <td>{vendor.contract_end_date}</td>
              <td>{vendor.payment_terms}</td>
              <td>{vendor.active === 'true' || vendor.active === true ? 'Yes' : 'No'}</td>

              <td>
                {canManageVendors && (
                  <>
                    <button
                      className="secondary-button"
                      onClick={() => openEditVendorModal(vendor)}
                    >
                      Edit
                    </button>

                    <button
                      className="danger-button"
                      onClick={() => removeVendor(vendor.sys_id)}
                    >
                      Delete
                    </button>
                  </>
                )}
              </td>
            </tr>
          ))
        ) : (
          <tr>
            <td colSpan={12} style={{ textAlign: 'center', padding: '25px' }}>
              No vendors available.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
</section>
{/* CONTRACT MANAGEMENT */}
<section className="panel modules-panel" id="contracts">
  <div className="panel-heading">
    <div>
      <h3>📄 Contract Management</h3>
      <p>Manage vendor contracts and payment agreements</p>
    </div>

    {canManageContracts && (
      <button
        className="primary-btn"
        onClick={openAddContractModal}
      >
        + Add Contract
      </button>
    )}
  </div>

  <div className="vendor-table-container">
    <table className="vendor-table">
      <thead>
        <tr>
          <th>Contract Title</th>
          <th>Vendor</th>
          <th>Event</th>
          <th>Contract Amount</th>
          <th>Start Date</th>
          <th>End Date</th>
          <th>Status</th>
          <th>Payment Terms</th>
          <th>Actions</th>
        </tr>
      </thead>

      <tbody>
        {contracts.length > 0 ? (
          contracts.map((contract: any) => (
            <tr key={contract.sys_id}>
              <td>{contract.contract_title}</td>
              <td>{contract.vendor?.display_value || contract.vendor?.value || contract.vendor || '-'}</td>
              <td>{contract.event?.display_value || contract.event?.value || contract.event || '-'}</td>
              <td>{contract.contract_amount || '-'}</td>
              <td>{contract.start_date || '-'}</td>
              <td>{contract.end_date || '-'}</td>
              <td>{contract.contract_status || '-'}</td>
              <td>{contract.payment_terms || '-'}</td>
              <td>
                {canManageContracts && (
                  <button
                    className="secondary-btn"
                    onClick={() => openEditContractModal(contract)}
                  >
                    Edit
                  </button>
                )}
              </td>
            </tr>
          ))
        ) : (
          <tr>
            <td colSpan={9} style={{ textAlign: 'center', padding: '25px' }}>
              No contracts available.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
</section>
{/* FINANCIAL SETTLEMENTS */}
<section className="panel modules-panel" id="settlements">
  <div className="panel-heading">
    <div>
      <h3>💳 Financial Settlements</h3>
      <p>Track event revenue, expenses, payments and profits</p>
    </div>

    {canManageSettlements && (
      <button
        className="primary-button"
        onClick={openSettlementModal}
      >
        + Add Settlement
      </button>
    )}
  </div>

  <div className="stats-grid">
    <div className="stat-card">
      <h4>Total Revenue</h4>
      <h2>₹{totalSettlementRevenue.toLocaleString('en-IN')}</h2>
    </div>

    <div className="stat-card">
      <h4>Total Expenses</h4>
      <h2>₹{totalSettlementExpenses.toLocaleString('en-IN')}</h2>
    </div>

    <div className="stat-card">
      <h4>Net Profit</h4>
      <h2>₹{totalSettlementProfit.toLocaleString('en-IN')}</h2>
    </div>

    <div className="stat-card">
      <h4>Pending Settlements</h4>
      <h2>{pendingSettlements}</h2>
    </div>
  </div>

  <div className="table-container">
    <table>
      <thead>
        <tr>
          <th>Event</th>
          <th>Artist</th>
          <th>Revenue</th>
          <th>Expenses</th>
          <th>Net Profit</th>
          <th>Status</th>
          <th>Actions</th>
        </tr>
      </thead>

      <tbody>
        {settlements.length > 0 ? (
          settlements.map((item: any) => (
            <tr key={item.sys_id}>
              <td>
                {item.event?.display_value || item.event?.value || '-'}
              </td>
              <td>
                {item.artist?.display_value || item.artist?.value || '-'}
              </td>
              <td>₹{parseAmount(item.total_revenue).toLocaleString('en-IN')}</td>
              <td>₹{parseAmount(item.total_expenses).toLocaleString('en-IN')}</td>
              <td>₹{parseAmount(item.net_profit).toLocaleString('en-IN')}</td>
              <td>{item.settlement_status || '-'}</td>
              <td>
                {canManageSettlements && (
                  <button
                    className="secondary-button"
                    onClick={() => openEditSettlementModal(item)}
                  >
                    Edit
                  </button>
                )}
              </td>
            </tr>
          ))
        ) : (
          <tr>
            <td colSpan={7} style={{ textAlign: 'center', padding: '25px' }}>
              No settlements available.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
</section>
    
  </main>
{/* ADD / EDIT ARTIST ASSIGNMENT MODAL */}
{assignmentModalOpen && (
  <div
    onClick={() => setAssignmentModalOpen(false)}
    style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(15, 13, 35, 0.65)',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      padding: '20px',
      zIndex: 1000,
      overflowY: 'auto',
    }}
  >
    <div
      className="contract-modal-content"
      onClick={(e) => e.stopPropagation()}
      style={{
        background: '#fff',
        width: '100%',
        maxWidth: '720px',
        maxHeight: '90vh',
        overflowY: 'auto',
        borderRadius: '16px',
        padding: '28px',
      }}
    >
      <div className="modal-header">
        <h2>{editingAssignment ? 'Edit Assignment' : 'Add Assignment'}</h2>
        <button type="button" onClick={() => setAssignmentModalOpen(false)}>
          ×
        </button>
      </div>

      <form onSubmit={saveArtistAssignment}>
        <div className="contract-form-grid">

          <div className="form-group">
            <label>Event *</label>
            <select
              required
              value={assignmentForm.event}
              onChange={(e) =>
                setAssignmentForm({ ...assignmentForm, event: e.target.value })
              }
            >
              <option value="">Select Event</option>
              {events.map((event: any) => (
                <option key={event.sys_id} value={event.sys_id}>
                  {event.event_name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Artist *</label>
            <select
              required
              value={assignmentForm.artist}
              onChange={(e) =>
                setAssignmentForm({ ...assignmentForm, artist: e.target.value })
              }
            >
              <option value="">Select Artist</option>
              {artists.map((artist: any) => (
                <option key={artist.sys_id} value={artist.sys_id}>
                  {artist.artist_name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Agreed Fee *</label>
            <input
              type="number"
              min="0"
              step="0.01"
              required
              value={assignmentForm.agreed_fee}
              onChange={(e) =>
                setAssignmentForm({ ...assignmentForm, agreed_fee: e.target.value })
              }
            />
          </div>

          <div className="form-group">
            <label>Performance Date *</label>
            <input
              type="date"
              required
              value={assignmentForm.performance_date}
              onChange={(e) =>
                setAssignmentForm({ ...assignmentForm, performance_date: e.target.value })
              }
            />
          </div>

          <div className="form-group">
            <label>Start Time *</label>
            <input
              type="datetime-local"
              required
              value={assignmentForm.performance_start_time}
              onChange={(e) =>
                setAssignmentForm({ ...assignmentForm, performance_start_time: e.target.value })
              }
            />
          </div>

          <div className="form-group">
            <label>End Time *</label>
            <input
              type="datetime-local"
              required
              value={assignmentForm.performance_end_time}
              onChange={(e) =>
                setAssignmentForm({ ...assignmentForm, performance_end_time: e.target.value })
              }
            />
          </div>

          <div className="form-group">
            <label>Performance Order *</label>
            <input
              type="number"
              min="1"
              required
              value={assignmentForm.performance_order}
              onChange={(e) =>
                setAssignmentForm({ ...assignmentForm, performance_order: e.target.value })
              }
            />
          </div>

          <div className="form-group">
            <label>Performance Status *</label>
            <select
              required
              value={assignmentForm.performance_status}
              onChange={(e) =>
                setAssignmentForm({ ...assignmentForm, performance_status: e.target.value })
              }
            >
              <option value="scheduled">Scheduled</option>
              <option value="confirmed">Confirmed</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

        </div>

        {assignmentError && (
          <p className="error-message">{assignmentError}</p>
        )}

        <div className="modal-actions">
          <button
            type="button"
            onClick={() => setAssignmentModalOpen(false)}
          >
            Cancel
          </button>

          <button type="submit">
            {editingAssignment ? 'Update Assignment' : 'Create Assignment'}
          </button>
        </div>
      </form>
    </div>
  </div>
)}
{/* ADD / EDIT CONTRACT MODAL */}
{contractModalOpen && (
  <div
  onClick={() => !contractSaving && setContractModalOpen(false)}
  style={{
    position: 'fixed',
    inset: 0,
    background: 'rgba(15, 13, 35, 0.65)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '20px',
    zIndex: 1000,
    overflowY: 'auto',
  }}
>
  <div
  className="contract-modal-content"
  onClick={(e) => e.stopPropagation()}
  style={{
      background: '#fff',
      width: '100%',
      maxWidth: '720px',
      maxHeight: '90vh',
      overflowY: 'auto',
      borderRadius: '16px',
      padding: '28px',
      boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
    }}
  >
      <div className="modal-header">
        <h2>{editingContract ? 'Edit Contract' : 'Add Contract'}</h2>
        <button
          type="button"
          onClick={() => setContractModalOpen(false)}
          disabled={contractSaving}
        >
          ×
        </button>
      </div>

      <form onSubmit={saveContract}>
        <div className="contract-form-grid">
          <div className="form-group">
            <label>Contract Title *</label>
            <input
              required
              value={contractForm.contract_title}
              onChange={(e) => setContractForm({ ...contractForm, contract_title: e.target.value })}
              placeholder="Enter contract title"
            />
          </div>

          <div className="form-group">
            <label>Vendor *</label>
            <select
              required
              value={contractForm.vendor}
              onChange={(e) => setContractForm({ ...contractForm, vendor: e.target.value })}
            >
              <option value="">Select Vendor</option>
              {vendors.map((vendor: any) => (
                <option key={vendor.sys_id} value={vendor.sys_id}>
                  {vendor.vendor_name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Event *</label>
            <select
              required
              value={contractForm.event}
              onChange={(e) => setContractForm({ ...contractForm, event: e.target.value })}
            >
              <option value="">Select Event</option>
              {events.map((event: any) => (
                <option key={event.sys_id} value={event.sys_id}>
                  {event.event_name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Contract Date *</label>
            <input
              type="date"
              required
              value={contractForm.contract_date}
              onChange={(e) => setContractForm({ ...contractForm, contract_date: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label>Start Date *</label>
            <input
              type="date"
              required
              value={contractForm.start_date}
              onChange={(e) => setContractForm({ ...contractForm, start_date: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label>End Date *</label>
            <input
              type="date"
              required
              value={contractForm.end_date}
              onChange={(e) => setContractForm({ ...contractForm, end_date: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label>Contract Amount *</label>
            <input
              type="number"
              min="0"
              step="0.01"
              required
              value={contractForm.contract_amount}
              onChange={(e) => setContractForm({ ...contractForm, contract_amount: e.target.value })}
              placeholder="Enter amount"
            />
          </div>

          <div className="form-group">
            <label>Contract Status *</label>
            <select
  required
  value={contractForm.contract_status}
  onChange={(e) => setContractForm({ ...contractForm, contract_status: e.target.value })}
  disabled={!!editingContract && !hasRole('finance_head')}
>
  <option value="draft">Draft</option>
  <option value="pending_approval">Pending Approval</option>
  {hasRole('finance_head') && (
    <>
      <option value="approved">Approved</option>
      <option value="rejected">Rejected</option>
      <option value="active">Active</option>
      <option value="completed">Completed</option>
      <option value="cancelled">Cancelled</option>
    </>
  )}
</select>
          </div>

          <div className="form-group">
            <label>Payment Terms *</label>
            <select
              required
              value={contractForm.payment_terms}
              onChange={(e) => setContractForm({ ...contractForm, payment_terms: e.target.value })}
            >
              <option value="">Select Payment Terms</option>
              <option value="advance">Advance</option>
              <option value="full_payment">Full Payment</option>
              <option value="percent_advance">50 Percent Advance</option>
              <option value="after_event">After Event</option>
              <option value="milestone_based">Milestone Based</option>
            </select>
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              value={contractForm.description}
              onChange={(e) => setContractForm({ ...contractForm, description: e.target.value })}
              placeholder="Enter contract description"
            />
          </div>
        </div>

        {contractError && (
          <p className="error-message">{contractError}</p>
        )}

        <div className="modal-actions">
          <button
            type="button"
            onClick={() => setContractModalOpen(false)}
            disabled={contractSaving}
          >
            Cancel
          </button>

          <button type="submit" disabled={contractSaving}>
            {contractSaving ? 'Saving...' : editingContract ? 'Update Contract' : 'Create Contract'}
          </button>
        </div>
      </form>
    </div>
  </div>
)}
  {/* ADD / EDIT EVENT MODAL */}
  {modalOpen && (
    <div
      onClick={() => !saving && setModalOpen(false)}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 13, 35, 0.65)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '20px',
        zIndex: 1000,
        overflowY: 'auto',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#fff',
          width: '100%',
          maxWidth: '720px',
          maxHeight: '90vh',
          overflowY: 'auto',
          borderRadius: '16px',
          padding: '28px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
        }}
      >
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '22px',
        }}>
          <div>
            <h2 style={{
              margin: 0,
               color: '#20243a',
                 fontSize: '24px',
                 fontWeight: 700,
                 textAlign: 'left',
                 }}>
              {editingEvent ? 'Edit Event' : 'Create New Event'}
            </h2>
            <p style={{ color: '#888', marginBottom: 0 }}>
              Event information will be saved in ServiceNow.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setModalOpen(false)}
            disabled={saving}
            style={{
              border: 'none',
              background: '#f1eff7',
              borderRadius: '8px',
              padding: '8px 12px',
              cursor: 'pointer',
            }}
          >
            ✕
          </button>
        </div>

        <form onSubmit={saveEvent}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: '16px',
          }}>
            <label>
              Event Name *
              <input
                required
                value={form.event_name}
                onChange={(e) => handleFormChange('event_name', e.target.value)}
                placeholder="Enter event name"
                style={inputStyle}
              />
            </label>

            <label>
              Event Type
              <select
                value={form.event_type}
                onChange={(e) => handleFormChange('event_type', e.target.value)}
                style={inputStyle}
              >
                <option>Music Concert</option>
                <option>Music Festival</option>
                <option>Corporate Event</option>
                <option>Cultural Event</option>
              </select>
            </label>

            <label>
              Venue Name *
              <input
                required
                value={form.venue_name}
                onChange={(e) => handleFormChange('venue_name', e.target.value)}
                placeholder="Enter venue"
                style={inputStyle}
              />
            </label>

            <label>
              City *
              <input
                required
                value={form.city}
                onChange={(e) => handleFormChange('city', e.target.value)}
                placeholder="Enter city"
                style={inputStyle}
              />
            </label>

            <label>
              Venue Address
              <input
                value={form.venue_address}
                onChange={(e) => handleFormChange('venue_address', e.target.value)}
                placeholder="Enter venue address"
                style={inputStyle}
              />
            </label>

            <label>
              Event Status
              <select
                value={form.event_status}
                onChange={(e) => handleFormChange('event_status', e.target.value)}
                style={inputStyle}
              >
                <option>Draft</option>
                <option>Planned</option>
                <option>Confirmed</option>
                <option>In Progress</option>
                <option>Completed</option>
                <option>Cancelled</option>
              </select>
            </label>

            <label>
              Start Date & Time
              <input
                type="datetime-local"
                value={form.start_date_time}
                onChange={(e) => handleFormChange('start_date_time', e.target.value)}
                style={inputStyle}
              />
            </label>

            <label>
              End Date & Time
              <input
                type="datetime-local"
                value={form.end_date_time}
                onChange={(e) => handleFormChange('end_date_time', e.target.value)}
                style={inputStyle}
              />
            </label>

            <label>
              Expected Attendance
              <input
                type="number"
                min="0"
                value={form.expected_attendance}
                onChange={(e) => handleFormChange('expected_attendance', e.target.value)}
                placeholder="e.g. 5000"
                style={inputStyle}
              />
            </label>

            <label>
              Budget
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.budget}
                onChange={(e) => handleFormChange('budget', e.target.value)}
                placeholder="Enter budget"
                style={inputStyle}
              />
            </label>
          </div>

          <label style={{ display: 'block', marginTop: '16px' }}>
            Description
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => handleFormChange('description', e.target.value)}
              placeholder="Describe the event..."
              style={{ ...inputStyle, resize: 'vertical' }}
            />
          </label>

          {formError && (
            <p style={{ color: '#c0392b', marginTop: '14px' }}>
              {formError}
            </p>
          )}

          <div style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '12px',
            marginTop: '24px',
          }}>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              disabled={saving}
              style={secondaryButtonStyle}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="primary-button"
            >
              {saving
                ? 'Saving...'
                : editingEvent
                  ? 'Save Changes'
                  : 'Create Event'}
            </button>
          </div>
        </form>
            </div>
    </div>
  )}

  {/* ARTIST MODAL */}
  {artistModalOpen && (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '20px',
    }}>
      <div style={{
        background: '#fff',
        padding: '28px',
        borderRadius: '12px',
        width: '100%',
        maxWidth: '550px',
        maxHeight: '90vh',
        overflowY: 'auto',
      }}>
        <h2>{editingArtist ? 'Edit Artist' : 'Add New Artist'}</h2>

        <form onSubmit={editingArtist ? updateArtist : saveArtist}>
          <div style={{ marginTop: '20px' }}>
  <label>Artist Name *</label>
  <input
    style={inputStyle}
    value={artistForm.artist_name}
    onChange={(e) => setArtistForm({ ...artistForm, artist_name: e.target.value })}
    placeholder="Enter artist name"
    required
  />

  <label>Genre</label>
<select
  style={inputStyle}
  value={artistForm.artist_genre}
  onChange={(e) =>
    setArtistForm({ ...artistForm, artist_genre: e.target.value })
  }
>
  <option value="">Select Genre</option>
  <option value="pop">Pop</option>
  <option value="rock">Rock</option>
  <option value="classical">Classical</option>
  <option value="hip_hop">Hip-Hop</option>
  <option value="electronic">Electronic</option>
</select>

  <label>Email</label>
  <input
    type="email"
    style={inputStyle}
    value={artistForm.artist_email}
    onChange={(e) => setArtistForm({ ...artistForm, artist_email: e.target.value })}
    placeholder="Enter email"
  />

  <label>Contact Number</label>
  <input
    style={inputStyle}
    value={artistForm.contact_number}
    onChange={(e) => setArtistForm({ ...artistForm, contact_number: e.target.value })}
    placeholder="Enter contact number"
  />
  <label>Associated Event</label>
<select
  style={inputStyle}
  value={artistForm.associated_event}
  onChange={(e) =>
    setArtistForm({
      ...artistForm,
      associated_event: e.target.value,
    })
  }
>
  <option value="">Select Event</option>
  {events.map((event) => (
    <option key={event.sys_id} value={event.sys_id}>
      {event.event_name}
    </option>
  ))}
</select>

  <label>Artist Fee</label>
  <input
    type="number"
    style={inputStyle}
    value={artistForm.artist_fee}
    onChange={(e) => setArtistForm({ ...artistForm, artist_fee: e.target.value })}
    placeholder="Enter agreed fee"
    min="0"
  />

  <label>Status</label>
<select
  style={inputStyle}
  value={artistForm.artist_status}
  onChange={(e) =>
    setArtistForm({ ...artistForm, artist_status: e.target.value })
  }
>
  <option value="proposed">Proposed</option>
  <option value="confirmed">Confirmed</option>
  <option value="cancelled">Cancelled</option>
</select>

  {artistError && (
    <p style={{ color: 'red', marginTop: '12px' }}>{artistError}</p>
  )}
</div>

          <div style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '12px',
            marginTop: '24px',
          }}>
            <button
              type="button"
              onClick={() => setArtistModalOpen(false)}
              disabled={artistSaving}
              style={secondaryButtonStyle}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={artistSaving}
              className="primary-button"
            >
              {artistSaving
               ? 'Saving...'
               : editingArtist
                ? 'Update Artist'
                : 'Create Artist'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )}
{/* ADD / EDIT VENDOR MODAL */}
{vendorModalOpen && (
  <div style={{
    position: 'fixed',
    inset: 0,
    background: 'rgba(0,0,0,0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    padding: '20px',
  }}>
    <div style={{
      background: '#fff',
      padding: '28px',
      borderRadius: '12px',
      width: '100%',
      maxWidth: '550px',
      maxHeight: '90vh',
      overflowY: 'auto',
    }}>
      <h2>{editingVendor ? 'Edit Vendor' : 'Add New Vendor'}</h2>

      <form onSubmit={editingVendor ? updateVendor : saveVendor}>
        <div style={{ marginTop: '20px' }}>

          <label>Vendor Name *</label>
          <input
            style={inputStyle}
            value={vendorForm.vendor_name}
            onChange={(e) =>
              setVendorForm({ ...vendorForm, vendor_name: e.target.value })
            }
            placeholder="Enter vendor name"
            required
          />

          <label>Vendor Type *</label>
          <select
            style={inputStyle}
            value={vendorForm.vendor_type}
            onChange={(e) =>
              setVendorForm({ ...vendorForm, vendor_type: e.target.value })
            }
            required
          >
            <option value="">Select Vendor Type</option>
            <option value="sound">Sound</option>
            <option value="transportation">Transportation</option>
            <option value="security">Security</option>
            <option value="lighting">Lighting</option>
            <option value="catering">Catering</option>
            <option value="stage_production">Stage Production</option>
          </select>

          <label>Contact Person</label>
          <input
            style={inputStyle}
            value={vendorForm.contact_person}
            onChange={(e) =>
              setVendorForm({ ...vendorForm, contact_person: e.target.value })
            }
            placeholder="Enter contact person"
          />

          <label>Email</label>
          <input
            type="email"
            style={inputStyle}
            value={vendorForm.email}
            onChange={(e) =>
              setVendorForm({ ...vendorForm, email: e.target.value })
            }
            placeholder="Enter email"
          />

          <label>Phone Number</label>
          <input
            style={inputStyle}
            value={vendorForm.phone_number}
            onChange={(e) =>
              setVendorForm({ ...vendorForm, phone_number: e.target.value })
            }
            placeholder="Enter phone number"
          />

          <label>Address</label>
          <input
            style={inputStyle}
            value={vendorForm.address}
            onChange={(e) =>
              setVendorForm({ ...vendorForm, address: e.target.value })
            }
            placeholder="Enter vendor address"
          />

          <label>Contract Status</label>
          <select
            style={inputStyle}
            value={vendorForm.contract_status}
            onChange={(e) =>
              setVendorForm({ ...vendorForm, contract_status: e.target.value })
            }
          >
            <option value="draft">Draft</option>
            <option value="active">Active</option>
            <option value="expired">Expired</option>
            <option value="terminated">Terminated</option>
          </select>

          <label>Contract Start Date</label>
          <input
            type="date"
            style={inputStyle}
            value={vendorForm.contract_start_date}
            onChange={(e) =>
              setVendorForm({
                ...vendorForm,
                contract_start_date: e.target.value,
              })
            }
          />

          <label>Contract End Date</label>
          <input
            type="date"
            style={inputStyle}
            value={vendorForm.contract_end_date}
            onChange={(e) =>
              setVendorForm({
                ...vendorForm,
                contract_end_date: e.target.value,
              })
            }
          />

          <label>Payment Terms</label>
          <select
            style={inputStyle}
            value={vendorForm.payment_terms}
            onChange={(e) =>
              setVendorForm({ ...vendorForm, payment_terms: e.target.value })
            }
          >
            <option value="">Select Payment Terms</option>
            <option value="advance">Advance</option>
            <option value="on_completion">On Completion</option>
            <option value="milestone_based">Milestone Based</option>
            <option value="net_30">Net 30</option>
          </select>

          <label style={{ marginTop: '15px' }}>
            <input
              type="checkbox"
              checked={vendorForm.active}
              onChange={(e) =>
                setVendorForm({ ...vendorForm, active: e.target.checked })
              }
              style={{ marginRight: '8px' }}
            />
            Active Vendor
          </label>

          {vendorError && (
            <p style={{ color: 'red', marginTop: '12px' }}>
              {vendorError}
            </p>
          )}
        </div>

        <div style={{
          display: 'flex',
          justifyContent: 'flex-end',
          gap: '12px',
          marginTop: '24px',
        }}>
          <button
            type="button"
            onClick={() => setVendorModalOpen(false)}
            disabled={vendorSaving}
            style={secondaryButtonStyle}
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={vendorSaving}
            className="primary-button"
          >
            {vendorSaving
              ? 'Saving...'
              : editingVendor
                ? 'Update Vendor'
                : 'Create Vendor'}
          </button>
        </div>
      </form>
    </div>
  </div>
)}
{/* ADD / EDIT SETTLEMENT MODAL */}
{settlementModalOpen && (
  <div style={{
    position: 'fixed',
    inset: 0,
    background: 'rgba(0,0,0,0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    padding: '20px',
  }}>
    <div style={{
      background: '#fff',
      padding: '28px',
      borderRadius: '12px',
      width: '100%',
      maxWidth: '650px',
      maxHeight: '90vh',
      overflowY: 'auto',
    }}>
      <h2>{editingSettlement ? 'Edit Settlement' : 'Add Settlement'}</h2>

      <form onSubmit={saveSettlement}>
        <h3>Event Details</h3>

        <div style={{ marginBottom: '18px' }}>
  <label>Event</label>
  <select
    style={inputStyle}
    value={settlementForm.event}
    onChange={(e) => setSettlementForm({
      ...settlementForm,
      event: e.target.value
    })}
    required
  >
    <option value="">Select Event</option>
    {events.map((event: any) => (
      <option key={event.sys_id} value={event.sys_id}>
        {event.event_name}
      </option>
    ))}
  </select>
</div>

<div style={{ marginBottom: '18px' }}>
  <label>Artist</label>
  <select
    style={inputStyle}
    value={settlementForm.artist}
    onChange={(e) => setSettlementForm({
      ...settlementForm,
      artist: e.target.value
    })}
  >
    <option value="">Select Artist</option>
    {artists.map((artist: any) => (
      <option key={artist.sys_id} value={artist.sys_id}>
        {artist.artist_name}
      </option>
    ))}
  </select>
</div>
<div style={{ marginBottom: '18px' }}>
  <label>Contract Vendor</label>
  <select
    style={inputStyle}
    value={settlementForm.contract_vendor}
    onChange={(e) => setSettlementForm({
      ...settlementForm,
      contract_vendor: e.target.value
    })}
  >
    <option value="">Select Contract Vendor</option>
    {contracts.map((contract: any) => (
      <option key={contract.sys_id} value={contract.sys_id}>
        {contract.contract_title}
      </option>
    ))}
  </select>
</div>
<h3>Financial Details</h3>

<div style={{ marginBottom: '18px' }}>
  <label>Total Revenue (₹)</label>
  <input
    type="number"
    min="0"
    style={inputStyle}
    value={settlementForm.total_revenue}
    onChange={(e) => setSettlementForm({
      ...settlementForm,
      total_revenue: e.target.value
    })}
  />
</div>

<div style={{ marginBottom: '18px' }}>
  <label>Total Expenses (₹)</label>
  <input
    type="number"
    min="0"
    style={inputStyle}
    value={settlementForm.total_expenses}
    onChange={(e) => setSettlementForm({
      ...settlementForm,
      total_expenses: e.target.value
    })}
  />
</div>

<div style={{ marginBottom: '18px' }}>
  <label>Artist Payment (₹)</label>
  <input
    type="number"
    min="0"
    style={inputStyle}
    value={settlementForm.artist_payment}
    onChange={(e) => setSettlementForm({
      ...settlementForm,
      artist_payment: e.target.value
    })}
  />
</div>

<div style={{ marginBottom: '18px' }}>
  <label>Vendor Payment (₹)</label>
  <input
    type="number"
    min="0"
    style={inputStyle}
    value={settlementForm.vendor_payment}
    onChange={(e) => setSettlementForm({
      ...settlementForm,
      vendor_payment: e.target.value
    })}
  />
</div>
<h3>Payment Information</h3>

<div style={{ marginBottom: '18px' }}>
  <label>Settlement Status</label>
  <select
  style={inputStyle}
  value={settlementForm.settlement_status}
  onChange={(e) => setSettlementForm({
    ...settlementForm,
    settlement_status: e.target.value
  })}
  required
  disabled={!!editingSettlement && !hasRole('finance_head')}
>
  <option value="pending">Pending</option>
  <option value="completed">Completed</option>
  {hasRole('finance_head') && (
    <>
      <option value="approved">Approved</option>
      <option value="rejected">Rejected</option>
    </>
  )}
</select>
</div>

<div style={{ marginBottom: '18px' }}>
  <label>Settlement Date</label>
  <input
    type="date"
    style={inputStyle}
    value={settlementForm.settlement_date}
    onChange={(e) => setSettlementForm({
      ...settlementForm,
      settlement_date: e.target.value
    })}
  />
</div>
<div style={{ marginBottom: '18px' }}>
  <label>Payment Reference</label>
  <input
    type="text"
    style={inputStyle}
    value={settlementForm.payment_reference}
    onChange={(e) => setSettlementForm({
      ...settlementForm,
      payment_reference: e.target.value
    })}
    placeholder="Enter transaction/reference ID"
  />
</div>

<div style={{ marginBottom: '18px' }}>
  <label>Remarks</label>
  <textarea
    style={inputStyle}
    rows={3}
    value={settlementForm.remarks}
    onChange={(e) => setSettlementForm({
      ...settlementForm,
      remarks: e.target.value
    })}
    placeholder="Additional settlement notes..."
  />
</div>
<div style={{
  marginBottom: '20px',
  padding: '15px',
  background: '#f0fdf4',
  borderRadius: '8px',
}}>
  <label>Net Profit (Automatically Calculated)</label>
  <h2 style={{ margin: '8px 0', color: '#15803d' }}>
    ₹{(
      (Number(settlementForm.total_revenue) || 0) -
      (Number(settlementForm.total_expenses) || 0)
    ).toLocaleString('en-IN')}
  </h2>
</div>

{settlementError && (
  <p style={{ color: 'red', marginBottom: '12px' }}>
    {settlementError}
  </p>
)}

<div style={{
  display: 'flex',
  justifyContent: 'flex-end',
  gap: '10px',
}}>
  <button
    type="button"
    className="secondary-button"
    onClick={() => {
      setSettlementModalOpen(false)
      setEditingSettlement(null)
    }}
  >
    Cancel
  </button>

  <button
    type="submit"
    className="primary-button"
    disabled={settlementSaving}
  >
    {settlementSaving
      ? 'Saving...'
      : editingSettlement
        ? 'Update Settlement'
        : 'Create Settlement'}
  </button>
</div>
      </form>
    </div>
  </div>
)}
</div>

)
}



const inputStyle: React.CSSProperties = {
display: 'block',
width: '100%',
boxSizing: 'border-box',
marginTop: '7px',
padding: '11px 12px',
border: '1px solid #ddd',
borderRadius: '8px',
fontSize: '14px',
background: '#fff',
}

const secondaryButtonStyle: React.CSSProperties = {
padding: '11px 18px',
border: '1px solid #ddd',
borderRadius: '8px',
background: '#fff',
cursor: 'pointer',
}

export default App
