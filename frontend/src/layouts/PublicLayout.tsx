import { Outlet } from 'react-router-dom'
import { Navbar } from '../components/layout/Navbar'
import { Footer } from '../components/layout/Footer'

export function PublicLayout() {
  return (
    <div className="public-shell">
      <a href="#contenu" className="skip-link">
        Aller au contenu
      </a>
      <Navbar />
      <main id="contenu" className="main-content">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
