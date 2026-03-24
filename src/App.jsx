import React, { useState, useEffect } from 'react'
import './App.css'
import Header from './components/header'
import Ana from './pages/ana'
import Game from './pages/oyun2'
import Oyun3 from './pages/oyun3'

import Login from './pages/Login'
import Bakiye from './pages/Bakiye'
import Admin from './pages/Admin'
import Oyun4 from './pages/oyun4'
import Oyun5 from './pages/oyun5'
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'

function PrivateRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="yukleniyor">Yükleniyor...</div>
  return user ? children : <Navigate to="/login" />
}

function AppRoutes() {
  const navigate = useNavigate()

  useEffect(() => {
    const keys = []
    const SECRET = ['a', 'd', 'm', 'i', 'n']
    const handleKey = (e) => {
      keys.push(e.key)
      if (keys.length > SECRET.length) keys.shift()
      if (keys.join('') === SECRET.join('')) navigate('/admin')
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  return (
    <div className="app">
      <Header />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/anasayfa" element={<PrivateRoute><Ana /></PrivateRoute>} />
        <Route path="/oyun5" element={<PrivateRoute><Oyun5 /></PrivateRoute>} />
        <Route path="/oyun2" element={<PrivateRoute><Game /></PrivateRoute>} />
        <Route path="/oyun3" element={<PrivateRoute><Oyun3 /></PrivateRoute>} />
        <Route path="/oyun4" element={<PrivateRoute><Oyun4 /></PrivateRoute>} />
        <Route path="/bakiye" element={<PrivateRoute><Bakiye /></PrivateRoute>} />
        <Route path="/admin" element={<PrivateRoute><Admin /></PrivateRoute>} />
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </div>
  )
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AuthProvider>
  )
}

export default App