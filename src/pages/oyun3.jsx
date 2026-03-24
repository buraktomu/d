import { useState, useRef, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import './oyun3.css'

const SHAPES = [
  {
    name: 'Ev', icon: '🏠',
    path: 'M 200 60 L 340 170 L 340 360 L 60 360 L 60 170 Z M 150 360 L 150 270 L 250 270 L 250 360 Z',
    fillZones: [[60,170,340,360]]
  },
  {
    name: 'Yıldız', icon: '⭐',
    path: 'M 200 30 L 230 120 L 330 120 L 250 175 L 278 268 L 200 215 L 122 268 L 150 175 L 70 120 L 170 120 Z',
    fillZones: [[70,30,330,268]]
  },
  {
    name: 'Kalp', icon: '❤️',
    path: 'M 200 290 C 200 290 50 195 50 110 C 50 55 105 35 145 58 C 163 68 185 88 200 108 C 215 88 237 68 255 58 C 295 35 350 55 350 110 C 350 195 200 290 200 290 Z',
    fillZones: [[50,35,350,290]]
  },
  {
    name: 'Kelebek', icon: '🦋',
    path: 'M 200 200 C 170 160 80 100 60 60 C 40 20 90 10 130 50 C 155 75 185 150 200 200 C 215 150 245 75 270 50 C 310 10 360 20 340 60 C 320 100 230 160 200 200 Z M 200 200 C 175 225 110 260 90 300 C 70 340 100 365 140 340 C 163 326 192 255 200 200 C 208 255 237 326 260 340 C 300 365 330 340 310 300 C 290 260 225 225 200 200 Z',
    fillZones: [[60,10,340,365]]
  },
  {
    name: 'Araba', icon: '🚗',
    path: 'M 60 240 L 80 180 L 140 150 L 260 150 L 320 180 L 340 240 L 340 290 L 60 290 Z M 110 290 A 35 35 0 1 0 110.1 290 Z M 290 290 A 35 35 0 1 0 290.1 290 Z M 145 180 L 165 155 L 235 155 L 255 180 Z',
    fillZones: [[60,150,340,290]]
  },
  {
    name: 'Ağaç', icon: '🌲',
    path: 'M 200 30 L 300 160 L 250 160 L 320 250 L 255 250 L 310 340 L 90 340 L 145 250 L 80 250 L 150 160 L 100 160 Z M 175 340 L 175 380 L 225 380 L 225 340 Z',
    fillZones: [[80,30,320,380]]
  },
  {
    name: 'Güneş', icon: '☀️',
    path: 'M 200 80 A 80 80 0 1 0 200.1 80 Z M 200 20 L 200 50 M 200 350 L 200 380 M 20 200 L 50 200 M 350 200 L 380 200 M 57 57 L 78 78 M 322 322 L 343 343 M 343 57 L 322 78 M 78 322 L 57 343',
    fillZones: [[120,120,280,280]]
  },
  {
    name: 'Balık', icon: '🐟',
    path: 'M 80 200 L 130 140 L 130 170 L 280 150 C 340 150 370 175 370 200 C 370 225 340 250 280 250 L 130 230 L 130 260 Z M 320 185 A 10 10 0 1 0 320.1 185 Z',
    fillZones: [[80,140,370,260]]
  },
]

const COLORS = [
  '#e74c3c','#e67e22','#f1c40f','#2ecc71',
  '#1abc9c','#3498db','#9b59b6','#e91e63',
  '#ff8a65','#aed581','#4dd0e1','#f06292',
  '#ff5252','#69f0ae','#40c4ff','#ea80fc',
]

const BET_MIKTARLARI = [10, 25, 50, 100]
const SURE = 60 // saniye

export default function Oyun3() {
  const { userData, bakiyeGuncelle } = useAuth()
  const canvasRef = useRef(null)
  const overlayRef = useRef(null)
  const timerRef = useRef(null)

  const [phase, setPhase] = useState('setup')
  const [selectedColor, setSelectedColor] = useState('#e74c3c')
  const [brushSize, setBrushSize] = useState(10)
  const [isEraser, setIsEraser] = useState(false)
  const [isDrawing, setIsDrawing] = useState(false)
  const [selectedShape, setSelectedShape] = useState(0)
  const [bet, setBet] = useState(10)
  const [sure, setSure] = useState(SURE)
  const [result, setResult] = useState(null)
  const [tasmaSayisi, setTasmaSayisi] = useState(0)
  const [animated, setAnimated] = useState(false)
  const lastPos = useRef(null)
  const tasmaSayisiRef = useRef(0)

  useEffect(() => {
    setAnimated(false)
    setTimeout(() => setAnimated(true), 100)
  }, [])

  const drawShape = (ctx, pathStr) => {
    ctx.clearRect(0, 0, 400, 400)
    ctx.fillStyle = '#1a1a2e'
    ctx.fillRect(0, 0, 400, 400)
    const p = new Path2D(pathStr)
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 3
    ctx.stroke(p)
  }

  useEffect(() => {
    if (phase !== 'playing') return
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    drawShape(ctx, SHAPES[selectedShape].path)
    tasmaSayisiRef.current = 0
    setTasmaSayisi(0)
    setSure(SURE)

    timerRef.current = setInterval(() => {
      setSure(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current)
          endGame('timeout')
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timerRef.current)
  }, [phase, selectedShape])

  const isInsideShape = (ctx, x, y) => {
    const p = new Path2D(SHAPES[selectedShape].path)
    return ctx.isPointInPath(p, x, y)
  }

  const getPos = (e) => {
    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    if (e.touches) {
      return {
        x: (e.touches[0].clientX - rect.left) * scaleX,
        y: (e.touches[0].clientY - rect.top) * scaleY,
      }
    }
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    }
  }

  const startDraw = (e) => {
    e.preventDefault()
    setIsDrawing(true)
    lastPos.current = getPos(e)
  }

  const draw = (e) => {
    e.preventDefault()
    if (!isDrawing) return
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const pos = getPos(e)

    // Taşma kontrolü
    if (!isEraser && !isInsideShape(ctx, pos.x, pos.y)) {
      tasmaSayisiRef.current += 1
      setTasmaSayisi(tasmaSayisiRef.current)
      if (tasmaSayisiRef.current >= 50) {
        clearInterval(timerRef.current)
        endGame('tasma')
        return
      }
    }

    ctx.beginPath()
    ctx.moveTo(lastPos.current.x, lastPos.current.y)
    ctx.lineTo(pos.x, pos.y)
    ctx.strokeStyle = isEraser ? '#1a1a2e' : selectedColor
    ctx.lineWidth = brushSize
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.stroke()

    const p = new Path2D(SHAPES[selectedShape].path)
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 3
    ctx.stroke(p)

    lastPos.current = pos
  }

  const stopDraw = () => setIsDrawing(false)
  const dolulukKontrol = () => {
  const canvas = canvasRef.current
  const ctx = canvas.getContext('2d')
  const imageData = ctx.getImageData(0, 0, 400, 400)
  const data = imageData.data

  let toplamPiksel = 0
  let boyanmisPiksel = 0

  for (let y = 0; y < 400; y++) {
    for (let x = 0; x < 400; x++) {
      const p = new Path2D(SHAPES[selectedShape].path)
      if (ctx.isPointInPath(p, x, y)) {
        toplamPiksel++
        const idx = (y * 400 + x) * 4
        const r = data[idx]
        const g = data[idx + 1]
        const b = data[idx + 2]
        // Arka plan rengi #1a1a2e = rgb(26, 26, 46) değilse boyanmış
        if (!(r < 40 && g < 40 && b < 60)) {
          boyanmisPiksel++
        }
      }
    }
  }

  return toplamPiksel > 0 ? (boyanmisPiksel / toplamPiksel) * 100 : 0
}

  const endGame = async (reason) => {
    setPhase('result')
    clearInterval(timerRef.current)
    let msg, yeniBakiye

    if (reason === 'win') {
      const kazanc = bet * 2
      yeniBakiye = userData.bakiye - bet + kazanc
      msg = { type: 'win', text: `🎨 Harika! +${bet} ₺ kazandın!` }
    } else if (reason === 'tasma') {
      yeniBakiye = userData.bakiye - bet
      msg = { type: 'lose', text: `💥 Çok taştın! -${bet} ₺` }
    } else {
      yeniBakiye = userData.bakiye - bet
      msg = { type: 'lose', text: `⏰ Süre doldu! -${bet} ₺` }
    }

    await bakiyeGuncelle(yeniBakiye)
    setResult(msg)
  }

  const startGame = () => {
    if (!userData || userData.bakiye < bet) return
    setPhase('playing')
    setResult(null)
  }

  const reset = () => {
    clearInterval(timerRef.current)
    setPhase('setup')
    setResult(null)
    setTasmaSayisi(0)
    tasmaSayisiRef.current = 0
  }

  const saveImage = () => {
    const canvas = canvasRef.current
    const link = document.createElement('a')
    link.download = 'boyama.png'
    link.href = canvas.toDataURL()
    link.click()
  }

  const tasmaYuzde = Math.min((tasmaSayisi / 50) * 100, 100)

  return (
    <div className={`oyun3-wrapper ${animated ? 'animated' : ''}`}>
      <h1 className="oyun3-title">🎨 Boyama</h1>

      {phase === 'setup' && (
        <div className="oyun3-setup">
          <div className="bakiye-info">
            💰 Bakiye: <span>{userData?.bakiye || 0} ₺</span>
          </div>

          <div className="setup-section">
            <h3>Şekil Seç</h3>
            <div className="shape-grid">
              {SHAPES.map((s, i) => (
                <div
                  key={i}
                  className={`shape-card ${selectedShape === i ? 'active' : ''}`}
                  onClick={() => setSelectedShape(i)}
                >
                  <span className="shape-icon">{s.icon}</span>
                  <span className="shape-name">{s.name}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="setup-section">
            <h3>Bahis Miktarı</h3>
            <div className="bet-grid">
              {BET_MIKTARLARI.map(m => (
                <div
                  key={m}
                  className={`bet-card ${bet === m ? 'active' : ''} ${userData?.bakiye < m ? 'disabled' : ''}`}
                  onClick={() => userData?.bakiye >= m && setBet(m)}
                >
                  {m} ₺
                </div>
              ))}
            </div>
          </div>

          <div className="kural-box">
            <p>🖌️ Şekil <strong>dışına taşarsan</strong> bahsini kaybedersin!</p>
            <p>⏰ <strong>{SURE} saniye</strong> içinde bitir, <strong>+{bet} ₺</strong> kazan!</p>
          </div>

          <button
            className="baslat-btn"
            onClick={startGame}
            disabled={!userData || userData.bakiye < bet}
          >
            Boyamaya Başla 🎨
          </button>
        </div>
      )}

      {phase === 'playing' && (
        <div className="playing-panel">
          <div className="hud">
            <div className={`sure-badge ${sure <= 10 ? 'urgent' : ''}`}>
              ⏰ {sure}s
            </div>
            <div className="tasma-bar-container">
              <span>Taşma:</span>
              <div className="tasma-bar">
                <div
                  className="tasma-fill"
                  style={{ width: `${tasmaYuzde}%` }}
                />
              </div>
            </div>
            <div className="bet-badge">Bahis: {bet} </div>
          </div>

          <div className="oyun3-main">
            <div className="sidebar">
              <div className="section-title">Renkler</div>
              <div className="color-palette">
                {COLORS.map(c => (
                  <div
                    key={c}
                    className={`color-dot ${selectedColor === c && !isEraser ? 'selected' : ''}`}
                    style={{ background: c }}
                    onClick={() => { setSelectedColor(c); setIsEraser(false) }}
                  />
                ))}
              </div>

              <div className="section-title">Fırça</div>
              <input
                type="range" min="2" max="30" value={brushSize}
                onChange={e => setBrushSize(Number(e.target.value))}
                className="brush-slider"
              />
              <div className="brush-preview">
                <div style={{
                  width: brushSize, height: brushSize,
                  background: isEraser ? '#555' : selectedColor,
                  borderRadius: '50%', transition: 'all 0.2s'
                }} />
              </div>

              <div className="action-btns">
                <button
                  className={`tool-btn ${isEraser ? 'active' : ''}`}
                  onClick={() => setIsEraser(!isEraser)}
                >Silgi</button>
                <button className="tool-btn save" onClick={saveImage}>
                  Kaydet
                </button>
                <button
  className="tool-btn win-btn"
  onClick={() => {
    const yuzde = dolulukKontrol()
    if (yuzde >= 80) {
      clearInterval(timerRef.current)
      endGame('win')
    } else {
      alert(`Henüz yeterli değil! %${Math.round(yuzde)} doldurdun. En az %80 gerekli!`)
    }
  }}
>
  Bitir
</button>
                <button className="tool-btn vazgec" onClick={reset}>
                  🚪 Vazgeç
                </button>
              </div>
            </div>

            <canvas
              ref={canvasRef}
              width={400}
              height={400}
              className="drawing-canvas"
              onMouseDown={startDraw}
              onMouseMove={draw}
              onMouseUp={stopDraw}
              onMouseLeave={stopDraw}
              onTouchStart={startDraw}
              onTouchMove={draw}
              onTouchEnd={stopDraw}
            />
          </div>
        </div>
      )}

      {phase === 'result' && result && (
        <div className="result-panel">
          <div className={`result-badge ${result.type}`}>{result.text}</div>
          <canvas
            ref={canvasRef}
            width={400}
            height={400}
            className="drawing-canvas result-canvas"
          />
          <div className="result-actions">
            <button className="baslat-btn" onClick={reset}>Tekrar Oyna</button>
            <button className="tool-btn save" onClick={saveImage}>Kaydet</button>
          </div>
        </div>
      )}
    </div>
  )
}