export type Pose = 'walk' | 'idle' | 'look' | 'gaze' | 'curious' | 'happy' | 'surprised' | 'talk' | 'listen' | 'drag' | 'think';

export default function Creature({ pose }: { pose: Pose }) {
  return <svg viewBox="0 0 80 108" data-pose={pose} className={`sc-creature sc-${pose} h-[7.15rem] w-[5.3rem] md:h-[9.35rem] md:w-[6.95rem]`} aria-hidden="true">
    <ellipse cx="40" cy="102" rx="16" ry="2.5" fill="rgba(245,243,239,0.1)" />
    <g className="sc-leg sc-leg-a"><path d="M33 72 L27 93" stroke="#c9c6c0" strokeWidth="2.2" strokeLinecap="round" /><circle cx="26" cy="95" r="2.3" fill="#e8e6e1" /></g>
    <g className="sc-leg sc-leg-b"><path d="M47 72 L53 93" stroke="#c9c6c0" strokeWidth="2.2" strokeLinecap="round" /><circle cx="54" cy="95" r="2.3" fill="#e8e6e1" /></g>
    <g className="sc-body">
      <path d="M22 42 h36 l4 28 H18 z" fill="#101010" stroke="#d5d2cc" strokeWidth="1.35" />
      <path d="M30 50 h9 v10 h-9 z" fill="rgba(245,243,239,0.08)" stroke="rgba(245,243,239,0.35)" strokeWidth="0.7" />
      <path d="M22 58 h36" stroke="rgba(232,230,225,0.28)" strokeWidth="0.8" />
      <g className="sc-arm"><path d="M58 52 L72 41" stroke="#d5d2cc" strokeWidth="2.15" strokeLinecap="round" /><circle cx="73.2" cy="39.6" r="2.15" fill="#e8e6e1" /></g>
      <g className="sc-head">
        <path d="M21 42 L27 16 h26 l6 26 z" fill="#0c0c0c" stroke="#e4e1db" strokeWidth="1.35" />
        <path d="M30 23 h20 v11 H30 z" fill="#141414" stroke="rgba(245,243,239,0.45)" strokeWidth="0.75" />
        <g className="sc-gaze">
          <g className="sc-eyes sc-eyes-normal"><circle className="sc-eye" cx="36" cy="28.2" r="1.5" fill="#f5f3ef" /><circle className="sc-eye" cx="45" cy="28.2" r="1.5" fill="#f5f3ef" /></g>
          <g className="sc-eyes sc-eyes-wide"><circle cx="36" cy="28.2" r="2.2" fill="#f5f3ef" /><circle cx="45" cy="28.2" r="2.2" fill="#f5f3ef" /></g>
          <g className="sc-eyes sc-eyes-happy"><path d="M33.2 29.2 q2.6 -3.1 5.2 0" fill="none" stroke="#f5f3ef" strokeWidth="1.25" strokeLinecap="round" /><path d="M42.2 29.2 q2.6 -3.1 5.2 0" fill="none" stroke="#f5f3ef" strokeWidth="1.25" strokeLinecap="round" /></g>
        </g>
        <g className="sc-mouth"><path d="M37 34.6 h7" stroke="#d5d2cc" strokeWidth="1.15" strokeLinecap="round" /></g>
        <g className="sc-antenna"><path d="M40 16 V7.5" stroke="#bdbab4" strokeWidth="1.35" /><circle cx="40" cy="6" r="1.8" fill="#f5f3ef" /></g>
      </g>
    </g>
  </svg>;
}
