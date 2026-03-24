import React, { useState, useEffect } from 'react'

const Kare = ({ number }) => {
  const [kareler, setKareler] = useState([])

  useEffect(() => {
    const yeniKareler = Array.from({ length: number }, () => ({
      acikMi: false,
      yildizMi: Math.random() > 0.5
    }))
    setKareler(yeniKareler)
  }, [number])

  const tiklamaIslemi = (index) => {
    setKareler(prev => prev.map((kare, i) =>
      i === index ? { ...kare, acikMi: !kare.acikMi } : kare
    ))
  }

  return (
    <div className="oyun-alani">
      {kareler.map((kare, index) => (
        <div
          key={index}
          onClick={() => tiklamaIslemi(index)}
          className={`kare ${kare.acikMi ? 'acik' : 'kapali'}`}
        >
          {kare.acikMi ? (kare.yildizMi ? '⭐' : 'Boş') : ''}
        </div>
      ))}
    </div>
  )
}

export default Kare