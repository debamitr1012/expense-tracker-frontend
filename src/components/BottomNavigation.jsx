import { NavLink } from 'react-router-dom'

const navigationItems = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/payments', label: 'Payment breakdown' },
  { to: '/monthly', label: 'Monthly report' },
  { to: '/profile', label: 'Profile' },
]

export default function BottomNavigation() {
  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      {navigationItems.map(({ to, label, end }) => (
        <NavLink key={to} to={to} end={end}>
          {label}
        </NavLink>
      ))}
    </nav>
  )
}
