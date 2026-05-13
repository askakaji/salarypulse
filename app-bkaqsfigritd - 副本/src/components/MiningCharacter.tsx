// 可爱动漫小人挖矿动画 - 纯 CSS/SVG 实现
export default function MiningCharacter() {
  return (
    <div className="relative w-32 h-32 mx-auto select-none" aria-label="Cute miner character digging for coins">
      <svg viewBox="0 0 128 128" className="w-full h-full">
        {/* 挖矿小人 */}
        <g className="miner-body">
          {/* 身体 */}
          <ellipse cx="64" cy="82" rx="18" ry="22" fill="hsl(40 50% 55%)" />
          {/* 衣服细节 */}
          <ellipse cx="64" cy="82" rx="12" ry="16" fill="hsl(40 70% 40%)" opacity="0.3" />
          {/* 腿 */}
          <rect x="52" y="96" width="6" height="18" rx="3" fill="hsl(40 50% 55%)" />
          <rect x="70" y="96" width="6" height="18" rx="3" fill="hsl(40 50% 55%)" />
          {/* 鞋子 */}
          <ellipse cx="55" cy="116" rx="7" ry="4" fill="hsl(40 70% 25%)" />
          <ellipse cx="73" cy="116" rx="7" ry="4" fill="hsl(40 70% 25%)" />

          {/* 头 */}
          <circle cx="64" cy="48" r="20" fill="hsl(40 70% 72%)" />
          {/* 腮红 */}
            <circle cx="52" cy="52" r="3" fill="hsl(0 70% 80% / 0.5)" />
            <circle cx="76" cy="52" r="3" fill="hsl(0 70% 80% / 0.5)" />
          {/* 眼睛 */}
          <ellipse cx="56" cy="46" rx="3" ry="4" fill="hsl(40 50% 12%)" />
          <ellipse cx="72" cy="46" rx="3" ry="4" fill="hsl(40 50% 12%)" />
          {/* 眼睛高光 */}
            <circle cx="57" cy="44" r="1.2" fill="white" opacity="0.8" />
            <circle cx="73" cy="44" r="1.2" fill="white" opacity="0.8" />
          {/* 嘴巴 */}
          <path d="M58 56 Q64 60 70 56" stroke="hsl(40 50% 12%)" strokeWidth="1.5" fill="none" strokeLinecap="round" />
          {/* 帽子（矿工帽） */}
          <path d="M42 32 Q64 18 86 32 L84 38 L46 38 Z" fill="hsl(40 70% 25%)" />
          <ellipse cx="64" cy="32" rx="24" ry="6" fill="hsl(40 70% 20%)" />
          {/* 帽子上的灯 */}
          <rect x="58" y="22" width="12" height="8" rx="2" fill="hsl(43 90% 60%)" />
          {/* 灯的光晕 */}
          <circle cx="64" cy="26" r="12" fill="hsl(43 90% 70% / 0.25)" />
          <circle cx="64" cy="26" r="20" fill="hsl(43 90% 70% / 0.1)" />
        </g>

        {/* 手臂和铁镐 - 带有挖矿摆动动画 */}
        <g className="miner-pickaxe">
          {/* 手臂 */}
          <path d="M50 68 Q42 78 36 65" stroke="hsl(40 50% 55%)" strokeWidth="5" fill="none" strokeLinecap="round" />
          {/* 手掌 */}
          <circle cx="35" cy="64" r="4" fill="hsl(40 70% 72%)" />
          {/* 镐柄 */}
          <line x1="35" y1="64" x2="18" y2="30" stroke="hsl(30 50% 35%)" strokeWidth="3.5" strokeLinecap="round" />
          {/* 镐头金属部分 */}
          <path d="M14 24 L10 36 L18 30 Z" fill="hsl(210 15% 75%)" />
          <path d="M18 30 L26 32 L22 24 Z" fill="hsl(210 15% 70%)" />
        </g>

        {/* 挖矿火花 */}
        <g className="miner-spark">
          <line x1="15" y1="34" x2="5" y2="26" stroke="hsl(43 95% 70%)" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="12" y1="38" x2="4" y2="38" stroke="hsl(43 95% 70%)" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="18" y1="32" x2="12" y2="22" stroke="hsl(43 95% 70%)" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="12" cy="34" r="3" fill="hsl(43 95% 75% / 0.6)" />
          <circle cx="10" cy="36" r="2" fill="hsl(43 95% 80% / 0.4)" />
        </g>
      </svg>
    </div>
  );
}
