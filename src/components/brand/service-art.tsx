/** The service pictures, drawn for BlueLink. Decorative: the tile's own text names the service. */
const PICTURES = {
  ac: (
    <>
      <rect x="22" y="22" width="156" height="58" rx="16" fill="#fff" />
      <rect x="22" y="58" width="156" height="22" rx="11" fill="#DCE9F7" />
      <rect x="38" y="65" width="124" height="7" rx="3.5" fill="#0A1F44" />
      <circle cx="158" cy="40" r="5" fill="#0B5CFF" />
      <rect x="38" y="36" width="34" height="7" rx="3.5" fill="#DCE9F7" />
      <path
        d="M62 94c0 12 10 12 10 24M100 94c0 12 10 12 10 24M138 94c0 12 10 12 10 24"
        fill="none"
        stroke="#0B5CFF"
        strokeWidth="7"
        strokeLinecap="round"
      />
    </>
  ),
  clean: (
    <>
      <path
        d="M84 60h40c8 10 14 18 14 32v36a14 14 0 0 1-14 14H84a14 14 0 0 1-14-14V92c0-14 6-22 14-32z"
        fill="#0B5CFF"
      />
      <rect x="70" y="94" width="68" height="28" fill="#fff" />
      <circle cx="104" cy="108" r="8" fill="#FFC866" />
      <rect x="90" y="42" width="28" height="20" rx="4" fill="#fff" />
      <path
        d="M74 14h52a12 12 0 0 1 12 12v18H92l-8-10H74a6 6 0 0 1-6-6v-8a6 6 0 0 1 6-6z"
        fill="#0A1F44"
      />
      <path
        d="M136 44c10 4 12 12 12 20"
        fill="none"
        stroke="#0A1F44"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <circle cx="50" cy="16" r="5" fill="#fff" />
      <circle cx="34" cy="30" r="5" fill="#fff" />
      <circle cx="52" cy="36" r="5" fill="#fff" />
      <circle cx="30" cy="8" r="4" fill="#fff" />
    </>
  ),
  learn: (
    <>
      <rect x="30" y="108" width="132" height="30" rx="8" fill="#0B5CFF" />
      <rect x="46" y="114" width="116" height="18" rx="3" fill="#fff" />
      <rect x="44" y="78" width="120" height="30" rx="8" fill="#0A1F44" />
      <rect x="44" y="84" width="104" height="18" rx="3" fill="#fff" />
      <rect x="34" y="48" width="116" height="30" rx="8" fill="#F2684A" />
      <rect x="50" y="54" width="100" height="18" rx="3" fill="#fff" />
      <g transform="rotate(-14 100 28)">
        <path d="M44 20h92v18H44z" fill="#fff" />
        <path d="M136 20l22 9-22 9z" fill="#F7D9B0" />
        <path d="M150 25.700l8 3.300-8 3.300z" fill="#0A1F44" />
        <rect x="34" y="20" width="14" height="18" rx="4" fill="#0B5CFF" />
      </g>
    </>
  ),
  childcare: (
    <>
      <rect x="94" y="14" width="12" height="110" rx="6" fill="#0A1F44" />
      <rect x="40" y="122" width="120" height="16" rx="8" fill="#0A1F44" />
      <rect x="48" y="96" width="104" height="26" rx="13" fill="#0B5CFF" />
      <rect x="58" y="70" width="84" height="26" rx="13" fill="#FFC866" />
      <rect x="68" y="44" width="64" height="26" rx="13" fill="#fff" />
      <circle cx="100" cy="28" r="16" fill="#F2684A" />
    </>
  ),
  move: (
    <>
      <path d="M126 58c-4-26 10-40 26-44 2 18-6 34-18 44z" fill="#2E9E6B" />
      <path d="M124 58c-14-10-18-24-14-38 14 6 20 22 18 38z" fill="#53BE8B" />
      <rect x="42" y="56" width="116" height="82" rx="10" fill="#E8B26F" />
      <path d="M42 66a10 10 0 0 1 10-10h96a10 10 0 0 1 10 10v12H42z" fill="#D29A54" />
      <rect x="88" y="56" width="24" height="40" fill="#FFF1DB" />
      <rect x="58" y="112" width="34" height="7" rx="3.5" fill="#0A1F44" />
      <rect x="58" y="98" width="22" height="7" rx="3.5" fill="#0A1F44" />
    </>
  ),
  photos: (
    <>
      <path d="M70 34h60l10 18H60z" fill="#0A1F44" />
      <rect x="28" y="46" width="144" height="88" rx="20" fill="#0A1F44" />
      <rect x="28" y="70" width="144" height="38" fill="#0B5CFF" />
      <circle cx="100" cy="90" r="36" fill="#fff" />
      <circle cx="100" cy="90" r="25" fill="#0A1F44" />
      <circle cx="100" cy="90" r="13" fill="#0B5CFF" />
      <circle cx="92" cy="82" r="5" fill="#fff" />
      <circle cx="152" cy="60" r="5" fill="#FFC866" />
    </>
  ),
} as const;

export type ServicePicture = keyof typeof PICTURES;

export function ServiceArt({
  picture,
  className,
}: {
  picture: ServicePicture;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 200 150" aria-hidden="true" className={className}>
      {PICTURES[picture]}
    </svg>
  );
}
