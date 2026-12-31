import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../api/client'
import BottomNavigation from '../components/BottomNavigation'
import PasswordInput from '../components/PasswordInput'
import ThemeToggle from '../components/ThemeToggle'

const formatRupees = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
}).format(Number(value))

export default function Profile() {
  const { user, logout } = useAuth()
  const [company, setCompany] = useState('')
  const [annualSalary, setAnnualSalary] = useState('')
  const [investments, setInvestments] = useState([])
  const [savedProfile, setSavedProfile] = useState(null)
  const [isEditing, setIsEditing] = useState(false)
  const [loadingProfile, setLoadingProfile] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [saveError, setSaveError] = useState('')
  const [saving, setSaving] = useState(false)
  const [password, setPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [passwordSaved, setPasswordSaved] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)
  const nextInvestmentId = useRef(0)
  const initial = user?.name?.charAt(0).toUpperCase() || '?'
  const hasProfileDetails = Boolean(
    company.trim() || annualSalary || investments.length
  )
  const isShowingSavedProfile = !loadingProfile && !loadError && !isEditing && hasProfileDetails

  useEffect(() => {
    let active = true

    const loadProfile = async () => {
      try {
        const { data } = await api.get('/profile')
        if (!active) return

        const loadedProfile = {
          company: data.company || '',
          annualSalary: data.annual_salary == null ? '' : String(data.annual_salary),
          investments: (data.ongoing_investments || []).map((investment) => ({
            id: nextInvestmentId.current++,
            name: investment.name,
            monthlyAmount: String(investment.monthly_amount),
          })),
        }
        setCompany(loadedProfile.company)
        setAnnualSalary(loadedProfile.annualSalary)
        setInvestments(loadedProfile.investments)
        setSavedProfile(loadedProfile)
      } catch (error) {
        console.error('Failed to load profile details:', error)
        if (active) {
          setLoadError(error.response?.data?.detail || 'Unable to load profile details. Please try again.')
        }
      } finally {
        if (active) setLoadingProfile(false)
      }
    }

    loadProfile()
    return () => { active = false }
  }, [])

  const addInvestment = () => {
    const id = nextInvestmentId.current++
    setInvestments((current) => [...current, { id, name: '', monthlyAmount: '' }])
  }

  const updateInvestment = (id, field, value) => {
    setInvestments((current) => current.map((investment) =>
      investment.id === id ? { ...investment, [field]: value } : investment
    ))
  }

  const removeInvestment = (id) => {
    setInvestments((current) => current.filter((investment) => investment.id !== id))
  }

  const cancelEditing = () => {
    if (savedProfile) {
      setCompany(savedProfile.company)
      setAnnualSalary(savedProfile.annualSalary)
      setInvestments(savedProfile.investments)
    }
    setSaveError('')
    setIsEditing(false)
  }

  const saveProfile = async (event) => {
    event.preventDefault()
    setSaveError('')

    const salaryValue = annualSalary.trim() ? Number(annualSalary) : null
    if (salaryValue !== null && (!Number.isFinite(salaryValue) || salaryValue <= 0)) {
      setSaveError('Enter an annual salary greater than zero, or leave it blank.')
      return
    }

    const enteredInvestments = investments.filter(
      (investment) => investment.name.trim() || investment.monthlyAmount.trim()
    )
    if (enteredInvestments.some((investment) => !investment.name.trim() || !investment.monthlyAmount.trim())) {
      setSaveError('Enter both a name and monthly amount for each investment, or remove the empty row.')
      return
    }
    if (enteredInvestments.some((investment) => (
      !Number.isFinite(Number(investment.monthlyAmount)) || Number(investment.monthlyAmount) <= 0
    ))) {
      setSaveError('Each monthly investment amount must be greater than zero.')
      return
    }

    const profile = {
      company: company.trim(),
      annual_salary: salaryValue,
      ongoing_investments: enteredInvestments.map((investment) => ({
        name: investment.name.trim(),
        monthly_amount: Number(investment.monthlyAmount),
      })),
    }

    setSaving(true)
    try {
      await api.put('/profile', profile)
      setCompany(profile.company)
      setAnnualSalary(profile.annual_salary == null ? '' : String(profile.annual_salary))
      const savedInvestments = enteredInvestments.map((investment) => ({
        ...investment,
        name: investment.name.trim(),
        monthlyAmount: String(Number(investment.monthlyAmount)),
      }))
      const updatedProfile = {
        company: profile.company,
        annualSalary: profile.annual_salary == null ? '' : String(profile.annual_salary),
        investments: savedInvestments,
      }
      setInvestments(savedInvestments)
      setSavedProfile(updatedProfile)
      setIsEditing(false)
    } catch (error) {
      console.error('Failed to save profile details:', error)
      setSaveError(error.response?.data?.detail || 'Unable to save profile details. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const savePassword = async (event) => {
    event.preventDefault()
    setPasswordError('')
    setPasswordSaved(false)
    setSavingPassword(true)
    try {
      await api.put('/auth/password', { password })
      setPassword('')
      setPasswordSaved(true)
    } catch (error) {
      console.error('Failed to save account password:', error)
      setPasswordError(error.response?.data?.detail || 'Unable to save your password. Please try again.')
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <>
      <header className="topbar">
        <div className="brand">💰 <span>ExpenseFlow</span></div>
        <div className="userbox"><ThemeToggle /></div>
      </header>

      <main className="container">
        <section className="panel profile-panel">
          <div className="profile-identity">
            <div className="avatar profile-avatar">{initial}</div>
            <div>
              <h1>{user?.name || 'Your profile'}</h1>
              {user?.username && <p>{user.username}</p>}
            </div>
          </div>
          <button className="btn btn-sm profile-logout" onClick={logout}>
            Log out
          </button>
        </section>

        <section className="panel profile-details">
          {!isShowingSavedProfile && <h2>Financial details</h2>}

          {loadingProfile && <p className="profile-status">Loading profile details…</p>}
          {!loadingProfile && loadError && <p className="err" role="alert">{loadError}</p>}

          {isShowingSavedProfile && (
            <section className="profile-saved" aria-labelledby="saved-details-heading">
              <div className="profile-saved-header">
                <div className="profile-saved-title">
                  <h2 id="saved-details-heading">Financial details</h2>
                  <span className="profile-saved-badge">Saved</span>
                </div>
                <button className="btn btn-sm" type="button" onClick={() => setIsEditing(true)}>
                  Edit details
                </button>
              </div>
              <dl className="profile-saved-fields">
                <div>
                  <dt>Company</dt>
                  <dd>{company || 'Not provided'}</dd>
                </div>
                <div>
                  <dt>Annual salary</dt>
                  <dd>
                    {annualSalary
                      ? formatRupees(annualSalary)
                      : 'Not provided'}
                  </dd>
                </div>
                <div className="profile-saved-investments">
                  <dt>Ongoing investments</dt>
                  {investments.length > 0 ? (
                    <ul>
                      {investments.map((investment) => (
                        <li key={investment.id}>
                          <span>{investment.name}</span>
                          <span>{formatRupees(investment.monthlyAmount)} / month</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <dd>Not provided</dd>
                  )}
                </div>
              </dl>
            </section>
          )}

          {!loadingProfile && !loadError && !isEditing && !hasProfileDetails && (
            <div className="profile-empty">
              <p>No financial details saved yet.</p>
              <button className="btn btn-sm" type="button" onClick={() => setIsEditing(true)}>
                Add details
              </button>
            </div>
          )}

          {!loadingProfile && !loadError && isEditing && (
            <form className="profile-form" onSubmit={saveProfile}>
              <div className="profile-fields">
                <div className="field">
                  <label htmlFor="profile-company">Company</label>
                  <input
                    id="profile-company"
                    value={company}
                    onChange={(event) => setCompany(event.target.value)}
                    maxLength={150}
                    placeholder="Company name"
                  />
                </div>
                <div className="field">
                  <label htmlFor="profile-salary">Annual salary (₹)</label>
                  <input
                    id="profile-salary"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={annualSalary}
                    onChange={(event) => setAnnualSalary(event.target.value)}
                    placeholder="Annual amount"
                  />
                </div>
              </div>

              <section className="investments-section" aria-labelledby="investments-heading">
                <div className="investment-heading">
                  <div>
                    <h3 id="investments-heading">Ongoing investments</h3>
                    <p>Enter each investment and its monthly amount.</p>
                  </div>
                  <button className="btn btn-sm" type="button" onClick={addInvestment}>
                    + Add investment
                  </button>
                </div>

                {investments.length === 0 && (
                  <p className="investment-empty">No investments added yet.</p>
                )}

                <div className="investment-list">
                  {investments.map((investment, index) => (
                    <div className="investment-entry" key={investment.id}>
                      <input
                        aria-label={`Investment ${index + 1} name`}
                        value={investment.name}
                        onChange={(event) => updateInvestment(investment.id, 'name', event.target.value)}
                        maxLength={100}
                        placeholder="Investment name"
                      />
                      <input
                        aria-label={`Investment ${index + 1} monthly amount`}
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={investment.monthlyAmount}
                        onChange={(event) => updateInvestment(investment.id, 'monthlyAmount', event.target.value)}
                        placeholder="Monthly amount (₹)"
                      />
                      <button
                        className="remove-investment"
                        type="button"
                        aria-label={`Remove ${investment.name || `investment ${index + 1}`}`}
                        onClick={() => removeInvestment(investment.id)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              {saveError && <p className="err" role="alert">{saveError}</p>}
              <div className="profile-form-actions">
                <button className="btn btn-sm profile-cancel" type="button" onClick={cancelEditing} disabled={saving}>
                  Cancel
                </button>
                <button className="btn btn-sm" type="submit" disabled={saving}>
                  {saving ? 'Saving…' : 'Save profile'}
                </button>
              </div>
            </form>
          )}
        </section>

        <section className="panel profile-details account-security">
          <h2>Account password</h2>
          <p className="profile-status">
            Set or change a password to sign in with this same account using your username or email.
          </p>
          <form className="password-form" onSubmit={savePassword}>
            <div className="field">
              <label htmlFor="account-password">New password</label>
              <PasswordInput
                id="account-password"
                value={password}
                onChange={(event) => { setPassword(event.target.value); setPasswordSaved(false) }}
                autoComplete="new-password"
                minLength={6}
                required
              />
            </div>
            {passwordError && <p className="err" role="alert">{passwordError}</p>}
            {passwordSaved && <p className="profile-status" role="status">Password saved. You can now sign in with it.</p>}
            <button className="btn btn-sm" type="submit" disabled={savingPassword}>
              {savingPassword ? 'Saving…' : 'Save password'}
            </button>
          </form>
        </section>
      </main>

      <BottomNavigation />
    </>
  )
}
