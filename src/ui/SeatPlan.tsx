import { COVERED_FROM, FIELD, LEVELS, MEMORY, MEMORY_ROWS, outline, RIM, rowDepth, ROW_DEPTH,
  SECTORS, sectorArcs, TRACK, type Arc, type SectorId } from '../model/layout.ts';
import type { TrackMode } from '../model/track.ts';

const width = FIELD.width / 2, length = FIELD.length / 2;
const bounds = { width: 212, length: 272 };
const positions: Record<SectorId, readonly [number, number]> = {
  pacifico: [-50, 0], marquesina: [-86, 0], andes: [75, 0], norte: [0, -115], sur: [0, 115],
};

function band(arc: Arc, front: number, back: number) {
  const edge = (depth: number, direction: number) =>
    Array.from({ length: 25 }, (_, i) => {
      const t = direction === 1 ? i / 24 : 1 - i / 24;
      const [x, , z] = outline(arc[0] + (arc[1] - arc[0]) * t, depth, 0);
      return `${x.toFixed(1)} ${z.toFixed(1)}`;
    });
  return `M ${[...edge(front, 1), ...edge(back, -1)].join(' L ')} Z`;
}

const shapes = SECTORS.map(sector => {
  const breakpoints = [sector.first];
  if (sector.id === 'norte') breakpoints.push(MEMORY_ROWS);
  if (sector.id === 'pacifico') breakpoints.push(COVERED_FROM);
  breakpoints.push(LEVELS);
  return { sector, path: breakpoints.slice(0, -1).map((level, i) => {
    const next = breakpoints[i + 1];
    const back = next === LEVELS ? RIM : rowDepth(next);
    return sectorArcs(sector, level).map(arc => band(arc, rowDepth(level), back)).join(' ');
  }).join(' ') };
});

function trackPath(radius: number) {
  const s = TRACK.straight / 2;
  return `M ${-radius} ${-s} A ${radius} ${radius} 0 0 1 ${radius} ${-s} V ${s} A ${radius} ${radius} 0 0 1 ${-radius} ${s} Z`;
}

export function SeatPlan({ selected, track, choose }: {
  selected: SectorId | null;
  track: TrackMode;
  choose: (sector: SectorId) => void;
}) {
  return <div className="plan">
    <div className="plan-map" role="group" aria-label="Plano de los cinco sectores" data-track={track}>
      <svg viewBox={`${-bounds.width / 2} ${-bounds.length / 2} ${bounds.width} ${bounds.length}`} aria-hidden="true">
        {shapes.map(({ sector, path }) => (
          <path key={sector.id} className="plan-sector" data-active={selected === sector.id} d={path} />
        ))}
        <path className="plan-memory" d={band(MEMORY, 0, rowDepth(MEMORY_ROWS - 1) + ROW_DEPTH)} />
        <path className="plan-track" d={trackPath(TRACK.inside + TRACK.lane * TRACK.lanes)} />
        <path className="plan-lane" d={trackPath(TRACK.inside + TRACK.lane * 4)} />
        <path className="plan-infield" d={trackPath(TRACK.inside)} />
        <rect className="plan-field" x={-width} y={-length} width={FIELD.width} height={FIELD.length} />
        <path className="plan-marking" d={`M${-width} 0H${width} M-20 ${-length}v16.5h40v-16.5 M-20 ${length}v-16.5h40v16.5`} />
        <circle className="plan-marking" cx="0" cy="0" r="9.15" />
      </svg>
      {SECTORS.map(sector => {
        const [x, z] = positions[sector.id];
        return <button key={sector.id} className="plan-label" type="button"
          style={{ left: `${50 + x / bounds.width * 100}%`, top: `${50 + z / bounds.length * 100}%` }}
          aria-label={sector.name + ' en el plano'} aria-pressed={selected === sector.id}
          title={sector.name} onClick={() => choose(sector.id)}>{sector.code}</button>;
      })}
    </div>
    <a className="plan-note" href="#patrimonio"><span aria-hidden="true" />Graderías de la Dignidad · sitio de memoria</a>
  </div>;
}
