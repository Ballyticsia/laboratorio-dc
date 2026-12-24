import type { Persona } from '../engine/personas';

/** Avatar de un rival: su pieza favorita sobre su color. */
export function RivalAvatar({ persona, size = 40 }: { persona: Persona; size?: number }) {
  return (
    <span className="avatar" style={{ width: size, height: size, background: persona.color }} aria-hidden>
      <img src={`pieces/w${persona.piece}.svg`} alt="" style={{ width: size * 0.72, height: size * 0.72 }} />
    </span>
  );
}

/** Tu avatar: la inicial de tu nombre. */
export function MeAvatar({ name, size = 40 }: { name: string; size?: number }) {
  const ch = (name.trim()[0] ?? 'T').toUpperCase();
  return <span className="avatar me" style={{ width: size, height: size, fontSize: size * 0.45 }} aria-hidden>{ch}</span>;
}
