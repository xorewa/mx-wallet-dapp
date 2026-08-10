interface CanopyBadgeProps {
  children: string;
  variant?: 'forest' | 'gold';
}

export const CanopyBadge = ({
  children,
  variant = 'forest'
}: CanopyBadgeProps) => {
  const variantClasses =
    variant === 'gold'
      ? 'border-canopy-gold text-canopy-gold bg-canopy-gold/10'
      : 'border-canopy-forest text-canopy-forest bg-canopy-forest/10';

  return (
    <span
      className={`whitespace-nowrap rounded-full border px-2 py-[3px] font-canopyMono text-[10px] tracking-[0.03em] ${variantClasses}`}
    >
      {children}
    </span>
  );
};
