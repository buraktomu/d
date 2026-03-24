import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './Header.css'

const Header = () => {
  const { user, userData, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <header className="header-container">
      <div className="logo">
        <h1>GameScore</h1>
      </div>
      <nav className="navigation">
        <ul>
          <li><Link to="/anasayfa">Anasayfa</Link></li>
          <li><Link to="/bakiye">Bakiye Yükle</Link></li>
        </ul>
      </nav>
      <div className="header-right">
        {userData && (
          <div className="bakiye-badge">
            💰 {userData.bakiye} ₺
          </div>
        )}
        {user ? (
          <button className="logout-btn" onClick={handleLogout}>Çıkış</button>
        ) : (
          <Link to="/login" className="logout-btn">Giriş Yap</Link>
        )}
      </div>
    </header>
  )
}

export default Header