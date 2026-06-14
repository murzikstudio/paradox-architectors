import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth }  from '../contexts/AuthContext'
import { Card, Button, Badge, Modal, LoadingSpinner } from '../components/ui'
import type { Cosmetic } from '../types'
import clsx from 'clsx'

type FilterType = 'all' | Cosmetic['type']

const typeLabels: Record<string, string> = {
  all:     'Все',
  skin:    'Скины',
  effect:  'Эффекты',
  emotion: 'Эмоции',
  title:   'Титулы',
  frame:   'Рамки',
}

const rarityLabel: Record<Cosmetic['rarity'], string> = {
  common:    'Обычный',
  rare:      'Редкий',
  epic:      'Эпический',
  legendary: 'Легендарный',
}

export function ShopPage() {
  const { user, profile } = useAuth()
  const [items,    setItems]    = useState<Cosmetic[]>([])
  const [owned,    setOwned]    = useState<Set<string>>(new Set())
  const [filter,   setFilter]   = useState<FilterType>('all')
  const [loading,  setLoading]  = useState(true)
  const [selected, setSelected] = useState<Cosmetic | null>(null)
  const [buying,   setBuying]   = useState(false)
  const [message,  setMessage]  = useState('')

  useEffect(() => { loadItems() }, [user]) // eslint-disable-line

  const loadItems = async () => {
    setLoading(true)
    const { data: cosmetics } = await supabase.from('cosmetics').select('*').order('rarity')
    if (cosmetics) setItems(cosmetics as Cosmetic[])

    if (user) {
      const { data: playerCosmetics } = await supabase
        .from('player_cosmetics')
        .select('cosmetic_id')
        .eq('player_id', user.id)
      if (playerCosmetics) {
        setOwned(new Set(playerCosmetics.map(pc => pc.cosmetic_id)))
      }
    }
    setLoading(false)
  }

  const handleBuy = async () => {
    if (!selected || !user) return
    setBuying(true)
    setMessage('')

    // MVP: cosmetics are free/demo — just grant them
    const { error } = await supabase.from('player_cosmetics').insert({
      player_id:  user.id,
      cosmetic_id: selected.id,
    })

    if (error) {
      setMessage('Ошибка: ' + error.message)
    } else {
      setOwned(prev => new Set([...prev, selected.id]))
      setMessage('✅ Получено!')
      setTimeout(() => { setSelected(null); setMessage('') }, 1500)
    }
    setBuying(false)
  }

  const filtered = filter === 'all' ? items : items.filter(i => i.type === filter)

  return (
    <div className="min-h-screen bg-paradox-bg bg-grid-pattern bg-grid-sm p-4">
      <div className="max-w-3xl mx-auto flex flex-col gap-4 animate-fade-in">

        {/* Header */}
        <div className="text-center py-4">
          <h1 className="text-2xl font-game font-bold text-white">🛒 Магазин</h1>
          <p className="text-gray-400 text-sm font-game mt-1">
            Только косметика · Никаких преимуществ в игре
          </p>
        </div>

        {/* Battle Pass placeholder */}
        <Card className="p-5 border-paradox-gold/40 bg-gradient-to-r from-paradox-card to-paradox-primary/10 overflow-hidden relative">
          <div className="absolute top-0 right-0 w-32 h-32 bg-paradox-gold/5 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-2xl">⚡</span>
                <span className="font-game font-bold text-white text-lg">Battle Pass</span>
                <Badge label="Сезон 1" variant="epic" />
              </div>
              <p className="text-gray-400 text-xs font-game max-w-xs">
                Эксклюзивные скины, эффекты и титулы. 50 уровней наград.
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-paradox-gold font-mono font-bold text-xl">490₽</p>
              <Button variant="glow" size="sm" className="mt-1" disabled>
                Скоро
              </Button>
            </div>
          </div>
          {/* Progress bar placeholder */}
          <div className="mt-4">
            <div className="flex justify-between text-xs text-gray-500 font-game mb-1">
              <span>Уровень 0 / 50</span>
              <span>0%</span>
            </div>
            <div className="h-2 bg-paradox-border rounded-full overflow-hidden">
              <div className="h-full bg-paradox-gold/50 rounded-full w-0" />
            </div>
          </div>
        </Card>

        {/* Type filter tabs */}
        <div className="flex gap-1 flex-wrap">
          {Object.entries(typeLabels).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setFilter(k as FilterType)}
              className={clsx(
                'px-3 py-1.5 rounded-lg text-xs font-game font-semibold transition-all',
                filter === k
                  ? 'bg-paradox-primary text-white'
                  : 'bg-paradox-card text-gray-400 hover:text-white border border-paradox-border',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Items grid */}
        {loading ? (
          <div className="flex justify-center py-12">
            <LoadingSpinner label="Загрузка..." />
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {filtered.map(item => {
              const isOwned = owned.has(item.id)
              return (
                <Card
                  key={item.id}
                  className={clsx(
                    'p-4 flex flex-col items-center text-center gap-2 cursor-pointer transition-all',
                    item.rarity === 'legendary' && 'border-yellow-600/50',
                    item.rarity === 'epic'      && 'border-purple-600/50',
                    item.rarity === 'rare'      && 'border-blue-600/50',
                    isOwned && 'opacity-60',
                  )}
                  onClick={() => !isOwned && setSelected(item)}
                >
                  <span className="text-4xl">{item.preview}</span>
                  <div className="flex flex-col gap-1 w-full">
                    <p className="font-game font-semibold text-white text-sm leading-tight">{item.name_ru}</p>
                    <Badge
                      label={rarityLabel[item.rarity]}
                      variant={item.rarity}
                    />
                  </div>
                  {isOwned ? (
                    <span className="text-xs text-paradox-success font-game">✓ Получено</span>
                  ) : (
                    <span className={clsx(
                      'text-xs font-mono font-bold',
                      item.is_free ? 'text-paradox-success' : 'text-paradox-gold',
                    )}>
                      {item.is_free ? '🎁 Бесплатно' : `💰 ${item.price}`}
                    </span>
                  )}
                </Card>
              )
            })}

            {filtered.length === 0 && (
              <p className="col-span-full text-center text-gray-500 font-game py-8">Нет предметов</p>
            )}
          </div>
        )}

        <p className="text-xs text-gray-600 text-center font-game">
          MVP: все предметы бесплатны для демонстрации. В релизе будет валютная система.
        </p>
      </div>

      {/* Purchase modal */}
      <Modal
        open={!!selected}
        onClose={() => { setSelected(null); setMessage('') }}
        title="Получить предмет"
      >
        {selected && (
          <div className="flex flex-col items-center gap-4 text-center">
            <span className="text-6xl">{selected.preview}</span>
            <div>
              <p className="font-game font-bold text-white text-lg">{selected.name_ru}</p>
              <Badge label={rarityLabel[selected.rarity]} variant={selected.rarity} />
            </div>
            <p className="text-gray-400 text-sm font-game">
              Тип: {typeLabels[selected.type]}
            </p>

            {message && (
              <p className="text-paradox-success font-game font-semibold">{message}</p>
            )}

            {!message && (
              user ? (
                <Button
                  variant="glow"
                  size="lg"
                  className="w-full"
                  loading={buying}
                  onClick={handleBuy}
                  icon={selected.is_free ? '🎁' : '💰'}
                >
                  {selected.is_free ? 'Получить бесплатно' : `Купить за ${selected.price}`}
                </Button>
              ) : (
                <p className="text-yellow-400 font-game text-sm">Войдите, чтобы получить предмет</p>
              )
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
