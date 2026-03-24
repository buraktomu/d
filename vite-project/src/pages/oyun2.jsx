import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import './oyun2.css'

const ZORLUK = {
  kolay: { label: '🟢 Kolay', carpan: 1.5, aciklama: 'Rastgele AI' },
  orta: { label: '🟡 Orta', carpan: 2, aciklama: 'Akıllı AI' },
  zor: { label: '🔴 Zor', carpan: 3, aciklama: 'Mükemmel AI' },
}

const BET_MIKTARLARI = [10, 25, 50, 100]

function minimax(squares, isMaximizing) {
  const winner = calculateWinner(squares)
  if (winner === 'X') return -10
  if (winner === 'O') return 10
  if (squares.every(s => s)) return 0

  if (isMaximizing) {
    let best = -Infinity
    squares.forEach((s, i) => {
      if (!s) {
        squares[i] = 'O'
        best = Math.max(best, minimax(squares, false))
        squares[i] = null
      }
    })
    return best
  } else {
    let best = Infinity
    squares.forEach((s, i) => {
      if (!s) {
        squares[i] = 'X'
        best = Math.min(best, minimax(squares, true))
        squares[i] = null
      }
    })
    return best
  }
}

function getAIMove(squares, zorluk) {
  const empty = squares.map((s, i) => s ? null : i).filter(i => i !== null)
  if (zorluk === 'kolay') {
    return empty[Math.floor(Math.random() * empty.length)]
  }
  if (zorluk === 'orta') {
    if (Math.random() < 0.4) return empty[Math.floor(Math.random() * empty.length)]
  }
  // Zor ve orta (%60) → minimax
  let bestScore = -Infinity
  let bestMove = empty[0]
  empty.forEach(i => {
    squares[i] = 'O'
    const score = minimax(squares, false)
    squares[i] = null
    if (score > bestScore) { bestScore = score; bestMove = i }
  })
  return bestMove
}

function calculateWinner(squares) {
  const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]
  for (const [a,b,c] of lines) {
    if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c])
      return squares[a]
  }
  return null
}

function getWinningLine(squares) {
  const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]
  for (const line of lines) {
    const [a,b,c] = line
    if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c])
      return line
  }
  return []
}

export default function Oyun2() {
  const { userData, bakiyeGuncelle } = useAuth()
  const [squares, setSquares] = useState(Array(9).fill(null))
  const [xIsNext, setXIsNext] = useState(true)
  const [zorluk, setZorluk] = useState('orta')
  const [bet, setBet] = useState(10)
  const [phase, setPhase] = useState('setup') // setup | playing | result
  const [result, setResult] = useState(null)
  const [thinking, setThinking] = useState(false)

  const winner = calculateWinner(squares)
  const winLine = getWinningLine(squares)
  const isDraw = !winner && squares.every(s => s)

  const startGame = () => {
    if (!userData || userData.bakiye < bet) return
    setSquares(Array(9).fill(null))
    setXIsNext(true)
    setPhase('playing')
    setResult(null)
  }

  const handleClick = async (i) => {
    if (!xIsNext || squares[i] || winner || isDraw || thinking) return
    const next = squares.slice()
    next[i] = 'X'
    setSquares(next)

    const w = calculateWinner(next)
    const d = next.every(s => s)

    if (w || d) {
      endGame(w, next)
      return
    }

    setXIsNext(false)
    setThinking(true)

    setTimeout(() => {
      const aiMove = getAIMove(next.slice(), zorluk)
      const afterAI = next.slice()
      afterAI[aiMove] = 'O'
      setSquares(afterAI)
      setThinking(false)
      setXIsNext(true)

      const aiWinner = calculateWinner(afterAI)
      const aiDraw = afterAI.every(s => s)
      if (aiWinner || aiDraw) endGame(aiWinner, afterAI)
    }, 500)
  }

  const endGame = async (w, finalSquares) => {
    setPhase('result')
    let msg, yeniBakiye

    if (w === 'X') {
      const kazanc = Math.floor(bet * ZORLUK[zorluk].carpan)
      yeniBakiye = userData.bakiye - bet + kazanc
      msg = { type: 'win', text: `🎉 Kazandın! +${kazanc - bet} ₺`, delta: `+${kazanc - bet}` }
    } else if (w === 'O') {
      yeniBakiye = userData.bakiye - bet
      msg = { type: 'lose', text: `😞 Kaybettin! -${bet} ₺`, delta: `-${bet}` }
    } else {
      yeniBakiye = userData.bakiye
      msg = { type: 'draw', text: `🤝 Berabere! Bahis iade edildi.`, delta: '0' }
    }

    await bakiyeGuncelle(yeniBakiye)
    setResult(msg)
  }

  const reset = () => {
    setPhase('setup')
    setSquares(Array(9).fill(null))
    setResult(null)
    setXIsNext(true)
  }

  return (
    <div className="oyun2-wrapper">
      <h1 className="oyun2-title">✕ ○ XOX</h1>

      {phase === 'setup' && (
        <div className="setup-panel">
          <div className="bakiye-info">
            💰 Bakiye: <span>{userData?.bakiye || 0} ₺</span>
          </div>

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

          <div className="kazanc-preview">
            Kazanırsan: <span>+{Math.floor(bet * ZORLUK[zorluk].carpan) - bet} ₺</span>
          </div>

          <button
            className="baslat-btn"
            onClick={startGame}
            disabled={!userData || userData.bakiye < bet}
          >
            Oyunu Başlat 🎮
          </button>
        </div>
      )}

      {phase === 'playing' && (
        <div className="playing-panel">
          <div className="game-status">
            {thinking ? (
              <span className="thinking">🤖 AI düşünüyor...</span>
            ) : winner ? (
              <span className={winner === 'X' ? 'win-text' : 'lose-text'}>
                {winner === 'X' ? '🎉 Kazandın!' : '😞 AI Kazandı!'}
              </span>
            ) : isDraw ? (
              <span className="draw-text">🤝 Berabere!</span>
            ) : (
              <span>{xIsNext ? '👤 Senin sıran' : '🤖 AI oynuyor'}</span>
            )}
          </div>

          <div className="board">
            {squares.map((sq, i) => (
              <div
                key={i}
                className={`cell ${sq ? 'filled' : ''} ${sq === 'X' ? 'x-cell' : sq === 'O' ? 'o-cell' : ''} ${winLine.includes(i) ? 'win-cell' : ''}`}
                onClick={() => handleClick(i)}
              >
                {sq}
              </div>
            ))}
          </div>

          <div className="game-info-bar">
            <span>Bahis: {bet} ₺</span>
            <span>{ZORLUK[zorluk].label}</span>
            <span>Kazanç: +{Math.floor(bet * ZORLUK[zorluk].carpan) - bet} ₺</span>
          </div>

          <button className="vazgec-btn" onClick={reset}>Vazgeç</button>
        </div>
      )}

      {phase === 'result' && result && (
        <div className="result-panel">
          <div className={`result-badge ${result.type}`}>
            {result.text}
          </div>
          <div className="board result-board">
            {squares.map((sq, i) => (
              <div
                key={i}
                className={`cell filled ${sq === 'X' ? 'x-cell' : sq === 'O' ? 'o-cell' : ''} ${winLine.includes(i) ? 'win-cell' : ''}`}
              >
                {sq}
              </div>
            ))}
          </div>
          <div className="result-actions">
            <button className="baslat-btn" onClick={reset}>Tekrar Oyna</button>
          </div>
        </div>
      )}
    </div>
  )
}