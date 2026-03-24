import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import './Login.css'

export default function Login() {
  const [isRegister, setIsRegister] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login, register } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async () => {
    setError('')
    setLoading(true)
    try {
      if (isRegister) {
        await register(email, password, username)
      } else {
        await login(email, password)
      }
      navigate('/anasayfa')
    } catch (e) {
      setError(e.message)
    }
    setLoading(false)
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <h1>🎮 GAMESCORE</h1>
        <h2>{isRegister ? 'Kayıt Ol' : 'Giriş Yap'}</h2>

        {isRegister && (
          <input
            type="text"
            placeholder="Kullanıcı adı"
            value={username}
            onChange={e => setUsername(e.target.value)}
            className="login-input"
          />
        )}
        <input
          type="email"
          placeholder="E-posta"
          value={email}
          onChange={e => setEmail(e.target.value)}
          className="login-input"
        />
        <input
          type="password"
          placeholder="Şifre"
          value={password}
          onChange={e => setPassword(e.target.value)}
          className="login-input"
        />

        {error && <p className="error-msg">{error}</p>}

        <button className="login-btn" onClick={handleSubmit} disabled={loading}>
          {loading ? 'Yükleniyor...' : (isRegister ? 'Kayıt Ol' : 'Giriş Yap')}
        </button>

        <p className="toggle-text">
          {isRegister ? 'Zaten hesabın var mı?' : 'Hesabın yok mu?'}
          <span onClick={() => setIsRegister(!isRegister)}>
            {isRegister ? ' Giriş Yap' : ' Kayıt Ol'}
          </span>
        </p>
      </div>
    </div>
  )
}