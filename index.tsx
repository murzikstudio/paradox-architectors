import React, { type ButtonHTMLAttributes, type ReactNode } from 'react'
import clsx from 'clsx'

// ================================================================
// Button
// ================================================================
type Variant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'glow'
type Size    = 'sm' | 'md' | 'lg'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?:    Size
  loading?: boolean
  icon?:    ReactNode
}

const variantClasses: Record<Variant, string> = {
  primary:   'bg-paradox-primary text-white hover:bg-violet-500 border border-paradox-primary/50',
  secondary: 'bg-paradox-card text-gray-200 hover:bg-paradox-border border border-paradox-border',
  danger:    'bg-paradox-danger/20 text-paradox-danger hover:bg-paradox-danger/30 border border-paradox-danger/50',
  ghost:     'bg-transparent text-gray-400 hover:text-white hover:bg-white/5',
  glow:      'bg-paradox-primary text-white border border-paradox-accent/50 shadow-lg shadow-paradox-primary/40 hover:shadow-paradox-accent/50',
}

const sizeClasses: Record<Size, string> = {
  sm:  'px-3 py-1.5 text-sm rounded-lg',
  md:  'px-5 py-2.5 text-sm rounded-xl',
  lg:  'px-7 py-3.5 text-base rounded-xl',
}

export function Button({
  variant = 'primary',
  size    = 'md',
  loading = false,
  icon,
  children,
  className,
  disabled,
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={clsx(
        'font-game font-semibold transition-all duration-200 flex items-center gap-2 justify-center',
        'disabled:opacity-50 disabled:cursor-not-allowed select-none',
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
    >
      {loading
        ? <span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
        : icon}
      {children}
    </button>
  )
}

// ================================================================
// Card
// ================================================================
interface CardProps {
  children:  ReactNode
  className?: string
  glow?:     boolean
  onClick?:  () => void
}

export function Card({ children, className, glow, onClick }: CardProps) {
  return (
    <div
      onClick={onClick}
      className={clsx(
        'bg-paradox-card border border-paradox-border rounded-2xl',
        glow && 'shadow-lg shadow-paradox-primary/10 animate-pulse-glow',
        onClick && 'cursor-pointer hover:border-paradox-primary/50 transition-colors',
        className,
      )}
    >
      {children}
    </div>
  )
}

// ================================================================
// Modal
// ================================================================
interface ModalProps {
  open:     boolean
  onClose?: () => void
  title?:   string
  children: ReactNode
}

export function Modal({ open, onClose, title, children }: ModalProps) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative bg-paradox-card border border-paradox-border rounded-2xl p-6 w-full max-w-md animate-slide-up shadow-2xl">
        {title && (
          <h2 className="text-xl font-game font-bold text-white mb-4">{title}</h2>
        )}
        {onClose && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors text-xl"
          >✕</button>
        )}
        {children}
      </div>
    </div>
  )
}

// ================================================================
// Loading Spinner
// ================================================================
export function LoadingSpinner({ size = 'md', label }: { size?: 'sm' | 'md' | 'lg'; label?: string }) {
  const sz = { sm: 'w-5 h-5', md: 'w-8 h-8', lg: 'w-12 h-12' }[size]
  return (
    <div className="flex flex-col items-center gap-3">
      <div className={clsx(sz, 'border-2 border-paradox-border border-t-paradox-primary rounded-full animate-spin')} />
      {label && <p className="text-gray-400 text-sm font-game">{label}</p>}
    </div>
  )
}

// ================================================================
// Badge
// ================================================================
type BadgeVariant = 'common' | 'rare' | 'epic' | 'legendary' | 'default'

const badgeVariants: Record<BadgeVariant, string> = {
  common:    'bg-gray-700 text-gray-300',
  rare:      'bg-blue-900/60 text-blue-300 border border-blue-600/50',
  epic:      'bg-purple-900/60 text-purple-300 border border-purple-600/50',
  legendary: 'bg-yellow-900/60 text-yellow-300 border border-yellow-600/50',
  default:   'bg-paradox-border text-gray-300',
}

export function Badge({ label, variant = 'default' }: { label: string; variant?: BadgeVariant }) {
  return (
    <span className={clsx('text-xs font-game font-semibold px-2 py-0.5 rounded-full', badgeVariants[variant])}>
      {label}
    </span>
  )
}

// ================================================================
// Progress Bar
// ================================================================
export function ProgressBar({
  value, max, colorClass = 'bg-paradox-primary', label,
}: {
  value: number; max: number; colorClass?: string; label?: string
}) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100))
  return (
    <div className="w-full">
      {label && (
        <div className="flex justify-between text-xs text-gray-400 mb-1 font-game">
          <span>{label}</span>
          <span>{value}/{max}</span>
        </div>
      )}
      <div className="w-full h-2 bg-paradox-border rounded-full overflow-hidden">
        <div
          className={clsx('h-full rounded-full transition-all duration-500', colorClass)}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
