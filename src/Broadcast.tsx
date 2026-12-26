import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Career, Player } from './engine';
import { positionLabel } from './engine';

/** Animated count-up for headline numbers (cash, fans, attendance). */
export function CountUp({ value, format }: { value: number; format?: (n: number) => string }) {
  const [shown, setShown] = useState(value);
  const prev = useRef(value);
  useEffect(() => {
    const from = prev.current;
    prev.current = value;
    if (from === value || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(value);
      return;
    }
    const start = performance.now();
    const dur = 650;
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - k, 3);
      setShown(Math.round(from + (value - from) * eased));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{format ? format(shown) : shown.toLocaleString('en-GB')}</>;
}

const skinTones = ['#f2c9a0', '#e0ac7e', '#c68863', '#9c6644', '#7a4a2b', '#5c3a21'];
const hairTones = ['#1c1c22', '#3a2a1a', '#6b4a2a', '#a67c44', '#d9c08a', '#8a8f98'];
function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

/** Generated player avatar silhouette — deterministic per player, no external assets. */
export function PlayerAvatar({ player, size = 44 }: { player: Player; size?: number }) {
  const h = hash(player.id + player.name);
  const skin = skinTones[h % skinTones.length];
  const hair = hairTones[(h >> 3) % hairTones.length];
  const style = h % 3;
  return (
    <svg className={`player-avatar pos-${player.position}`} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="12" className="avatar-bg" />
      <path d="M8 64c2-13 12-19 24-19s22 6 24 19Z" className="avatar-shirt" />
      <path d="M26 46h12l-6 8Z" fill="#ffffff22" />
      <circle cx="32" cy="28" r="13" fill={skin} />
      {style === 0 && <path d="M19 27a13 13 0 0 1 26 0l-2-8a13 10 0 0 0-22 0Z" fill={hair} />}
      {style === 1 && <path d="M19 30a13 13 0 0 1 26-2c-4-6-9-8-13-8s-9 3-13 10Z" fill={hair} />}
      {style === 2 && <path d="M20 24a12 11 0 0 1 24 0c-6-3-18-3-24 0Z" fill={hair} />}
    </svg>
  );
}

/** Rating badge + avatar + position framing for player cards. */
export function PlayerCardHead({ player }: { player: Player }) {
  return (
    <div className={`player-card-head pos-${player.position}`}>
      <PlayerAvatar player={player} size={56} />
      <div className="player-card-id">
        <span className={`position position-${player.position}`}>{positionLabel(player.position)}</span>
        <h3>{player.name}</h3>
      </div>
      <div className="rating-badge" aria-label={`Ability ${player.ability}`}>
        <b>{player.ability}</b>
        <small>OVR</small>
      </div>
    </div>
  );
}

/** Last-five form chips (W/D/L) from played fixtures. */
export function FormChips({ career: g }: { career: Career }) {
  const played = g.fixtures
    .filter(f => f.score && (f.home === 0 || f.away === 0))
    .slice(-5);
  if (!played.length) return <span className="form-chips"><small className="muted">No matches yet</small></span>;
  return (
    <span className="form-chips" aria-label="Recent form">
      {played.map((f, i) => {
        const us = f.home === 0 ? f.score![0] : f.score![1];
        const them = f.home === 0 ? f.score![1] : f.score![0];
        const r = us > them ? 'W' : us < them ? 'L' : 'D';
        return <i key={i} className={`form-chip form-${r}`}>{r}</i>;
      })}
    </span>
  );
}

export function buzz(pattern: number | number[] = 60) {
  try {
    if (localStorage.getItem('jd-sound-muted') === '1') return;
    navigator.vibrate?.(pattern);
  } catch { /* haptics are optional */ }
}

const confettiColours = ['#ffcf3f', '#ff4d6d', '#37d67a', '#38b6ff', '#ffffff', '#ff8a3d'];

/** Full-screen GOAL takeover with lightweight CSS confetti. */
export function GoalTakeover({ scorer, assist, minute, scoreLine, ours, onClose }: {
  scorer: string; assist?: string; minute: number; scoreLine: string; ours: boolean; onClose: () => void;
}) {
  useEffect(() => {
    buzz(ours ? [70, 40, 120] : 40);
    const t = setTimeout(onClose, 3400);
    return () => clearTimeout(t);
  }, [onClose, ours]);
  const pieces = Array.from({ length: 42 }, (_, i) => i);
  return createPortal(
    <div className={`goal-takeover ${ours ? 'ours' : 'theirs'}`} role="alert" onClick={onClose}>
      <div className="confetti" aria-hidden="true">
        {pieces.map(i => (
          <i key={i} style={{
            left: `${(i * 37) % 100}%`,
            background: confettiColours[i % confettiColours.length],
            animationDelay: `${(i % 14) * 0.09}s`,
            animationDuration: `${2.1 + (i % 5) * 0.35}s`,
          }} />
        ))}
      </div>
      <p className="goal-takeover-kicker">{minute}′ · {ours ? 'GOAL FOR YOUR CLUB' : 'GOAL CONCEDED'}</p>
      <h2 className="goal-takeover-word">GOAL!</h2>
      <div className="goal-scorer-card">
        <b>{scorer}</b>
        {assist && <small>Assist: {assist}</small>}
        <span>{scoreLine}</span>
      </div>
      <small className="goal-takeover-hint">Tap to continue</small>
    </div>, document.body
  );
}
