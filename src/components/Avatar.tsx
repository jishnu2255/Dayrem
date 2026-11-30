import { useState } from 'react';
import { getInitials } from '../utils/birthdayMath';

interface AvatarProps {
  name: string;
  photoUrl?: string;
  accentTone?: 'magenta' | 'cyan' | 'violet' | 'gold';
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'hero';
  highlightRing?: boolean;
  className?: string;
}

const TONE_GRADIENTS: Record<NonNullable<AvatarProps['accentTone']>, string> = {
  magenta: 'from-[#FFE4F2] via-[#FFF1F8] to-[#F3E8FF] text-[#B80061]',
  cyan: 'from-[#E0F9FE] via-[#F0FDFF] to-[#EDE9FE] text-[#007B94]',
  violet: 'from-[#EFE9FF] via-[#F7F4FF] to-[#FFE8F4] text-[#6D28D9]',
  gold: 'from-[#FEF3C7] via-[#FFFBEB] to-[#FCE7F3] text-[#B45309]',
};

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'w-9 h-9 text-xs rounded-full',
  md: 'w-11 h-11 text-sm rounded-full',
  lg: 'w-14 h-14 text-base rounded-2xl',
  xl: 'w-20 h-20 text-xl rounded-2xl',
  hero: 'w-full h-full text-4xl rounded-none',
};

export function Avatar({
  name,
  photoUrl,
  accentTone = 'magenta',
  size = 'md',
  highlightRing = false,
  className = '',
}: AvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(photoUrl && !imgFailed);
  const initials = getInitials(name);

  return (
    <div
      className={`relative overflow-hidden shrink-0 select-none flex items-center justify-center font-display font-semibold bg-gradient-to-br ${
        TONE_GRADIENTS[accentTone]
      } ${SIZE_CLASSES[size]} ${
        highlightRing ? 'ring-2 ring-[#E6007A] ring-offset-2 ring-offset-white' : ''
      } ${className}`}
    >
      {showImage ? (
        <img
          src={photoUrl}
          alt={name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span aria-hidden="true" className="tracking-tight">
          {initials}
        </span>
      )}
    </div>
  );
}
