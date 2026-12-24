export type Pose = 'float' | 'idle' | 'look' | 'gaze' | 'curious' | 'happy' | 'wave' | 'kick' | 'talk' | 'surprised';

export default function Creature({ pose }: { pose: Pose }) {
  return (
    <svg viewBox="0 0 92 124" data-pose={pose} className={`sc-creature sc-${pose} h-[5.8rem] w-[4.3rem] sm:h-[7.4rem] sm:w-[5.5rem] md:h-[9.6rem] md:w-[7.15rem]`} aria-hidden="true">
      <ellipse className="sc-shadow" cx="46" cy="118" rx="18" ry="2.4" fill="rgba(245,243,239,0.12)" />
      <g className="sc-pack">
        <rect x="18" y="52" width="12" height="22" rx="3" fill="#0c0d10" stroke="#d7d4ce" strokeWidth="1.2" />
        <path d="M21 57 h6 M21 62 h6 M21 67 h6" stroke="rgba(74,170,39,0.85)" strokeWidth="1" />
        <circle className="sc-light" cx="24" cy="72" r="1.3" fill="#4AAA27" />
      </g>
      <g className="sc-leg sc-leg-a">
        <path d="M38 86 L32 108" stroke="#d5d2cc" strokeWidth="2.3" strokeLinecap="round" />
        <rect x="26" y="106" width="10" height="5" rx="2" fill="#eceae4" />
      </g>
      <g className="sc-leg sc-leg-b">
        <path d="M54 86 L60 108" stroke="#d5d2cc" strokeWidth="2.3" strokeLinecap="round" />
        <rect x="56" y="106" width="10" height="5" rx="2" fill="#eceae4" />
      </g>
      <g className="sc-body">
        <path d="M28 50 h36 l5 34 H23 z" fill="#101114" stroke="#e4e1db" strokeWidth="1.35" />
        <path d="M34 58 h24 v12 H34 z" fill="rgba(245,243,239,0.05)" stroke="rgba(245,243,239,0.28)" strokeWidth="0.8" />
        <circle className="sc-light" cx="40" cy="64" r="1.5" fill="#4AAA27" />
        <circle cx="47" cy="64" r="1.5" fill="rgba(245,243,239,0.55)" />
        <circle cx="54" cy="64" r="1.5" fill="rgba(245,243,239,0.28)" />
        <path d="M28 74 h36" stroke="rgba(232,230,225,0.28)" strokeWidth="0.8" />
        <g className="sc-arm sc-arm-l">
          <path d="M28 58 L16 70" stroke="#d5d2cc" strokeWidth="2.15" strokeLinecap="round" />
          <circle cx="14.6" cy="71.4" r="2.2" fill="#eceae4" />
        </g>
        <g className="sc-arm sc-arm-r">
          <path d="M64 58 L78 46" stroke="#d5d2cc" strokeWidth="2.15" strokeLinecap="round" />
          <circle cx="79.4" cy="44.6" r="2.2" fill="#eceae4" />
        </g>
        <g className="sc-head">
          <path d="M24 50 C24 28 34 16 46 16 C58 16 68 28 68 50 Z" fill="#0c0d10" stroke="#eceae4" strokeWidth="1.4" />
          <path d="M30 30 h32 v16 H30 z" rx="4" fill="#14161c" stroke="rgba(245,243,239,0.42)" strokeWidth="0.85" />
          <path d="M32 32 h28" stroke="rgba(74,170,39,0.35)" strokeWidth="0.7" />
          <g className="sc-gaze">
            <g className="sc-eyes sc-eyes-normal">
              <circle className="sc-eye" cx="40" cy="38" r="1.7" fill="#f5f3ef" />
              <circle className="sc-eye" cx="52" cy="38" r="1.7" fill="#f5f3ef" />
            </g>
            <g className="sc-eyes sc-eyes-wide">
              <circle cx="40" cy="38" r="2.3" fill="#f5f3ef" />
              <circle cx="52" cy="38" r="2.3" fill="#f5f3ef" />
            </g>
            <g className="sc-eyes sc-eyes-happy">
              <path d="M37 39 q3 -3.2 6 0" fill="none" stroke="#f5f3ef" strokeWidth="1.3" strokeLinecap="round" />
              <path d="M49 39 q3 -3.2 6 0" fill="none" stroke="#f5f3ef" strokeWidth="1.3" strokeLinecap="round" />
            </g>
          </g>
          <g className="sc-mouth">
            <path d="M42 45 h8" stroke="#d5d2cc" strokeWidth="1.15" strokeLinecap="round" />
          </g>
          <g className="sc-antenna">
            <path d="M46 16 V8" stroke="#c9c6c0" strokeWidth="1.3" />
            <circle className="sc-light" cx="46" cy="6.4" r="1.9" fill="#4AAA27" />
          </g>
        </g>
      </g>
    </svg>
  );
}
