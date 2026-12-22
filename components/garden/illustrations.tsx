import type { SeasonKey } from "@/lib/season";
import { cn } from "@/lib/utils";

export function SeasonIllustration({ season, className }: { season: SeasonKey; className?: string }) {
  return (
    <svg viewBox="0 0 600 240" fill="none" className={cn("h-full w-full", className)} aria-hidden="true">
      <path d="M0 0H180C130 70 150 160 90 240H0V0Z" fill="#FAF7EF" />
      <path d="M70 214C220 176 380 190 560 142" stroke="#D7CDBB" strokeWidth="2" strokeLinecap="round" />
      {season === "spring" && (
        <g>
          <path d="M278 190L400 154L512 184L388 224L278 190Z" fill="#A64429" opacity="0.82" />
          <path d="M278 190V204L388 238V224L278 190Z" fill="#84331D" />
          <path d="M388 224V238L512 198V184L388 224Z" fill="#713423" />
          {[320, 370, 425, 470].map((x, index) => (
            <g key={x} transform={`translate(${x} ${166 + (index % 2) * 14})`}>
              <path d="M0 28V0" stroke="#285548" strokeWidth="3" strokeLinecap="round" />
              <path d="M0 12C-20 12-24-2-22-12C-6-10 2-2 0 12Z" fill="#6F8F72" />
              <path d="M0 18C18 18 24 6 22-4C8-3 0 5 0 18Z" fill="#E5EDDA" stroke="#285548" strokeWidth="1.5" />
            </g>
          ))}
          <circle cx="510" cy="58" r="25" fill="#E8B95F" opacity="0.75" />
        </g>
      )}
      {season === "summer" && (
        <g>
          <path d="M250 176L402 132L540 168L384 218L250 176Z" fill="#A64429" opacity="0.85" />
          <path d="M250 176V194L384 236V218L250 176Z" fill="#84331D" />
          <path d="M384 218V236L540 186V168L384 218Z" fill="#713423" />
          <path d="M332 164V78M410 148V58M474 164V92" stroke="#285548" strokeWidth="5" strokeLinecap="round" />
          <path d="M332 112C300 110 292 88 298 70C324 74 338 90 332 112ZM332 136C362 132 374 112 368 94C344 96 330 114 332 136ZM410 100C380 96 372 76 378 58C402 62 416 78 410 100ZM410 126C440 120 450 100 444 82C420 86 408 104 410 126Z" fill="#6F8F72" />
          {[[-12, 88], [14, 116], [-10, 142]].map(([x, y]) => <circle key={`${x}-${y}`} cx={332 + x} cy={y} r="13" fill="#A64429" />)}
          {[[428, 74], [392, 104], [432, 130]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="15" fill="#C96F4A" />)}
          <path d="M486 174C460 150 466 118 490 108C514 128 514 154 486 174Z" fill="#E5EDDA" stroke="#285548" strokeWidth="2" />
          <circle cx="490" cy="104" r="10" fill="#E8B95F" />
          <path d="M202 70C202 50 218 38 236 38C254 38 268 52 268 70C268 88 254 100 236 100C218 100 202 88 202 70Z" fill="#84331D" />
          <path d="M218 66C218 52 226 46 236 46C246 46 254 54 254 66C254 78 246 86 236 86C226 86 218 78 218 66Z" fill="#F4E4DC" />
          <path d="M236 38L228 26L244 30L236 38Z" fill="#E8B95F" />
          <circle cx="228" cy="62" r="3" fill="#132F28" />
          <path d="M202 74L184 82L202 84" fill="#E8B95F" />
        </g>
      )}
      {season === "autumn" && (
        <g>
          <path d="M270 192C270 146 312 118 366 118C420 118 462 146 462 192C462 224 420 238 366 238C312 238 270 224 270 192Z" fill="#C96F4A" />
          <path d="M366 122C340 148 340 210 366 236M366 122C392 148 392 210 366 236M318 132C300 166 306 214 332 232M414 132C432 166 426 214 400 232" stroke="#84331D" strokeWidth="3" />
          <path d="M366 120V82" stroke="#285548" strokeWidth="8" strokeLinecap="round" />
          <path d="M202 168C158 142 176 100 214 96C246 124 238 154 202 168Z" fill="#E8B95F" />
          <path d="M480 170C450 142 466 108 500 102C528 130 516 156 480 170Z" fill="#A64429" opacity="0.75" />
          <path d="M226 62L254 38M238 70L278 58M492 66L526 40" stroke="#A64429" strokeWidth="5" strokeLinecap="round" />
          <path d="M204 168L154 194M480 170L532 194" stroke="#84331D" strokeWidth="2" />
        </g>
      )}
      {season === "winter" && (
        <g>
          <path d="M262 192L402 148L526 182L384 230L262 192Z" fill="#615849" opacity="0.55" />
          <path d="M262 192V206L384 244V230L262 192ZM384 230V244L526 196V182L384 230Z" fill="#D7CDBB" />
          {[312, 382, 452].map((x, index) => (
            <g key={x} transform={`translate(${x} ${150 + (index % 2) * 12})`}>
              <path d="M0 46V0" stroke="#285548" strokeWidth="4" />
              <path d="M0 24C-34 24-42 2-34-18C-10-12 4 4 0 24ZM0 34C32 34 42 14 36-4C12 0 0 14 0 34ZM0 12C-22 4-24-14-16-28C2-20 8-4 0 12Z" fill="#6F8F72" stroke="#E5EDDA" strokeWidth="2" />
              <path d="M-28-12L-8 16M28-2L8 26M-12-22L0 2" stroke="#FFFCF6" strokeWidth="2" strokeLinecap="round" />
            </g>
          ))}
          {[180, 230, 500, 548].map((x, index) => <path key={x} d={`M${x} ${44 + (index % 2) * 24}V${70 + (index % 2) * 24}M${x - 8} ${52 + (index % 2) * 24}L${x + 8} ${62 + (index % 2) * 24}`} stroke="#D7CDBB" strokeWidth="2" strokeLinecap="round" />)}
        </g>
      )}
    </svg>
  );
}

