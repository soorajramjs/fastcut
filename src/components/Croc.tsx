// The mascot: a croc whose lower jaw is a slate and whose upper jaw is the clapper arm.
// `live` makes the jaw snap on a 3.2s loop (the hero times its script lines to it).
export default function Croc({ take = "01", live = false, className = "" }: { take?: string; live?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 340 210" className={`${live ? "croc-live" : ""} ${className}`} role="img" aria-label="Fastcut, the clapperboard croc">
      <path d="M72 166 C44 176 22 170 12 150" stroke="#3aa66b" strokeWidth="20" fill="none" strokeLinecap="round" />
      <g fill="#23784a"><circle cx="82" cy="122" r="8" /><circle cx="104" cy="116" r="8" /><circle cx="126" cy="114" r="8" /></g>
      <rect x="56" y="116" width="124" height="70" rx="34" fill="#3aa66b" />
      <circle cx="96" cy="146" r="5" fill="#2f9160" /><circle cx="118" cy="160" r="4" fill="#2f9160" /><circle cx="84" cy="164" r="3" fill="#2f9160" />
      <rect x="72" y="176" width="22" height="16" rx="7" fill="#23784a" /><rect x="138" y="176" width="22" height="16" rx="7" fill="#23784a" />
      <rect x="140" y="98" width="46" height="88" rx="20" fill="#3aa66b" />
      <rect x="156" y="128" width="168" height="58" rx="10" fill="#1d1f22" />
      <path d="M168 156 H312 M240 138 V180" stroke="#3a3d42" strokeWidth="2" />
      <text x="172" y="150" className="chalk">SCENE</text><text x="172" y="176" className="chalkb">2PM</text>
      <text x="252" y="150" className="chalk">TAKE</text><text x="252" y="176" className="chalkb">{take}</text>
      <path d="M196 128 l7 -9 l7 9z M232 128 l7 -9 l7 9z M268 128 l7 -9 l7 9z M300 128 l6 -8 l6 8z" fill="#fff" />
      <g className="jaw">
        <path d="M214 128 l7 9 l7 -9z M250 128 l7 9 l7 -9z M286 128 l7 9 l7 -9z" fill="#fff" />
        <rect x="156" y="104" width="172" height="24" rx="8" fill="#f4f1ea" />
        <path d="M180 104 l16 24 M210 104 l16 24 M240 104 l16 24 M270 104 l16 24 M300 104 l14 21" stroke="#1d1f22" strokeWidth="10" />
        <ellipse cx="316" cy="104" rx="13" ry="7" fill="#3aa66b" /><circle cx="312" cy="102" r="2" fill="#1d1f22" /><circle cx="320" cy="102" r="2" fill="#1d1f22" />
        <circle cx="172" cy="98" r="15" fill="#3aa66b" /><circle cx="201" cy="96" r="15" fill="#3aa66b" />
        <g className="blinker"><ellipse cx="174" cy="96" rx="7" ry="9" fill="#fff" /><ellipse cx="203" cy="94" rx="7" ry="9" fill="#fff" /></g>
        <circle cx="176" cy="98" r="4" fill="#121212" /><circle cx="205" cy="96" r="4" fill="#121212" />
      </g>
    </svg>
  );
}
