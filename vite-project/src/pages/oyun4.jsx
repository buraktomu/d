import { useState, useRef, useEffect, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import './oyun4.css'

const ZORLUK = {
  kolay: { label: '🟢 Kolay', carpan: 1.5, hiz: 2, spawnHiz: 2000, aciklama: '3 can, yavaş düşüş' },
  orta:  { label: '🟡 Orta',  carpan: 2,   hiz: 3.5, spawnHiz: 1400, aciklama: 'Orta hız' },
  zor:   { label: '🔴 Zor',   carpan: 3,   hiz: 5.5, spawnHiz: 900,  aciklama: 'Hızlı ve çok hediye' },
}

const BET_MIKTARLARI = [10, 25, 50, 100]
const CANVAS_W = 400
const CANVAS_H = 500
const KISKAC_Y = 450
const KISKAC_W = 70
const KISKAC_H = 20
const HEDEF_PUAN = 10

const HEDIYE_TIPLERI = [
  { emoji: '🎁', puan: 1, renk: '#e94560' },
  { emoji: '⭐', puan: 2, renk: '#f1c40f' },
  { emoji: '💎', puan: 3, renk: '#3498db' },
  { emoji: '💣', puan: -1, renk: '#555', bomba: true },
]

export default function Oyun4() {
  const { userData, bakiyeGuncelle } = useAuth()
  const canvasRef = useRef(null)
  const animRef = useRef(null)
  const spawnRef = useRef(null)
  const stateRef = useRef({})

  const [phase, setPhase] = useState('setup')
  const [zorluk, setZorluk] = useState('orta')
  const [bet, setBet] = useState(10)
  const [result, setResult] = useState(null)
  const [puan, setPuan] = useState(0)
  const [can, setCan] = useState(3)

  const initState = (z) => ({
    kiskacX: CANVAS_W / 2,
    hediyeler: [],
    puan: 0,
    can: 3,
    phase: 'playing',
    tutmaOrani: ZORLUK[z].tutmaOran || 1,
    efektler: [],
  })

  const drawGame = useCallback((ctx, s, z) => {
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H)

    // Arkaplan
    const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H)
    bgGrad.addColorStop(0, '#0d0d2e')
    bgGrad.addColorStop(1, '#1a1a3e')
    ctx.fillStyle = bgGrad
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)

    // Zemin çizgisi
    ctx.strokeStyle = 'rgba(255,255,255,0.1)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(0, KISKAC_Y + KISKAC_H + 5)
    ctx.lineTo(CANVAS_W, KISKAC_Y + KISKAC_H + 5)
    ctx.stroke()

    // Kıskaç
    const kx = s.kiskacX
    const tutmaRenk = '#3498db'

    // Kıskaç gövdesi
    const kGrad = ctx.createLinearGradient(kx - KISKAC_W/2, KISKAC_Y, kx + KISKAC_W/2, KISKAC_Y + KISKAC_H)
    kGrad.addColorStop(0, '#1a6e9e')
    kGrad.addColorStop(1, '#3498db')
    ctx.fillStyle = kGrad
    ctx.beginPath()
    ctx.rect(kx - KISKAC_W/2, KISKAC_Y, KISKAC_W, KISKAC_H)
    ctx.fill()

    // Kıskaç sol çene
    ctx.fillStyle = '#2980b9'
    ctx.beginPath()
    ctx.moveTo(kx - KISKAC_W/2, KISKAC_Y)
    ctx.lineTo(kx - KISKAC_W/2 - 10, KISKAC_Y - 15)
    ctx.lineTo(kx - KISKAC_W/2 + 10, KISKAC_Y - 15)
    ctx.closePath()
    ctx.fill()

    // Kıskaç sağ çene
    ctx.beginPath()
    ctx.moveTo(kx + KISKAC_W/2, KISKAC_Y)
    ctx.lineTo(kx + KISKAC_W/2 - 10, KISKAC_Y - 15)
    ctx.lineTo(kx + KISKAC_W/2 + 10, KISKAC_Y - 15)
    ctx.closePath()
    ctx.fill()

    // Parlaklık
    ctx.fillStyle = 'rgba(255,255,255,0.15)'
    ctx.beginPath()
    ctx.rect(kx - KISKAC_W/2 + 4, KISKAC_Y + 3, KISKAC_W - 8, 4)
    ctx.fill()

    // Hediyeler
    s.hediyeler.forEach(h => {
      // Gölge
      ctx.fillStyle = 'rgba(0,0,0,0.3)'
      ctx.beginPath()
      ctx.ellipse(h.x + 3, h.y + 3, 18, 18, 0, 0, Math.PI * 2)
      ctx.fill()

      // Daire arka plan
      ctx.fillStyle = h.renk + '33'
      ctx.beginPath()
      ctx.arc(h.x, h.y, 20, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = h.renk
      ctx.lineWidth = 2
      ctx.stroke()

      // Emoji
      ctx.font = '22px serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(h.emoji, h.x, h.y)
    })

    // Efektler (puan popup)
    ctx.textBaseline = 'alphabetic'
    s.efektler.forEach(e => {
      ctx.globalAlpha = e.alpha
      ctx.font = 'bold 20px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillStyle = e.renk
      ctx.fillText(e.text, e.x, e.y)
      ctx.globalAlpha = 1
    })

  }, [])

  const spawnHediye = useCallback((z) => {
    const tip = HEDIYE_TIPLERI[Math.floor(Math.random() * HEDIYE_TIPLERI.length)]
    const s = stateRef.current
    s.hediyeler.push({
      id: Date.now() + Math.random(),
      x: 30 + Math.random() * (CANVAS_W - 60),
      y: -20,
      hiz: ZORLUK[z].hiz + Math.random() * 1.5,
      ...tip,
    })
  }, [])

  const endGame = useCallback(async (tip, sonPuan, currentBet, currentZorluk) => {
    clearInterval(spawnRef.current)
    cancelAnimationFrame(animRef.current)

    let msg, yeniBakiye
    if (tip === 'win') {
      const kazanc = Math.floor(currentBet * ZORLUK[currentZorluk].carpan)
      yeniBakiye = userData.bakiye - currentBet + kazanc
      msg = { type: 'win', text: `🎉 ${sonPuan} puan! +${kazanc - currentBet} ₺` }
    } else {
      yeniBakiye = userData.bakiye - currentBet
      msg = { type: 'lose', text: `💔 Canın bitti! -${currentBet} ₺` }
    }

    await bakiyeGuncelle(yeniBakiye)
    setResult(msg)
    setPhase('result')
  }, [userData, bakiyeGuncelle])

  const gameLoop = useCallback((z, currentBet) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const s = stateRef.current
    if (s.phase !== 'playing') return

    // Hediyeleri hareket ettir
    const yakalananlar = []
    const kacilanlar = []

    s.hediyeler = s.hediyeler.filter(h => {
      h.y += h.hiz

      // Kıskaçla çarpışma
      if (
        h.y + 20 >= KISKAC_Y &&
        h.y - 20 <= KISKAC_Y + KISKAC_H &&
        h.x >= s.kiskacX - KISKAC_W / 2 - 15 &&
        h.x <= s.kiskacX + KISKAC_W / 2 + 15
      ) {
        yakalananlar.push(h)
        return false
      }

      // Ekrandan çıktı
      if (h.y > CANVAS_H + 20) {
        if (!h.bomba) kacilanlar.push(h)
        return false
      }

      return true
    })

    // Yakalananları işle
    yakalananlar.forEach(h => {
      if (h.bomba) {
        s.can = Math.max(0, s.can - 1)
        setCan(s.can)
        s.efektler.push({ x: h.x, y: h.y, text: '💥 -CAN', renk: '#e94560', alpha: 1, vy: -2 })
      } else {
        s.puan += h.puan
        setPuan(s.puan)
        s.efektler.push({
          x: h.x, y: h.y,
          text: `+${h.puan}`,
          renk: h.renk,
          alpha: 1,
          vy: -2
        })
      }
    })

    // Kaçırılanları işle
    kacilanlar.forEach(h => {
      s.can = Math.max(0, s.can - 1)
      setCan(s.can)
      s.efektler.push({ x: h.x, y: CANVAS_H - 20, text: '❌', renk: '#e94560', alpha: 1, vy: -2 })
    })

    // Efektleri güncelle
    s.efektler = s.efektler.filter(e => {
      e.y += e.vy
      e.alpha -= 0.03
      return e.alpha > 0
    })

    drawGame(ctx, s, z)

    // Oyun bitti mi?
    if (s.can <= 0) {
      s.phase = 'done'
      endGame('lose', s.puan, currentBet, z)
      return
    }
    if (s.puan >= HEDEF_PUAN) {
      s.phase = 'done'
      endGame('win', s.puan, currentBet, z)
      return
    }

    animRef.current = requestAnimationFrame(() => gameLoop(z, currentBet))
  }, [drawGame, endGame])

  useEffect(() => {
    if (phase !== 'playing') return
    const s = initState(zorluk)
    stateRef.current = s

    spawnRef.current = setInterval(() => spawnHediye(zorluk), ZORLUK[zorluk].spawnHiz)
    animRef.current = requestAnimationFrame(() => gameLoop(zorluk, bet))

    return () => {
      clearInterval(spawnRef.current)
      cancelAnimationFrame(animRef.current)
    }
  }, [phase])

  useEffect(() => {
    if (phase !== 'playing') return
    const canvas = canvasRef.current
    if (!canvas) return

    const handleMove = (e) => {
      const rect = canvas.getBoundingClientRect()
      const scaleX = CANVAS_W / rect.width
      const clientX = e.touches ? e.touches[0].clientX : e.clientX
      const x = (clientX - rect.left) * scaleX
      stateRef.current.kiskacX = Math.max(KISKAC_W/2, Math.min(CANVAS_W - KISKAC_W/2, x))
    }

    canvas.addEventListener('mousemove', handleMove)
    canvas.addEventListener('touchmove', handleMove, { passive: true })
    return () => {
      canvas.removeEventListener('mousemove', handleMove)
      canvas.removeEventListener('touchmove', handleMove)
    }
  }, [phase])

  const startGame = () => {
    if (!userData || userData.bakiye < bet) return
    setPuan(0)
    setCan(3)
    setResult(null)
    setPhase('playing')
  }

  const reset = () => {
    clearInterval(spawnRef.current)
    cancelAnimationFrame(animRef.current)
    setPhase('setup')
    setResult(null)
    setPuan(0)
    setCan(3)
  }

  return (
    <div className="oyun4-wrapper">
      <h1 className="oyun4-title">🎁 Hediye Avı</h1>

      {phase === 'setup' && (
        <div className="oyun4-setup">
          <div className="bakiye-info">💰 Bakiye: <span>{userData?.bakiye || 0} ₺</span></div>

          <div className="setup-section">
            <h3>Zorluk Seç</h3>
            <div className="zorluk-grid">
              {Object.entries(ZORLUK).map(([key, val]) => (
                <div
                  key={key}
                  className={`zorluk-card ${zorluk === key ? 'active' : ''}`}
                  onClick={() => setZorluk(key)}
                >
                  <div className="zorluk-label">{val.label}</div>
                  <div className="zorluk-carpan">x{val.carpan} ödül</div>
                  <div className="zorluk-aciklama">{val.aciklama}</div>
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
            <p>🎁 Düşen hediyeleri kıskaçla yakala!</p>
            <p>🎯 <strong>{HEDEF_PUAN} puan</strong> toplarsan kazanırsın!</p>
            <p>💣 Bombaya çarpma veya hediye kaçırma — <strong>3 can</strong> var!</p>
            <p>⭐ +2 puan &nbsp;&nbsp; 💎 +3 puan &nbsp;&nbsp; 🎁 +1 puan</p>
          </div>

          <div className="kazanc-preview">
            Kazanırsan: <span>+{Math.floor(bet * ZORLUK[zorluk].carpan) - bet} ₺</span>
          </div>

          <button className="baslat-btn" onClick={startGame} disabled={!userData || userData.bakiye < bet}>
            Oyunu Başlat 🎁
          </button>
        </div>
      )}

      {phase === 'playing' && (
        <div className="playing-panel">
          <div className="hud">
            <div className="hud-item">
              ❤️ Can: <span>{Array(can).fill('❤️').join('')}{Array(3-can).fill('🖤').join('')}</span>
            </div>
            <div className="hud-item">
              🏆 Puan: <span className="yesil">{puan} / {HEDEF_PUAN}</span>
            </div>
            <div className="hud-item">Bahis: <span>{bet} ₺</span></div>
          </div>

          <div className="ilerleme-bar-container">
            <div className="ilerleme-bar">
              <div
                className="ilerleme-fill"
                style={{ width: `${Math.min((puan / HEDEF_PUAN) * 100, 100)}%` }}
              />
            </div>
          </div>

          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            className="oyun4-canvas"
          />

          <div className="ipucu">🖱️ Fareyi hareket ettirerek hediyeleri yakala!</div>
          <button className="vazgec-btn" onClick={reset}>Vazgeç</button>
        </div>
      )}

      {phase === 'result' && result && (
        <div className="result-panel">
          <div className={`result-badge ${result.type}`}>{result.text}</div>
          <div className="result-stats">
            <div className="stat">🏆 Puan: <span>{puan}</span></div>
            <div className="stat">❤️ Kalan can: <span>{can}</span></div>
          </div>
          <button className="baslat-btn" onClick={reset}>Tekrar Oyna</button>
        </div>
      )}
    </div>
  )
}