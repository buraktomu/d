import { useState, useEffect } from 'react'
import { db } from '../firebase'
import {
  collection, getDocs, doc, updateDoc, deleteDoc,
  setDoc, query, orderBy
} from 'firebase/firestore'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import './Admin.css'

export default function Admin() {
  const { user, userData } = useAuth()
  const navigate = useNavigate()
  const [aktifTab, setAktifTab] = useState('kullanicilar')
  const [kullanicilar, setKullanicilar] = useState([])
  const [yukleniyor, setYukleniyor] = useState(true)
  const [duzenlenen, setDuzenlenen] = useState(null)
  const [yeniBakiye, setYeniBakiye] = useState('')
  const [yeniKod, setYeniKod] = useState('')
  const [yeniKodMiktar, setYeniKodMiktar] = useState('')
  const [kodlar, setKodlar] = useState([])
  const [mesaj, setMesaj] = useState('')
  const [istatistikler, setIstatistikler] = useState({})

  // Admin kontrolü
  useEffect(() => {
    const adminKontrol = async () => {
      if (!user) { navigate('/'); return }
      const adminDoc = await getDocs(collection(db, 'admins'))
      const isAdmin = adminDoc.docs.some(d => d.id === user.uid)
      if (!isAdmin) { navigate('/'); return }
      veriYukle()
    }
    adminKontrol()
  }, [user])

  const veriYukle = async () => {
    setYukleniyor(true)
    try {
      // Kullanıcılar
      const kulSnap = await getDocs(collection(db, 'users'))
      const kulList = kulSnap.docs.map(d => ({ id: d.id, ...d.data() }))
      setKullanicilar(kulList)

      // İstatistikler
      const toplamBakiye = kulList.reduce((acc, k) => acc + (k.bakiye || 0), 0)
      const ortBakiye = kulList.length ? Math.round(toplamBakiye / kulList.length) : 0
      setIstatistikler({
        toplamKullanici: kulList.length,
        toplamBakiye,
        ortBakiye,
        aktifKullanici: kulList.filter(k => k.bakiye > 0).length,
        
      })
      const veriYukle = async () => {
  setYukleniyor(true)
  try {
    const kulSnap = await getDocs(collection(db, 'users'))
    console.log('Kullanıcılar:', kulSnap.docs.length)
    // ...
  } catch (e) {
    console.error('Hata:', e)
  }
  setYukleniyor(false)
}

      // Kodlar
      const kodSnap = await getDocs(collection(db, 'kodlar'))
      setKodlar(kodSnap.docs.map(d => ({ id: d.id, ...d.data() })))
    } catch (e) {
      console.error(e)
    }
    setYukleniyor(false)
  }

  const bakiyeGuncelle = async (uid, bakiye) => {
    await updateDoc(doc(db, 'users', uid), { bakiye: Number(bakiye) })
    setKullanicilar(prev => prev.map(k => k.id === uid ? { ...k, bakiye: Number(bakiye) } : k))
    setDuzenlenen(null)
    gosterMesaj('✅ Bakiye güncellendi!')
  }

  const kullaniciyiSifirla = async (uid) => {
    if (!window.confirm('Bakiyeyi sıfırlamak istediğine emin misin?')) return
    await updateDoc(doc(db, 'users', uid), { bakiye: 0 })
    setKullanicilar(prev => prev.map(k => k.id === uid ? { ...k, bakiye: 0 } : k))
    gosterMesaj('✅ Bakiye sıfırlandı!')
  }

  const kodEkle = async () => {
    if (!yeniKod || !yeniKodMiktar) return
    const temizKod = yeniKod.trim().toUpperCase()
    await setDoc(doc(db, 'kodlar', temizKod), {
      miktar: Number(yeniKodMiktar),
      aktif: true,
      olusturulma: new Date()
    })
    setKodlar(prev => [...prev, { id: temizKod, miktar: Number(yeniKodMiktar), aktif: true }])
    setYeniKod('')
    setYeniKodMiktar('')
    gosterMesaj('✅ Kod eklendi!')
  }

  const kodSil = async (kodId) => {
    await deleteDoc(doc(db, 'kodlar', kodId))
    setKodlar(prev => prev.filter(k => k.id !== kodId))
    gosterMesaj('🗑️ Kod silindi!')
  }

  const gosterMesaj = (txt) => {
    setMesaj(txt)
    setTimeout(() => setMesaj(''), 3000)
  }

  if (yukleniyor) return <div className="admin-yukleniyor">⚙️ Yükleniyor...</div>

  return (
    <div className="admin-wrapper">
      <div className="admin-header">
        <h1>⚙️ Admin Paneli</h1>
        {mesaj && <div className="admin-mesaj">{mesaj}</div>}
      </div>

      {/* İstatistik Kartları */}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon">👥</div>
          <div className="stat-val">{istatistikler.toplamKullanici}</div>
          <div className="stat-lbl">Toplam Kullanıcı</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">💰</div>
          <div className="stat-val">{istatistikler.toplamBakiye} ₺</div>
          <div className="stat-lbl">Toplam Bakiye</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">📊</div>
          <div className="stat-val">{istatistikler.ortBakiye} ₺</div>
          <div className="stat-lbl">Ortalama Bakiye</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">🎮</div>
          <div className="stat-val">{istatistikler.aktifKullanici}</div>
          <div className="stat-lbl">Aktif Kullanıcı</div>
        </div>
      </div>

      {/* Tab Menü */}
      <div className="admin-tabs">
        <button className={aktifTab === 'kullanicilar' ? 'active' : ''} onClick={() => setAktifTab('kullanicilar')}>👥 Kullanıcılar</button>
        <button className={aktifTab === 'kodlar' ? 'active' : ''} onClick={() => setAktifTab('kodlar')}>🎟️ Kodlar</button>
      </div>

      {/* Kullanıcılar Tab */}
      {aktifTab === 'kullanicilar' && (
        <div className="admin-tablo-wrapper">
          <table className="admin-tablo">
            <thead>
              <tr>
                <th>Kullanıcı</th>
                <th>Email</th>
                <th>Bakiye</th>
                <th>İşlem</th>
              </tr>
            </thead>
            <tbody>
              {kullanicilar.map(k => (
                <tr key={k.id}>
                  <td><span className="kullanici-adi">{k.username || 'İsimsiz'}</span></td>
                  <td><span className="email">{k.email}</span></td>
                  <td>
                    {duzenlenen === k.id ? (
                      <div className="bakiye-edit">
                        <input
                          type="number"
                          value={yeniBakiye}
                          onChange={e => setYeniBakiye(e.target.value)}
                          className="bakiye-input"
                          autoFocus
                        />
                        <button className="kaydet-btn" onClick={() => bakiyeGuncelle(k.id, yeniBakiye)}>✓</button>
                        <button className="iptal-btn" onClick={() => setDuzenlenen(null)}>✕</button>
                      </div>
                    ) : (
                      <span className="bakiye-goster">{k.bakiye || 0} ₺</span>
                    )}
                  </td>
                  <td>
                    <div className="islem-btns">
                      <button className="duzenle-btn" onClick={() => { setDuzenlenen(k.id); setYeniBakiye(k.bakiye || 0) }}>✏️</button>
                      <button className="sifirla-btn" onClick={() => kullaniciyiSifirla(k.id)}>🔄</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Kodlar Tab */}
      {aktifTab === 'kodlar' && (
        <div className="kodlar-panel">
          <div className="yeni-kod-form">
            <h3>➕ Yeni Kod Ekle</h3>
            <div className="kod-form-row">
              <input
                type="text"
                placeholder="KOD (örn: YILBASI)"
                value={yeniKod}
                onChange={e => setYeniKod(e.target.value.toUpperCase())}
                className="admin-input"
              />
              <input
                type="number"
                placeholder="Miktar (₺)"
                value={yeniKodMiktar}
                onChange={e => setYeniKodMiktar(e.target.value)}
                className="admin-input miktar-input"
              />
              <button className="ekle-btn" onClick={kodEkle}>Ekle</button>
            </div>
          </div>

          <div className="kod-listesi">
            <h3>📋 Mevcut Kodlar</h3>
            {kodlar.length === 0 ? (
              <p className="bos-mesaj">Henüz kod yok.</p>
            ) : (
              kodlar.map(k => (
                <div key={k.id} className="kod-satir">
                  <span className="kod-adi">{k.id}</span>
                  <span className="kod-miktar">+{k.miktar} ₺</span>
                  <button className="sil-btn" onClick={() => kodSil(k.id)}>🗑️</button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}