export function BedIllustration({ color, occupied, className }: { color: string; occupied: boolean; className?: string }) {
  const plants = occupied ? [52, 94, 136, 178] : [];
  return (
    <svg viewBox="0 0 240 150" fill="none" className={cn("h-auto w-full", className)} aria-hidden="true">
      <path d="M28 92L120 46L214 82L120 132L28 92Z" fill={color} opacity="0.28" />
      <path d="M28 92V106L120 146V132L28 92Z" fill="#84331D" opacity="0.85" />
      <path d="M120 132V146L214 96V82L120 132Z" fill="#A64429" opacity="0.9" />
      <path d="M28 92L120 46L214 82L120 132L28 92Z" stroke="#84331D" strokeWidth="3" strokeLinejoin="round" />
      <path d="M52 94L120 58L190 86M70 108L120 80L172 100" stroke="#FAF7EF" strokeWidth="2" opacity="0.65" />
      {plants.map((x, index) => {
        const y = 82 + (index % 2) * 14;
        return (
          <g key={x} transform={`translate(${x} ${y})`}>
            <path d="M0 24V0" stroke="#285548" strokeWidth="3" strokeLinecap="round" />
            <path d="M0 12C-16 12-20 0-18-10C-4-8 2 0 0 12ZM0 18C16 18 20 6 18-4C4-2 0 6 0 18Z" fill={index % 2 ? "#6F8F72" : "#285548"} />
          </g>
        );
      })}
    </svg>
  );
}

export function BotanicalIllustration({ emoji, className }: { emoji: string; className?: string }) {
  return (
    <div className={cn("relative flex items-center justify-center overflow-hidden bg-sage-light", className)} aria-hidden="true">
      <svg viewBox="0 0 400 300" fill="none" className="absolute inset-0 h-full w-full opacity-60">
        <path d="M200 280C200 210 186 140 218 54M200 220C148 198 128 158 138 118C182 132 206 172 200 220ZM204 174C254 156 278 118 268 80C226 92 202 132 204 174Z" stroke="#6F8F72" strokeWidth="3" strokeLinecap="round" />
        <path d="M138 118C148 160 172 190 200 220M268 80C250 122 228 150 204 174" stroke="#6F8F72" strokeWidth="2" />
        <circle cx="296" cy="62" r="34" fill="#E8B95F" opacity="0.35" />
      </svg>
      <span className="relative text-7xl drop-shadow-none">{emoji}</span>
    </div>
  );
}
