/**
 * Enfeites das fichas (desenhos simples e originais, em SVG, para imprimir
 * bem em qualquer impressora).
 */

import type { DecorationId } from "./decoration-labels";

export function Decoration({
  id,
  className,
}: {
  id: DecorationId;
  className?: string;
}) {
  if (id === "butterfly") return <Butterfly className={className} />;
  if (id === "bee") return <Bee className={className} />;
  if (id === "flower") return <Flower className={className} />;
  return <Lamb className={className} />;
}

function Lamb({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      {/* lã */}
      <g fill="#FFFFFF" stroke="#D9D4CC" strokeWidth="2">
        <circle cx="42" cy="70" r="18" />
        <circle cx="60" cy="62" r="20" />
        <circle cx="78" cy="70" r="18" />
        <circle cx="50" cy="84" r="17" />
        <circle cx="72" cy="84" r="17" />
      </g>
      {/* patinhas */}
      <g fill="#8C7B6B">
        <rect x="46" y="96" width="8" height="14" rx="4" />
        <rect x="66" y="96" width="8" height="14" rx="4" />
      </g>
      {/* orelhas */}
      <ellipse
        cx="38"
        cy="38"
        rx="12"
        ry="7"
        fill="#F6D5D8"
        stroke="#D9D4CC"
        strokeWidth="2"
        transform="rotate(-25 38 38)"
      />
      <ellipse
        cx="82"
        cy="38"
        rx="12"
        ry="7"
        fill="#F6D5D8"
        stroke="#D9D4CC"
        strokeWidth="2"
        transform="rotate(25 82 38)"
      />
      {/* cabeça */}
      <circle
        cx="60"
        cy="42"
        r="20"
        fill="#FFFFFF"
        stroke="#D9D4CC"
        strokeWidth="2"
      />
      <g fill="#FFFFFF" stroke="#D9D4CC" strokeWidth="2">
        <circle cx="52" cy="24" r="7" />
        <circle cx="60" cy="21" r="7" />
        <circle cx="68" cy="24" r="7" />
      </g>
      {/* olhos, bochechas e sorriso */}
      <circle cx="53" cy="42" r="3.5" fill="#3B2F2A" />
      <circle cx="67" cy="42" r="3.5" fill="#3B2F2A" />
      <circle cx="54.2" cy="40.8" r="1.1" fill="#FFFFFF" />
      <circle cx="68.2" cy="40.8" r="1.1" fill="#FFFFFF" />
      <circle cx="48" cy="49" r="3.5" fill="#F6C1C7" />
      <circle cx="72" cy="49" r="3.5" fill="#F6C1C7" />
      <path
        d="M56 51 Q60 55 64 51"
        fill="none"
        stroke="#C98A92"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Butterfly({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <g fill="#F4C6DA" stroke="#E29AB9" strokeWidth="2">
        <path d="M58 58 C30 18 6 34 14 56 C20 72 44 70 58 62 Z" />
        <path d="M62 58 C90 18 114 34 106 56 C100 72 76 70 62 62 Z" />
        <path d="M58 64 C36 70 22 92 38 100 C50 106 58 86 58 70 Z" />
        <path d="M62 64 C84 70 98 92 82 100 C70 106 62 86 62 70 Z" />
      </g>
      <g fill="#FBE3EE">
        <circle cx="32" cy="50" r="6" />
        <circle cx="88" cy="50" r="6" />
      </g>
      <rect x="57" y="44" width="6" height="44" rx="3" fill="#5B4A55" />
      <path
        d="M58 46 Q52 32 46 30 M62 46 Q68 32 74 30"
        fill="none"
        stroke="#5B4A55"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Bee({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <g fill="#EAF4FB" stroke="#B9D3E6" strokeWidth="2">
        <ellipse
          cx="48"
          cy="40"
          rx="14"
          ry="20"
          transform="rotate(-25 48 40)"
        />
        <ellipse cx="72" cy="40" rx="14" ry="20" transform="rotate(25 72 40)" />
      </g>
      <ellipse
        cx="60"
        cy="72"
        rx="30"
        ry="22"
        fill="#F7CF46"
        stroke="#3B2F2A"
        strokeWidth="2"
      />
      <g fill="#3B2F2A">
        <path d="M48 52 Q44 72 48 92 L56 93 Q52 72 56 51 Z" />
        <path d="M66 51 Q70 72 66 93 L74 92 Q78 72 74 52 Z" />
      </g>
      <circle
        cx="34"
        cy="68"
        r="12"
        fill="#F7CF46"
        stroke="#3B2F2A"
        strokeWidth="2"
      />
      <circle cx="30" cy="66" r="2.5" fill="#3B2F2A" />
      <path
        d="M28 73 Q31 76 34 73"
        fill="none"
        stroke="#3B2F2A"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M90 72 L98 72"
        stroke="#3B2F2A"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Flower({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      {/* caule e folhas */}
      <path
        d="M60 64 Q58 90 60 112"
        fill="none"
        stroke="#7FB77E"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M59 92 Q44 80 34 88 Q46 98 59 94 Z"
        fill="#A8D5A2"
        stroke="#7FB77E"
        strokeWidth="2"
      />
      <path
        d="M61 100 Q76 88 86 96 Q74 106 61 102 Z"
        fill="#A8D5A2"
        stroke="#7FB77E"
        strokeWidth="2"
      />
      {/* pétalas */}
      <g fill="#FFD6E0" stroke="#F2A7BB" strokeWidth="2">
        <circle cx="60" cy="30" r="15" />
        <circle cx="82" cy="46" r="15" />
        <circle cx="74" cy="70" r="15" />
        <circle cx="46" cy="70" r="15" />
        <circle cx="38" cy="46" r="15" />
      </g>
      {/* miolo */}
      <circle
        cx="60"
        cy="52"
        r="13"
        fill="#FFD66B"
        stroke="#E7B43C"
        strokeWidth="2"
      />
      <circle cx="55" cy="49" r="1.8" fill="#5B4A3A" />
      <circle cx="65" cy="49" r="1.8" fill="#5B4A3A" />
      <path
        d="M55 56 Q60 60 65 56"
        fill="none"
        stroke="#5B4A3A"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
