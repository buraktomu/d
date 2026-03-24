import { useState, useRef, useEffect, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import './oyun5.css'

const ZORLUK = {
  kolay: { label: '🟢 Kolay', carpan: 1.5, kilitSayisi: 2, hiz: 2, aciklama: '2 kilit, yavaş' },
  orta:  { label: '🟡 Orta',  carpan: 2,   kilitSayisi: 3, hiz: 3.5, aciklama: '3 kilit, orta' },
  zor:   { label: '🔴 Zor',   carpan: 3,   kilitSayisi: 4, hiz: 5,   aciklama: '4 kilit, hızlı' },
}

const BET_MIKTARLARI = [10, 25, 50, 100]
const SURE = 60
const HEDEF_ZONE = 30 // derece cinsinden hedef bölge genişliği

export default function Oyun5() {
  const { userData, bakiyeGuncelle } = useAuth()
  const canvasRef = useRef(null)
  const animRef = useRef(null)
  const timerRef = useRef(null)
  const stateRef = useRef({})

  const [phase, setPhase] = useState('setup')
  const [zorluk, setZorluk] = useState('orta')
  const [bet, setBet] = useState(10)
  const [result, setResult] = useState(null)
  const [sure, setSure] = useState(SURE)
  const [aktifKilit, setAktifKilit] = useState(0)
  const [kilitler, setKilitler] = useState([])

  const initState = (z) => {
    const z_config = ZORLUK[z]
    const yeniKilitler = Array.from({ length: z_config.kilitSayisi }, (_, i) => ({
      id: i,
      aci: 0,
      hiz: z_config.hiz + Math.random() * 2,
      yon: i % 2 === 0 ? 1 : -1,
      hedefAci: Math.random() * 360,
      acildi: false,
    }))
    return {
      kilitler: yeniKilitler,
      aktifKilit: 0,
      phase: 'playing',
    }
  }

  const drawCanvas = useCallback((ctx, s, aktif) => {
    const W = 400, H = 500
    ctx.clearRect(0, 0, W, H)

    // Arkaplan
    const bg = ctx.createLinearGradient(0, 0, 0, H)
    bg.addColorStop(0, '#0d0d1a')
    bg.addColorStop(1, '#1a1a3e')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)

    // Kasa çizimi
    const kasaX = W / 2
    const kasaY = 200
    const kasaW = 260
    const kasaH = 200

    // Kasa gövdesi
    ctx.fillStyle = '#1a2a4a'
    ctx.strokeStyle = '#3498db'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.rect(kasaX - kasaW/2, kasaY - kasaH/2, kasaW, kasaH)
    ctx.fill()
    ctx.stroke()

    // Kasa detayları
    ctx.fillStyle = '#16213e'
    ctx.beginPath()
    ctx.rect(kasaX - kasaW/2 + 10, kasaY - kasaH/2 + 10, kasaW - 20, kasaH - 20)
    ctx.fill()

    // Kasa menteşeleri
    ctx.fillStyle = '#2c3e50'
    ctx.beginPath()
    ctx.rect(kasaX - kasaW/2 - 8, kasaY - 40, 12, 20)
    ctx.fill()
    ctx.beginPath()
    ctx.rect(kasaX - kasaW/2 - 8, kasaY + 20, 12, 20)
    ctx.fill()

    // Kilitler
    s.kilitler.forEach((kilit, i) => {
      const col = i % 2
      const row = Math.floor(i / 2)
      const cx = kasaX - 50 + col * 100
      const cy = kasaY - 50 + row * 100
      const r = 30

      // Kilit dairesi
      ctx.strokeStyle = kilit.acildi ? '#2ecc71' : (i === aktif ? '#f1c40f' : '#1a4a8a')
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.stroke()

      ctx.fillStyle = kilit.acildi ? 'rgba(46,204,113,0.1)' : (i === aktif ? 'rgba(241,196,15,0.1)' : 'rgba(26,74,138,0.1)')
      ctx.fill()

      // Hedef bölge
      if (!kilit.acildi) {
        const hedefRad = (kilit.hedefAci - 90) * Math.PI / 180
        const hedefGenislik = (HEDEF_ZONE * Math.PI) / 180
        ctx.strokeStyle = 'rgba(46,204,113,0.6)'
        ctx.lineWidth = 6
        ctx.beginPath()
        ctx.arc(cx, cy, r, hedefRad - hedefGenislik/2, hedefRad + hedefGenislik/2)
        ctx.stroke()
      }

      // Dönen ibre
      if (!kilit.acildi) {
        const ibreRad = (kilit.aci - 90) * Math.PI / 180
        ctx.strokeStyle = i === aktif ? '#f1c40f' : '#aaa'
        ctx.lineWidth = 3
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(cx, cy)
        ctx.lineTo(cx + Math.cos(ibreRad) * (r - 5), cy + Math.sin(ibreRad) * (r - 5))
        ctx.stroke()

        // Merkez nokta
        ctx.fillStyle = i === aktif ? '#f1c40f' : '#aaa'
        ctx.beginPath()
        ctx.arc(cx, cy, 4, 0, Math.PI * 2)
        ctx.fill()
      } else {
        // Açılmış kilit
        ctx.fillStyle = '#2ecc71'
        ctx.font = '24px serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText('🔓', cx, cy)
      }

      // Kilit numarası
      ctx.fillStyle = kilit.acildi ? '#2ecc71' : (i === aktif ? '#f1c40f' : '#666')
      ctx.font = 'bold 11px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'alphabetic'
      ctx.fillText(`${i + 1}`, cx, cy + r + 14)
    })

    // Kasa kolu
    ctx.fillStyle = '#2c3e50'
    ctx.strokeStyle = '#3498db'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.rect(kasaX + kasaW/2 - 5, kasaY - 20, 20, 40)
    ctx.fill()
    ctx.stroke()

    // Tıklama ipucu
    if (s.phase === 'playing') {
      ctx.fillStyle = 'rgba(241,196,15,0.9)'
      ctx.font = 'bold 14px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('⬇ Yeşil bölgede DURDUR!', W/2, H - 20)
    }

  }, [])

  const gameLoop = useCallback((z) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const s = stateRef.current
    if (s.phase !== 'playing') return

    // İbreleri döndür
    s.kilitler.forEach((kilit, i) => {
      if (!kilit.acildi && i === s.aktifKilit) {
        kilit.aci = (kilit.aci + kilit.hiz * kilit.yon + 360) % 360
      }
    })

    drawCanvas(ctx, s, s.aktifKilit)
    animRef.current = requestAnimationFrame(() => gameLoop(z))
  }, [drawCanvas])

  useEffect(() => {
    if (phase !== 'playing') return
    const s = initState(zorluk)
    stateRef.current = s
    setAktifKilit(0)
    setKilitler(s.kilitler)
    setSure(SURE)

    animRef.current = requestAnimationFrame(() => gameLoop(zorluk))

    timerRef.current = setInterval(() => {
      setSure(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current)
          stateRef.current.phase = 'done'
          endGame('lose')
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => {
      cancelAnimationFrame(animRef.current)
      clearInterval(timerRef.current)
    }
  }, [phase])

  const handleTikla = () => {
    const s = stateRef.current
    if (s.phase !== 'playing') return

    const kilit = s.kilitler[s.aktifKilit]
    if (!kilit || kilit.acildi) return

    // Hedef bölgede mi kontrol et
    const fark = Math.abs(((kilit.aci - kilit.hedefAci) + 360) % 360)
    const normalFark = Math.min(fark, 360 - fark)

    if (normalFark <= HEDEF_ZONE / 2) {
      // Doğru!
      kilit.acildi = true
      const yeniAktif = s.aktifKilit + 1
      s.aktifKilit = yeniAktif
      setAktifKilit(yeniAktif)
      setKilitler([...s.kilitler])

      if (yeniAktif >= s.kilitler.length) {
        s.phase = 'done'
        clearInterval(timerRef.current)
        cancelAnimationFrame(animRef.current)
        endGame('win')
      }
    } else {
      // Yanlış — titreşim efekti
      const canvas = canvasRef.current
      if (canvas) {
        canvas.style.transform = 'translateX(-5px)'
        setTimeout(() => canvas.style.transform = 'translateX(5px)', 80)
        setTimeout(() => canvas.style.transform = 'translateX(0)', 160)
      }
    }
  }

  const endGame = async (tip) => {
    setPhase('result')
    let msg, yeniBakiye
    if (tip === 'win') {
      const kazanc = Math.floor(bet * ZORLUK[zorluk].carpan)
      yeniBakiye = userData.bakiye - bet + kazanc
      msg = { type: 'win', text: `🔓 Kasa açıldı! +${kazanc - bet} ₺` }
    } else {
      yeniBakiye = userData.bakiye - bet
      msg = { type: 'lose', text: `⏰ Süre doldu! -${bet} ₺` }
    }
    await bakiyeGuncelle(yeniBakiye)
    setResult(msg)
  }

  const startGame = () => {
    if (!userData || userData.bakiye < bet) return
    setResult(null)
    setPhase('playing')
  }

  const reset = () => {
    cancelAnimationFrame(animRef.current)
    clearInterval(timerRef.current)
    setPhase('setup')
    setResult(null)
  }

  const acilmisKilit = kilitler.filter(k => k.acildi).length
  const toplamKilit = ZORLUK[zorluk].kilitSayisi

  return (
    <div className="oyun5-wrapper">
      <h1 className="oyun5-title">🔐 Kasa Soygunu</h1>

      {phase === 'setup' && (
        <div className="oyun5-setup">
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
            <p>🔐 İbre yeşil bölgeye gelince tıkla!</p>
            <p>⏰ <strong>60 saniye</strong> içinde tüm kilitleri aç!</p>
            <p>🎯 Tüm kilitler açılırsa <strong>+{Math.floor(bet * ZORLUK[zorluk].carpan) - bet} ₺</strong> kazan!</p>
          </div>

          <button className="baslat-btn" onClick={startGame} disabled={!userData || userData.bakiye < bet}>
            Soyguna Başla 🔐
          </button>
        </div>
      )}

      {phase === 'playing' && (
        <div className="playing-panel">
          <div className="hud">
            <div className={`sure-badge ${sure <= 10 ? 'urgent' : ''}`}>⏰ {sure}s</div>
            <div className="hud-item">🔐 Kilit: <span>{acilmisKilit}/{toplamKilit}</span></div>
            <div className="hud-item">Bahis: <span>{bet} ₺</span></div>
          </div>

          <div className="kilit-ilerleme">
            {kilitler.map((k, i) => (
              <div key={i} className={`kilit-dot ${k.acildi ? 'acik' : i === aktifKilit ? 'aktif' : ''}`}>
                {k.acildi ? '🔓' : '🔒'}
              </div>
            ))}
          </div>

          <canvas
            ref={canvasRef}
            width={400}
            height={500}
            className="oyun5-canvas"
            onClick={handleTikla}
          />

          <button className="vazgec-btn" onClick={reset}>Vazgeç</button>
        </div>
      )}

      {phase === 'result' && result && (
        <div className="result-panel">
          <div className={`result-badge ${result.type}`}>{result.text}</div>
          <div className="kilit-ilerleme">
            {kilitler.map((k, i) => (
              <div key={i} className={`kilit-dot ${k.acildi ? 'acik' : ''}`}>
                {k.acildi ? '🔓' : '🔒'}
              </div>
            ))}
          </div>
          <button className="baslat-btn" onClick={reset}>Tekrar Oyna</button>
        </div>
      )}
    </div>
  )
}