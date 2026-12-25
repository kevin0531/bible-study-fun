import React, { useId } from 'react';
import type { BibleMapLocation } from '../../data/bibleMapLocations';

interface BibleMapBoardSvgProps {
  /** 本題顯示於地圖上的候選地標（6 個） */
  candidates: BibleMapLocation[];
  /** 已走過的探索路徑（畫出虛線旅人航線） */
  visitedRoute: { x: number; y: number }[];
  /** 已消除的錯誤地標 ID */
  eliminatedIds: string[];
  /** 技能高亮的正確地標 ID */
  beaconTargetId: string | null;
  /** 剛答對發光的地標 ID */
  solvedId: string | null;
  /** 剛答錯輕微搖晃的地標 ID */
  wrongId: string | null;
  disabled: boolean;
  onSelectLocation: (loc: BibleMapLocation) => void;
}

/**
 * 原創繪本風《地中海與聖經古地》互動地圖 SVG（640×420）
 * 標示地中海、紅海、尼羅河、加利利海、約旦河、幼發拉底河、亞拉臘山脈與西奈半島。
 */
export const BibleMapBoardSvg: React.FC<BibleMapBoardSvgProps> = ({
  candidates,
  visitedRoute,
  eliminatedIds,
  beaconTargetId,
  solvedId,
  wrongId,
  disabled,
  onSelectLocation,
}) => {
  const uid = useId();

  return (
    <div className="bible-map-frame">
      <svg
        viewBox="0 0 640 420"
        className="bible-map-svg"
        role="img"
        aria-label="地中海與聖經古地互動地圖"
      >
        <defs>
          <linearGradient id={`${uid}-sea`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#8ED8F8" />
            <stop offset="100%" stopColor="#46A6D6" />
          </linearGradient>
          <linearGradient id={`${uid}-land`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F4E3B6" />
            <stop offset="100%" stopColor="#E4C889" />
          </linearGradient>
        </defs>

        {/* 地中海與海域底色 */}
        <rect x="0" y="0" width="640" height="420" fill={`url(#${uid}-sea)`} />

        {/* 海洋柔和波紋線 */}
        <g stroke="#B8EBFF" strokeWidth="2.2" fill="none" opacity="0.65" strokeLinecap="round">
          <path d="M 38 228 Q 58 221 78 228 T 118 228" />
          <path d="M 134 268 Q 154 261 174 268 T 214 268" />
          <path d="M 60 302 Q 80 295 100 302 T 140 302" />
        </g>

        {/* 義大利半島（羅馬） */}
        <path
          d="M 0 0 L 146 0 L 132 58 L 96 108 L 122 152 L 96 172 L 72 142 L 42 126 L 0 118 Z"
          fill={`url(#${uid}-land)`}
          stroke="#6A5130"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* 希臘半島（雅典） */}
        <path
          d="M 146 0 L 258 0 L 246 82 L 222 124 L 224 166 L 194 188 L 166 154 L 154 96 Z"
          fill={`url(#${uid}-land)`}
          stroke="#6A5130"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* 小亞細亞、亞拉臘、美索不達米亞、應許之地與阿拉伯主大陸 */}
        <path
          d="M 258 0 L 640 0 L 640 420 L 310 420 L 282 372 L 266 340 L 296 322 L 326 352 L 360 326 L 348 252 L 344 206 L 262 204 L 244 156 L 262 96 Z"
          fill={`url(#${uid}-land)`}
          stroke="#6A5130"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* 北非／埃及尼羅河沿岸陸地 */}
        <path
          d="M 0 332 Q 112 316 218 328 L 240 368 L 264 420 L 0 420 Z"
          fill={`url(#${uid}-land)`}
          stroke="#6A5130"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* 克里特島 & 塞浦路斯島 */}
        <ellipse cx="218" cy="238" rx="34" ry="9" fill="#EBD59E" stroke="#6A5130" strokeWidth="2" />
        <ellipse cx="304" cy="222" rx="18" ry="8" fill="#EBD59E" stroke="#6A5130" strokeWidth="2" />

        {/* 尼羅河三角洲（綠洲） */}
        <path
          d="M 188 330 L 164 420 M 188 330 L 196 420"
          stroke="#3E9AD0"
          strokeWidth="4.5"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M 170 330 Q 190 356 214 332 Z"
          fill="#8AC47E"
          opacity="0.7"
        />

        {/* 紅海海域標示 */}
        <path
          d="M 236 336 L 274 420 L 308 420 L 266 340 Z"
          fill="#32A8C9"
          stroke="#266D8A"
          strokeWidth="2"
        />

        {/* 加利利海、約旦河、死海 */}
        <ellipse cx="386" cy="222" rx="11" ry="15" fill="#46B3E6" stroke="#1E6B94" strokeWidth="2" />
        <line x1="386" y1="237" x2="386" y2="274" stroke="#46B3E6" strokeWidth="3.5" />
        <ellipse cx="386" cy="292" rx="9" ry="18" fill="#358BB8" stroke="#1E6B94" strokeWidth="2" />

        {/* 幼發拉底河與底格里斯河 */}
        <path
          d="M 488 118 Q 518 190 546 276 Q 568 336 604 388"
          fill="none"
          stroke="#46B3E6"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M 526 126 Q 556 184 568 264 Q 584 328 606 388"
          fill="none"
          stroke="#46B3E6"
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {/* 亞拉臘山脈小插畫 */}
        <g fill="#B3C6AE" stroke="#536851" strokeWidth="2">
          <polygon points="494,108 522,68 548,108" />
          <polygon points="528,108 552,76 576,108" />
          <polygon points="522,68 511,84 522,80 533,84" fill="#FFFFFF" stroke="none" />
        </g>

        {/* 西奈半島小山丘 */}
        <g fill="#D1A669" stroke="#7A5A32" strokeWidth="1.8">
          <polygon points="316,386 336,356 356,386" />
          <polygon points="342,386 358,364 374,386" />
        </g>

        {/* 海域與地區柔和浮水印標籤 */}
        <text x="116" y="256" fontSize="14" fontWeight="900" fill="#164E70" opacity="0.72">
          地中海
        </text>
        <text x="58" y="388" fontSize="13" fontWeight="800" fill="#6E522C" opacity="0.78">
          埃及
        </text>
        <text x="434" y="346" fontSize="12.5" fontWeight="800" fill="#6E522C" opacity="0.72">
          阿拉伯曠野
        </text>

        {/* 裝飾指北針（左下角） */}
        <g transform="translate(38, 368)" opacity="0.88">
          <circle cx="0" cy="0" r="20" fill="#FFFDF6" stroke="#16324F" strokeWidth="2.4" />
          <polygon points="0,-15 4,0 0,3 -4,0" fill="#E85D4A" />
          <polygon points="0,15 4,0 0,-3 -4,0" fill="#16324F" />
          <text x="0" y="-23" textAnchor="middle" fontSize="10" fontWeight="900" fill="#16324F">
            北 N
          </text>
        </g>

        {/* 已完成地標的虛線探索航線 */}
        {visitedRoute.length >= 2 && (
          <polyline
            points={visitedRoute.map((pt) => `${pt.x},${pt.y}`).join(' ')}
            fill="none"
            stroke="#D97706"
            strokeWidth="3.5"
            strokeDasharray="7 6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* 6 個可點擊的互動地標大頭針 */}
        {candidates.map((loc) => {
          const isEliminated = eliminatedIds.includes(loc.id);
          const isBeacon = beaconTargetId === loc.id;
          const isSolved = solvedId === loc.id;
          const isWrong = wrongId === loc.id;

          const pinFill = isSolved
            ? '#1E9E6B'
            : isWrong
              ? '#E85D4A'
              : isBeacon
                ? '#F5A623'
                : '#FFFDF7';

          const labelWidth = Math.max(66, loc.name.length * 14 + 28);

          return (
            <g
              key={loc.id}
              transform={`translate(${loc.x}, ${loc.y})`}
              className={`map-pin-group ${isEliminated ? 'is-eliminated' : ''} ${
                isBeacon ? 'is-beacon' : ''
              } ${isSolved ? 'is-solved' : ''} ${isWrong ? 'is-wrong' : ''}`}
              role="button"
              tabIndex={isEliminated || disabled ? -1 : 0}
              aria-label={`地標：${loc.name}（${loc.region}）`}
              aria-disabled={isEliminated || disabled}
              onClick={() => {
                if (!disabled && !isEliminated) onSelectLocation(loc);
              }}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !disabled && !isEliminated) {
                  e.preventDefault();
                  onSelectLocation(loc);
                }
              }}
            >
              {/* 擴大觸控點擊熱區（方便手機手指精準點到） */}
              <circle cx="0" cy="-6" r="30" fill="transparent" />

              {/* 智慧明燈脈衝光圈 */}
              {(isBeacon || isSolved) && (
                <circle
                  cx="0"
                  cy="0"
                  r="24"
                  fill={isSolved ? 'rgba(43, 182, 115, 0.28)' : 'rgba(255, 209, 92, 0.45)'}
                  stroke={isSolved ? '#1E9E6B' : '#E08E1B'}
                  strokeWidth="2.5"
                />
              )}

              {/* 地標圓點座標點 */}
              <circle cx="0" cy="0" r="7" fill="#16324F" stroke="#FFFFFF" strokeWidth="2.5" />

              {/* 高對比地名膠囊旗標 */}
              <rect
                x={-labelWidth / 2}
                y="-34"
                width={labelWidth}
                height="26"
                rx="13"
                fill={pinFill}
                stroke="#16324F"
                strokeWidth="2.5"
              />
              <text
                x="0"
                y="-17"
                textAnchor="middle"
                fontSize="12.5"
                fontWeight="900"
                fill={isSolved || isWrong ? '#FFFFFF' : '#16324F'}
              >
                {loc.icon} {loc.name}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
