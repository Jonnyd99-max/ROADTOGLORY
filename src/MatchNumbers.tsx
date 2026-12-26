import type { Fixture } from './engine';
import { possession, matchAnalysis } from './matchModel';
import { goalRecords } from './match';

function Momentum({ fixture: f }: { fixture: Fixture }) {
  const goals = goalRecords(f).filter(g => g.minute > 0);
  const segments = [0, 1, 2, 3, 4, 5].map(i => {
    const from = i * 15, to = from + 15;
    return {
      home: goals.filter(g => g.teamId === f.home && g.minute > from && g.minute <= to).length,
      away: goals.filter(g => g.teamId === f.away && g.minute > from && g.minute <= to).length,
    };
  });
  const max = Math.max(1, ...segments.map(s => Math.max(s.home, s.away)));
  return (
    <div className="momentum" aria-label="Goal momentum by 15-minute spell">
      <h4>Goal momentum</h4>
      <div className="momentum-track">
        {segments.map((s, i) => (
          <div className="momentum-seg" key={i} title={`${i * 15}–${i * 15 + 15}′`}>
            <i className="m-home" style={{ height: `${6 + (s.home / max) * 20}px`, opacity: s.home ? 1 : 0.18 }} />
            <i className="m-away" style={{ height: `${6 + (s.away / max) * 20}px`, opacity: s.away ? 1 : 0.18 }} />
          </div>
        ))}
      </div>
      <div className="momentum-labels"><span>0′</span><span>45′</span><span>90′</span></div>
    </div>
  );
}

export function MatchNumbers({ fixture: f, live = false }: { fixture: Fixture; live?: boolean }) {
  const s = f.matchStats;
  if (!s) return <p className="muted">{live ? 'Statistics will appear when play starts or resumes.' : 'Detailed match statistics begin with version 0.7.0; older results are preserved.'}</p>;
  const share = possession(s);
  const rows: [string, string | number, string | number, number, number][] = [
    ['Possession', share[0] + '%', share[1] + '%', share[0], share[1]],
    ['Shots', s.shots[0], s.shots[1], s.shots[0], s.shots[1]],
    ['On target', s.onTarget[0], s.onTarget[1], s.onTarget[0], s.onTarget[1]],
    ['Saves', s.saves[0], s.saves[1], s.saves[0], s.saves[1]],
    ['Chances created', s.chances[0], s.chances[1], s.chances[0], s.chances[1]],
    ['Big chances', s.bigChances[0], s.bigChances[1], s.bigChances[0], s.bigChances[1]],
    ['Expected goals (xG)', s.xG[0].toFixed(2), s.xG[1].toFixed(2), s.xG[0], s.xG[1]],
  ];
  return (
    <section className="match-numbers" aria-label="Match statistics">
      <h3>{live ? 'Match statistics' : 'The match in numbers'}</h3>
      <div className="match-number-row match-number-header"><b>HOME</b><span>{s.toMinute} minutes</span><b>AWAY</b></div>
      {rows.map(([label, a, b, av, bv]) => {
        const total = av + bv;
        const homePct = total > 0 ? (av / total) * 100 : 50;
        return (
          <div className="match-number-row" key={label}>
            <b>{a}</b><span>{label}</span><b>{b}</b>
            <div className="stat-bar" aria-hidden="true">
              <i style={{ width: `${homePct}%` }} />
              <i className="away" style={{ width: `${100 - homePct}%` }} />
            </div>
          </div>
        );
      })}
      <Momentum fixture={f} />
      <p className="muted">xG measures the quality of shooting chances. Saves and shots come from simulated play; penalty shootouts are excluded.{s.fromMinute > 0 ? ` Statistics cover minutes ${s.fromMinute + 1}–${s.toMinute} only.` : ''}</p>
      {!live && <details open><summary>Why this result?</summary><ul>{matchAnalysis(f).map((n, i) => <li key={i}>{n}</li>)}</ul></details>}
    </section>
  );
}
