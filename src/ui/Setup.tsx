import type { GameDef, OptionDef, Opts } from '../core/types';
import { GROUPS } from '../core/types';
import { GAMES } from '../games';
import { TIER_LABEL, type Tier } from '../data/players';

export function defaultOpts(g: GameDef): Opts {
  return Object.fromEntries(g.options.map((o) => [o.key, o.default]));
}

function OptionRow({ o, value, set }: { o: OptionDef; value: any; set: (v: any) => void }) {
  if (o.type === 'tiers') {
    const cur: Tier[] = value ?? o.default;
    return (
      <div class="field">
        <label>{o.label}</label>
        <div class="seg">
          {([1, 2, 3] as Tier[]).map((t) => (
            <button type="button" aria-pressed={cur.includes(t)} onClick={() => {
              const next = cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t].sort();
              set(next.length ? next : cur);
            }}>{TIER_LABEL[t]}</button>
          ))}
        </div>
        <span class="small muted">Puedes mezclar niveles.</span>
      </div>
    );
  }
  if (o.type === 'select') {
    return (
      <div class="field">
        <label>{o.label}</label>
        <div class="seg">
          {o.choices.map((c) => <button type="button" aria-pressed={(value ?? o.default) === c.v} onClick={() => set(c.v)}>{c.label}</button>)}
        </div>
      </div>
    );
  }
  if (o.type === 'number') {
    const v = value ?? o.default;
    const st = o.step ?? 1;
    return (
      <div class="field">
        <label>{o.label}</label>
        <div class="stepper">
          <button type="button" aria-label="Menos" onClick={() => set(Math.max(o.min, v - st))}>−</button>
          <b>{v}</b>{o.unit && <span>{o.unit}</span>}
          <button type="button" aria-label="Más" onClick={() => set(Math.min(o.max, v + st))}>+</button>
        </div>
      </div>
    );
  }
  return (
    <div class="field">
      <label class="row" style={{ color: 'var(--tiza)', cursor: 'pointer' }}>
        <input type="checkbox" checked={value ?? o.default} onChange={(e) => set((e.target as HTMLInputElement).checked)} style={{ width: '22px', height: '22px' }} />
        {o.label}
      </label>
    </div>
  );
}

export function OptionsForm({ game, opts, setOpts }: { game: GameDef; opts: Opts; setOpts: (o: Opts) => void }) {
  if (!game.options.length) return null;
  return (
    <div>
      {game.options.map((o) => <OptionRow o={o} value={opts[o.key]} set={(v) => setOpts({ ...opts, [o.key]: v })} />)}
    </div>
  );
}

export function GamePicker({ value, onPick }: { value: string | null; onPick: (id: string) => void }) {
  return (
    <div class="stack">
      {GROUPS.map((gr) => {
        const list = GAMES.filter((g) => g.group === gr.id);
        if (!list.length) return null;
        return (
          <div>
            <p class="small muted" style={{ marginBottom: '6px' }}>{gr.name}</p>
            <div class="seg">
              {list.map((g) => <button type="button" aria-pressed={value === g.id} onClick={() => onPick(g.id)}>{g.name}</button>)}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function Rules({ game }: { game: GameDef }) {
  return (
    <details class="panel">
      <summary style={{ cursor: 'pointer', fontWeight: 700 }}>Cómo se juega {game.name}</summary>
      <ol style={{ margin: '10px 0 0', paddingLeft: '20px' }}>
        {game.rules.map((r) => <li style={{ marginBottom: '6px' }}>{r}</li>)}
      </ol>
      <p class="small muted" style={{ marginTop: '8px' }}>De {game.min} a {game.max} jugadores.</p>
    </details>
  );
}
