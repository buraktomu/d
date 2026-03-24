import React from 'react'
import { useNavigate } from 'react-router-dom'
import './ana.css'

const Ana = () => {
  const navigate = useNavigate()

  return (
    <div className="game-select">
      <h1>Oyun Seç</h1>
      <div className="game-cards">
        <div className="card" onClick={() => navigate('/')}>
          <div className="card-icon"></div>
          <h2>Yıldız Oyunu</h2>
          <p>Gizli kareleri aç, yıldızları bul!</p>
        </div>
        <div className="card" onClick={() => navigate('/oyun4')}>
  <div className="card-icon">🥚</div>
  <h2>Yumurta Taşı</h2>
  <p>Kıskacı kontrol et!</p>
</div>

        <div className="card" onClick={() => navigate('/oyun2')}>
          <div className="card-icon"></div>
          <h2>X O X</h2>
          
        </div>

        <div className="card" onClick={() => navigate('/oyun3')}>
          <div className="card-icon"></div>
          <h2>Boyama</h2>

          <div className="card" onClick={() => navigate('/oyun5')}>
  <div className="card-icon">🔐</div>
  <h2>Kasa Soygunu</h2>
  <p>Kilitleri aç, kasayı soy!</p>
</div>
  
        </div>
        
      </div>
    </div>
  )
}

export default Ana