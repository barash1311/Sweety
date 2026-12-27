const VARIANT_CLASSES = {
  primary:
    'bg-teal-700 text-white hover:bg-teal-800 border border-transparent disabled:bg-teal-700/50',
  secondary:
    'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200 disabled:text-slate-400',
  danger:
    'bg-red-700 text-white hover:bg-red-800 border border-transparent disabled:bg-red-700/50',
  ghost:
    'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent',
};

const SIZE_CLASSES = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2 text-sm',
  lg: 'px-5 py-2.5 text-base',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  className = '',
  disabled = false,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:cursor-not-allowed ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary} ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
