import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { db } from '../firebase'
import { doc, getDoc, updateDoc, collection, getDocs } from 'firebase/firestore'
import './Bakiye.css'

export default function Bakiye() {
  const { userData, bakiyeGuncelle, user } = useAuth()
  const [kod, setKod] = useState('')
  const [mesaj, setMesaj] = useState('')
  const [mesajTip, setMesajTip] = useState('')

  const kodGir = async () => {
    const temizKod = kod.trim().toUpperCase()

    if (!temizKod) {
      setMesajTip('hata')
      setMesaj('⚠️ Kod gir!')
      setTimeout(() => setMesaj(''), 2000)
      return
    }

    try {
      // Firestore'dan kodu kontrol et
      const kodDoc = await getDoc(doc(db, 'kodlar', temizKod))

      if (!kodDoc.exists()) {
        setMesajTip('hata')
        setMesaj('❌ Geçersiz kod!')
        setTimeout(() => setMesaj(''), 2000)
        return
      }

      // Kullanıcının daha önce bu kodu kullanıp kullanmadığını kontrol et
      const kullanilanlar = userData?.kullanilmisKodlar || []
      if (kullanilanlar.includes(temizKod)) {
        setMesajTip('hata')
        setMesaj('⚠️ Bu kodu zaten kullandın!')
        setTimeout(() => setMesaj(''), 2000)
        return
      }

      const miktar = kodDoc.data().miktar
      const yeni = Math.min(10000, (userData?.bakiye || 0) + miktar)

      // Bakiye ve kullanılan kodları güncelle
      await updateDoc(doc(db, 'users', user.uid), {
        bakiye: yeni,
        kullanilmisKodlar: [...kullanilanlar, temizKod]
      })

      await bakiyeGuncelle(yeni)
      setKod('')
      setMesajTip('basari')
      setMesaj(`🎉 +${miktar} ₺ yüklendi!`)
      setTimeout(() => setMesaj(''), 3000)

    } catch (e) {
      console.error(e)
      setMesajTip('hata')
      setMesaj('❌ Bir hata oluştu!')
      setTimeout(() => setMesaj(''), 2000)
    }
  }

  return (
    <div className="bakiye-container">
      <h2>💰 Bakiye Yükle</h2>

      <div className="mevcut-bakiye">
        Mevcut Bakiye: <span>{userData?.bakiye || 0} ₺</span>
      </div>

      <div className="kod-card">
        <h3>🎟️ Kupon Kodu Gir</h3>
        <p className="kod-aciklama">Sana özel kodu girerek bakiye yükleyebilirsin.</p>

        <div className="kod-input-row">
          <input
            type="text"
            placeholder="Kodu buraya gir..."
            value={kod}
            onChange={e => setKod(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && kodGir()}
            className="kod-input"
            maxLength={20}
          />
          <button className="kod-btn" onClick={kodGir}>
            Uygula
          </button>
        </div>

        {mesaj && (
          <div className={`kod-mesaj ${mesajTip}`}>
            {mesaj}
          </div>
        )}
      </div>

      <div className="ipucu-box">
        <p>💡 Kodları sosyal medyadan veya etkinliklerden kazanabilirsin!</p>
      </div>
    </div>
  )
}