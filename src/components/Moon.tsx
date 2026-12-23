/** Hình mặt trăng. phase: 0 trăng non, 0.5 trăng tròn, 1 trở lại trăng non. */
export function Moon({ phase, r }: { phase: number; r: number }) {
  // Luôn chừa một viền sáng mỏng để trăng non vẫn nhìn thấy được.
  const p = Math.min(0.96, Math.max(0.04, phase));
  const k = Math.cos(2 * Math.PI * p);
  const waxing = p < 0.5;
  const outer = waxing ? 1 : 0;
  const inner = k > 0 ? 1 - outer : outer;
  const lit = `M0 ${-r}A${r} ${r} 0 0 ${outer} 0 ${r}A${Math.abs(k) * r} ${r} 0 0 ${inner} 0 ${-r}`;
  return (
    <g>
      <circle r={r} className="moon-dark" />
      <path d={lit} className="moon-lit" />
    </g>
  );
}
