import { forwardRef, useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react';
import { X, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import clsx from 'clsx';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading, disabled, children, ...props }, ref) => (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={clsx(
        'inline-flex items-center justify-center gap-2 font-medium rounded-xl transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none active:scale-[0.97]',
        variant === 'primary' && 'bg-gradient-to-r from-primary-600 via-primary-500 to-violet-500 text-white shadow-lg shadow-primary-500/30 hover:shadow-xl hover:shadow-primary-500/40 hover:-translate-y-0.5 hover:brightness-110',
        variant === 'secondary' && 'bg-white/60 backdrop-blur-md border border-white/60 text-gray-700 shadow-sm hover:bg-white/85 hover:shadow-md hover:-translate-y-0.5',
        variant === 'outline' && 'border border-primary-200/70 bg-white/40 backdrop-blur-md text-primary-700 hover:bg-primary-50/70 hover:border-primary-300 hover:-translate-y-0.5 hover:shadow-md hover:shadow-primary-500/10',
        variant === 'ghost' && 'text-gray-600 hover:bg-white/70 hover:text-gray-900 hover:backdrop-blur-md',
        size === 'sm' && 'px-3 py-1.5 text-xs',
        size === 'md' && 'px-4 py-2.5 text-sm',
        size === 'lg' && 'px-6 py-3 text-base',
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  )
);

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, icon, ...props }, ref) => (
    <div className="space-y-1">
      {label && <label className="block text-sm font-medium text-gray-700">{label}</label>}
      <div className="relative group">
        {icon && <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 transition-colors duration-300 group-focus-within:text-primary-500">{icon}</div>}
        <input
          ref={ref}
          className={clsx(
            'w-full bg-white/50 backdrop-blur-md border border-white/60 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/25 focus:border-primary-400 focus:bg-white/75 focus:shadow-lg focus:shadow-primary-500/10 transition-all duration-300 placeholder:text-gray-400 py-3 shadow-sm',
            icon ? 'pl-10 pr-4' : 'px-4',
            error && 'border-red-300 focus:border-red-500 focus:ring-red-500/20',
            className
          )}
          {...props}
        />
      </div>
      {error && <p className="text-xs text-red-500 animate-fade-in">{error}</p>}
    </div>
  )
);

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  icon?: ReactNode;
  children: ReactNode;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, error, icon, children, ...props }, ref) => (
    <div className="space-y-1">
      {label && <label className="block text-sm font-medium text-gray-700">{label}</label>}
      <div className="relative group">
        {icon && <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 transition-colors duration-300 group-focus-within:text-primary-500">{icon}</div>}
        <select
          ref={ref}
          className={clsx(
            'w-full bg-white/50 backdrop-blur-md border border-white/60 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/25 focus:border-primary-400 focus:bg-white/75 focus:shadow-lg focus:shadow-primary-500/10 transition-all duration-300 py-3 shadow-sm appearance-none',
            icon ? 'pl-10 pr-4' : 'px-4',
            error && 'border-red-300 focus:border-red-500 focus:ring-red-500/20',
            className
          )}
          {...props}
        >
          {children}
        </select>
      </div>
      {error && <p className="text-xs text-red-500 animate-fade-in">{error}</p>}
    </div>
  )
);

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, ...props }, ref) => (
    <div className="space-y-1">
      {label && <label className="block text-sm font-medium text-gray-700">{label}</label>}
      <textarea
        ref={ref}
        className={clsx(
          'w-full bg-white/50 backdrop-blur-md border border-white/60 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/25 focus:border-primary-400 focus:bg-white/75 focus:shadow-lg focus:shadow-primary-500/10 transition-all duration-300 placeholder:text-gray-400 py-3 px-4 shadow-sm resize-none',
          error && 'border-red-300 focus:border-red-500 focus:ring-red-500/20',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-red-500 animate-fade-in">{error}</p>}
    </div>
  )
);

interface CardProps {
  className?: string;
  children: ReactNode;
  padding?: boolean;
  hover?: boolean;
}

export function Card({ className, children, padding = true, hover = false }: CardProps) {
  return (
    <div
      className={clsx(
        'glass rounded-2xl transition-all duration-300',
        hover && 'interactive-lift cursor-pointer',
        padding && 'p-6',
        className
      )}
    >
      {children}
    </div>
  );
}

interface BadgeProps {
  variant?: 'default' | 'success' | 'warning' | 'error';
  className?: string;
  children: ReactNode;
}

export function Badge({ variant = 'default', className, children }: BadgeProps) {
  return (
    <span className={clsx(
      'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium backdrop-blur-sm transition-colors duration-300',
      variant === 'default' && 'bg-gray-500/10 text-gray-700 ring-1 ring-gray-500/15',
      variant === 'success' && 'bg-emerald-500/10 text-emerald-700 ring-1 ring-emerald-500/20',
      variant === 'warning' && 'bg-amber-500/10 text-amber-700 ring-1 ring-amber-500/20',
      variant === 'error' && 'bg-red-500/10 text-red-700 ring-1 ring-red-500/20',
      className
    )}>
      {children}
    </span>
  );
}

interface AvatarProps {
  src?: string;
  alt?: string;
  initials?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function Avatar({ src, alt = '', initials, size = 'md', className }: AvatarProps) {
  const sizeClasses = { sm: 'w-8 h-8 text-xs', md: 'w-10 h-10 text-sm', lg: 'w-12 h-12 text-base' };
  if (src) {
    return <img src={src} alt={alt} className={clsx('rounded-full object-cover ring-2 ring-white/70 shadow-md shadow-primary-500/15 transition-transform duration-300 hover:scale-105', sizeClasses[size], className)} />;
  }
  return (
    <div className={clsx('rounded-full bg-gradient-to-br from-primary-500 to-violet-500 text-white flex items-center justify-center font-semibold ring-2 ring-white/70 shadow-md shadow-primary-500/25 transition-transform duration-300 hover:scale-105', sizeClasses[size], className)}>
      {initials || '?'}
    </div>
  );
}

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

export function Modal({ open, onClose, title, children }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-gray-900/30 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div className="relative glass-strong rounded-2xl w-full max-w-lg mx-4 p-6 animate-scale-in">
        {title && (
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
            <button onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-white/70 transition-all duration-200 hover:rotate-90"><X className="w-5 h-5" /></button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-2">
      <button onClick={() => onPageChange(page - 1)} disabled={page <= 1} className="p-2 rounded-lg text-gray-500 bg-white/50 backdrop-blur-md border border-white/60 hover:text-primary-600 hover:bg-white/80 hover:-translate-y-0.5 shadow-sm transition-all duration-300 disabled:opacity-30 disabled:pointer-events-none">
        <ChevronLeft className="w-4 h-4" />
      </button>
      {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
        <button key={p} onClick={() => onPageChange(p)} className={clsx('w-8 h-8 rounded-lg text-sm font-medium transition-all duration-300', p === page ? 'bg-gradient-to-r from-primary-600 to-violet-500 text-white shadow-lg shadow-primary-500/30 scale-105' : 'text-gray-600 bg-white/50 backdrop-blur-md border border-white/60 hover:bg-white/80 hover:-translate-y-0.5 shadow-sm')}>
          {p}
        </button>
      ))}
      <button onClick={() => onPageChange(page + 1)} disabled={page >= totalPages} className="p-2 rounded-lg text-gray-500 bg-white/50 backdrop-blur-md border border-white/60 hover:text-primary-600 hover:bg-white/80 hover:-translate-y-0.5 shadow-sm transition-all duration-300 disabled:opacity-30 disabled:pointer-events-none">
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}

export function LoadingSpinner({ className }: { className?: string }) {
  return <Loader2 className={clsx('w-6 h-6 animate-spin text-primary-600', className)} />;
}

interface StarRatingProps {
  rating: number;
  max?: number;
  size?: 'sm' | 'md' | 'lg';
  interactive?: boolean;
  onChange?: (rating: number) => void;
}

const starSizes = { sm: 'w-3.5 h-3.5', md: 'w-5 h-5', lg: 'w-7 h-7' };

export function StarRating({ rating, max = 5, size = 'sm', interactive, onChange }: StarRatingProps) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: max }, (_, i) => {
        const filled = i < rating;
        return (
          <button
            key={i}
            type="button"
            disabled={!interactive}
            onClick={() => interactive && onChange?.(i + 1)}
            className={`${interactive ? 'cursor-pointer hover:scale-110' : 'cursor-default'} transition-transform ${starSizes[size]} ${filled ? 'text-amber-400' : 'text-gray-200'}`}
          >
            <svg viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.5" className="w-full h-full">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
          </button>
        );
      })}
    </div>
  );
}
