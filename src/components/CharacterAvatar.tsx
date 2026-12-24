import React, { useId } from 'react';
import { CHARACTERS_BY_ID, CharacterId } from '../data/characters';

interface CharacterAvatarProps {
  characterId: CharacterId;
  size?: number;
  className?: string;
}

/**
 * 原創繪本風格 SVG 聖經人物徽章（100% 零暴力、溫馨高辨識度）
 */
export const CharacterAvatar: React.FC<CharacterAvatarProps> = ({
  characterId,
  size = 64,
  className = '',
}) => {
  const uid = useId();
  const clipId = `clip-${characterId}-${uid}`;
  const char = CHARACTERS_BY_ID[characterId] ?? CHARACTERS_BY_ID.moses;

  const renderPortrait = () => {
    switch (characterId) {
      case 'moses':
        return (
          <>
            {/* Parted Red Sea Waves backdrop */}
            <path d="M8 76 Q22 52 34 76 Z" fill="#38BDF8" opacity="0.55" />
            <path d="M92 76 Q78 52 66 76 Z" fill="#38BDF8" opacity="0.55" />
            {/* Robe */}
            <path d="M22 92 C24 68 76 68 78 92 Z" fill="#1D9BF0" stroke="#16324F" strokeWidth="3.5" />
            {/* Wooden Shepherd Staff */}
            <path d="M78 86 L78 28 Q78 18 70 18 Q64 18 64 25" stroke="#9A5B25" strokeWidth="4.5" strokeLinecap="round" fill="none" />
            {/* Headscarf & Face */}
            <circle cx="48" cy="46" r="20" fill="#F6D5B0" stroke="#16324F" strokeWidth="3.5" />
            <path d="M28 42 C28 24 68 24 68 42 C60 35 36 35 28 42 Z" fill="#1264A3" stroke="#16324F" strokeWidth="3" />
            {/* Warm Beard */}
            <path d="M31 51 C33 69 63 69 65 51 C57 57 39 57 31 51 Z" fill="#E8EEF5" stroke="#16324F" strokeWidth="3" />
            {/* Eyes & Smile */}
            <circle cx="41" cy="45" r="2.6" fill="#16324F" />
            <circle cx="55" cy="45" r="2.6" fill="#16324F" />
            <path d="M44 54 Q48 58 52 54" stroke="#16324F" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          </>
        );
      case 'noah':
        return (
          <>
            {/* Rainbow Arc */}
            <path d="M16 56 A34 34 0 0 1 84 56" stroke="#F5A623" strokeWidth="5" fill="none" strokeLinecap="round" />
            <path d="M22 56 A28 28 0 0 1 78 56" stroke="#1E9E6B" strokeWidth="4" fill="none" strokeLinecap="round" />
            {/* Robe */}
            <path d="M22 92 C25 69 75 69 78 92 Z" fill="#1E9E6B" stroke="#16324F" strokeWidth="3.5" />
            {/* Head */}
            <circle cx="50" cy="47" r="19" fill="#F4CFA6" stroke="#16324F" strokeWidth="3.5" />
            <path d="M32 41 C34 25 66 25 68 41 C60 36 40 36 32 41 Z" fill="#D5DEE8" stroke="#16324F" strokeWidth="3" />
            <path d="M33 52 C37 68 63 68 67 52 C59 57 41 57 33 52 Z" fill="#DCE5EE" stroke="#16324F" strokeWidth="3" />
            <circle cx="43" cy="46" r="2.5" fill="#16324F" />
            <circle cx="57" cy="46" r="2.5" fill="#16324F" />
            {/* Little Dove & Leaf */}
            <ellipse cx="78" cy="30" rx="8" ry="5.5" fill="#FFFFFF" stroke="#16324F" strokeWidth="2.5" />
            <path d="M70 30 L64 28" stroke="#1E9E6B" strokeWidth="3" strokeLinecap="round" />
          </>
        );
      case 'daniel':
        return (
          <>
            {/* Starry Vision Sparkles */}
            <path d="M20 22 L22 28 L28 30 L22 32 L20 38 L18 32 L12 30 L18 28 Z" fill="#F5A623" />
            <circle cx="80" cy="24" r="4" fill="#F5A623" />
            {/* Noble Robe */}
            <path d="M22 92 C24 68 76 68 78 92 Z" fill="#7C4DFF" stroke="#16324F" strokeWidth="3.5" />
            <path d="M40 72 L50 86 L60 72" stroke="#F5A623" strokeWidth="4" fill="none" strokeLinejoin="round" />
            {/* Face & Dark Hair */}
            <circle cx="50" cy="46" r="19" fill="#F5D0A9" stroke="#16324F" strokeWidth="3.5" />
            <path d="M30 45 C30 24 70 24 70 45 C64 34 36 34 30 45 Z" fill="#2A2444" stroke="#16324F" strokeWidth="3" />
            <circle cx="43" cy="47" r="2.6" fill="#16324F" />
            <circle cx="57" cy="47" r="2.6" fill="#16324F" />
            <path d="M45 55 Q50 59 55 55" stroke="#16324F" strokeWidth="2.5" strokeLinecap="round" fill="none" />
            {/* Little Friendly Scroll */}
            <rect x="65" y="66" width="18" height="14" rx="4" fill="#FFF8DB" stroke="#16324F" strokeWidth="2.5" />
          </>
        );
      case 'david':
        return (
          <>
            {/* Music Notes */}
            <circle cx="22" cy="28" r="3.5" fill="#F5A623" />
            <path d="M25.5 28 L25.5 16 L33 14" stroke="#16324F" strokeWidth="2.5" strokeLinecap="round" fill="none" />
            {/* Tunic */}
            <path d="M22 92 C24 68 76 68 78 92 Z" fill="#E85D4A" stroke="#16324F" strokeWidth="3.5" />
            {/* Warm Face & Curly Hair */}
            <circle cx="48" cy="46" r="19" fill="#F7D2AD" stroke="#16324F" strokeWidth="3.5" />
            <path d="M29 44 C26 27 42 22 48 25 C56 21 71 27 67 44 C60 35 36 35 29 44 Z" fill="#7D3E1C" stroke="#16324F" strokeWidth="3" />
            <circle cx="41" cy="47" r="2.6" fill="#16324F" />
            <circle cx="55" cy="47" r="2.6" fill="#16324F" />
            <circle cx="36" cy="52" r="3" fill="#FF9E94" opacity="0.65" />
            <circle cx="60" cy="52" r="3" fill="#FF9E94" opacity="0.65" />
            <path d="M43 54 Q48 59 53 54" stroke="#16324F" strokeWidth="2.5" strokeLinecap="round" fill="none" />
            {/* Golden Harp */}
            <path d="M68 82 L68 52 Q84 52 82 68 Q80 80 68 82 Z" fill="#F5A623" stroke="#16324F" strokeWidth="2.8" />
            <line x1="73" y1="56" x2="73" y2="79" stroke="#FFFDF7" strokeWidth="1.6" />
            <line x1="77" y1="58" x2="77" y2="76" stroke="#FFFDF7" strokeWidth="1.6" />
          </>
        );
      case 'esther':
        return (
          <>
            {/* Flowing Hair Behind Shoulders (leaves chin completely clean) */}
            <path d="M25 46 C22 72 28 84 36 92 L64 92 C72 84 78 72 75 46 C73 28 27 28 25 46 Z" fill="#2A1F2D" stroke="#16324F" strokeWidth="3" />
            {/* Royal Mantle */}
            <path d="M20 92 C22 69 78 69 80 92 Z" fill="#D9468F" stroke="#16324F" strokeWidth="3.5" />
            <path d="M40 73 L50 82 L60 73" stroke="#F5A623" strokeWidth="3" fill="none" strokeLinejoin="round" />
            {/* Face */}
            <circle cx="50" cy="48" r="18" fill="#F8D8B8" stroke="#16324F" strokeWidth="3.5" />
            {/* Side Hair Bangs */}
            <path d="M32 45 C35 35 45 33 50 35 C55 33 65 35 68 45 C63 39 37 39 32 45 Z" fill="#2A1F2D" />
            {/* Golden Crown */}
            <path d="M33 34 L37 18 L45 27 L50 15 L55 27 L63 18 L67 34 Z" fill="#F5A623" stroke="#16324F" strokeWidth="3" strokeLinejoin="round" />
            <circle cx="50" cy="27" r="2.5" fill="#D9468F" />
            {/* Eyes & Kind Smile */}
            <circle cx="43" cy="48" r="2.5" fill="#16324F" />
            <circle cx="57" cy="48" r="2.5" fill="#16324F" />
            <circle cx="38" cy="53" r="3" fill="#FFA6C9" opacity="0.65" />
            <circle cx="62" cy="53" r="3" fill="#FFA6C9" opacity="0.65" />
            <path d="M45 55 Q50 59 55 55" stroke="#16324F" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          </>
        );
      case 'ruth':
        return (
          <>
            {/* Wheat Sheaves */}
            <path d="M77 84 L82 40" stroke="#D48806" strokeWidth="3.5" strokeLinecap="round" />
            <ellipse cx="78" cy="47" rx="4.5" ry="2.6" transform="rotate(-35 78 47)" fill="#F5A623" stroke="#16324F" strokeWidth="1.8" />
            <ellipse cx="85" cy="52" rx="4.5" ry="2.6" transform="rotate(30 85 52)" fill="#F5A623" stroke="#16324F" strokeWidth="1.8" />
            <ellipse cx="77" cy="58" rx="4.5" ry="2.6" transform="rotate(-35 77 58)" fill="#F5A623" stroke="#16324F" strokeWidth="1.8" />
            {/* Dress & Headscarf */}
            <path d="M22 92 C24 68 74 68 76 92 Z" fill="#E08E1B" stroke="#16324F" strokeWidth="3.5" />
            <path d="M26 48 C26 24 72 24 72 48 L70 70 L28 70 Z" fill="#FFF2CC" stroke="#16324F" strokeWidth="3" />
            <circle cx="49" cy="48" r="17" fill="#F6D4B1" stroke="#16324F" strokeWidth="3.5" />
            <circle cx="43" cy="48" r="2.5" fill="#16324F" />
            <circle cx="55" cy="48" r="2.5" fill="#16324F" />
            <circle cx="38" cy="53" r="2.8" fill="#FF9E80" opacity="0.6" />
            <circle cx="60" cy="53" r="2.8" fill="#FF9E80" opacity="0.6" />
            <path d="M44 55 Q49 59 54 55" stroke="#16324F" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          </>
        );
      case 'solomon':
        return (
          <>
            {/* Radiant Wisdom Halo */}
            <circle cx="50" cy="42" r="30" fill="#FFE082" opacity="0.45" />
            {/* Royal Robe */}
            <path d="M20 92 C23 68 77 68 80 92 Z" fill="#C98A00" stroke="#16324F" strokeWidth="3.5" />
            <circle cx="50" cy="48" r="18" fill="#F5CFA8" stroke="#16324F" strokeWidth="3.5" />
            {/* Crown */}
            <rect x="34" y="24" width="32" height="11" rx="3" fill="#F5A623" stroke="#16324F" strokeWidth="3" />
            <circle cx="50" cy="29.5" r="3" fill="#1D9BF0" />
            {/* Neat Beard */}
            <path d="M35 55 C38 66 62 66 65 55 C57 59 43 59 35 55 Z" fill="#3B2B1E" stroke="#16324F" strokeWidth="2.5" />
            <circle cx="43" cy="47" r="2.5" fill="#16324F" />
            <circle cx="57" cy="47" r="2.5" fill="#16324F" />
            <path d="M46 54 Q50 57 54 54" stroke="#FFFDF7" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          </>
        );
      case 'paul':
        return (
          <>
            {/* Epistle Envelope Accent */}
            <rect x="66" y="18" width="22" height="16" rx="3" fill="#FFFDF7" stroke="#16324F" strokeWidth="2.6" />
            <path d="M67 20 L77 28 L87 20" stroke="#E85D4A" strokeWidth="2.4" fill="none" strokeLinejoin="round" />
            {/* Traveler Cloak */}
            <path d="M22 92 C24 68 76 68 78 92 Z" fill="#2F6BFF" stroke="#16324F" strokeWidth="3.5" />
            <path d="M34 72 L66 72" stroke="#F5A623" strokeWidth="4" strokeLinecap="round" />
            {/* Head */}
            <circle cx="48" cy="47" r="19" fill="#F3CCA3" stroke="#16324F" strokeWidth="3.5" />
            <path d="M31 53 C34 67 62 67 65 53 C56 58 40 58 31 53 Z" fill="#5D473A" stroke="#16324F" strokeWidth="2.8" />
            <circle cx="41" cy="46" r="2.6" fill="#16324F" />
            <circle cx="55" cy="46" r="2.6" fill="#16324F" />
            <path d="M44 54 Q48 57 52 54" stroke="#FFFDF7" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          </>
        );
      case 'peter':
        return (
          <>
            {/* Friendly Fish Jump */}
            <path d="M70 30 Q79 22 86 30 Q79 38 70 30 Z" fill="#38BDF8" stroke="#16324F" strokeWidth="2.4" />
            <path d="M85 30 L91 25 L91 35 Z" fill="#38BDF8" stroke="#16324F" strokeWidth="2.2" />
            {/* Fisherman Tunic */}
            <path d="M22 92 C24 68 76 68 78 92 Z" fill="#0E8FA3" stroke="#16324F" strokeWidth="3.5" />
            <circle cx="48" cy="47" r="19" fill="#F2C89D" stroke="#16324F" strokeWidth="3.5" />
            <path d="M29 44 C30 25 66 25 67 44 C59 36 37 36 29 44 Z" fill="#4A3A31" stroke="#16324F" strokeWidth="3" />
            <path d="M32 54 C36 67 60 67 64 54 C56 58 40 58 32 54 Z" fill="#4A3A31" stroke="#16324F" strokeWidth="2.8" />
            <circle cx="41" cy="47" r="2.6" fill="#16324F" />
            <circle cx="55" cy="47" r="2.6" fill="#16324F" />
            <path d="M43 55 Q48 60 53 55" stroke="#FFFDF7" strokeWidth="2.3" strokeLinecap="round" fill="none" />
          </>
        );
      case 'jonah':
        return (
          <>
            {/* Cute Whale Water Spout */}
            <path d="M76 34 C76 22 70 18 65 20" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" fill="none" />
            <path d="M76 34 C76 22 83 18 88 20" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" fill="none" />
            <circle cx="76" cy="42" r="9" fill="#3E7CB1" stroke="#16324F" strokeWidth="2.6" />
            {/* Robe */}
            <path d="M20 92 C23 68 73 68 76 92 Z" fill="#3E7CB1" stroke="#16324F" strokeWidth="3.5" />
            {/* Head */}
            <circle cx="46" cy="47" r="18.5" fill="#F5D0A9" stroke="#16324F" strokeWidth="3.5" />
            <path d="M28 43 C30 24 62 24 64 43 C56 36 36 36 28 43 Z" fill="#1F3A52" stroke="#16324F" strokeWidth="3" />
            <circle cx="40" cy="47" r="2.6" fill="#16324F" />
            <circle cx="53" cy="47" r="2.6" fill="#16324F" />
            <path d="M42 55 Q46 59 51 55" stroke="#16324F" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          </>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={className}
      aria-label={`${char.name} 角色頭像`}
      role="img"
    >
      <circle cx="50" cy="50" r="46" fill={char.bgColor} stroke="#16324F" strokeWidth="4" />
      <clipPath id={clipId}>
        <circle cx="50" cy="50" r="44" />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>{renderPortrait()}</g>
    </svg>
  );
};
