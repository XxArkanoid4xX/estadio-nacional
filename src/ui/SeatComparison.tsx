import type { Seat } from '../data/inventory.ts';
import { FIELD, SECTOR_BY_ID } from '../model/layout.ts';
import { seatPose } from '../view/poses.ts';

const measure = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 1 });

export function distanceToField([x, , z]: Seat['position']) {
  return Math.hypot(
    Math.max(0, Math.abs(x) - FIELD.width / 2),
    Math.max(0, Math.abs(z) - FIELD.length / 2),
  );
}

export function SeatComparison({ current, previous, onCompare }: {
  current: Seat;
  previous: Seat;
  onCompare: () => void;
}) {
  return <section className="seat-comparison" aria-label="Comparar perspectivas">
    <h3>Comparar perspectivas</h3>
    <div>
      {[current, previous].map(seat => {
        const active = seat.id === current.id;
        const eye = seatPose(seat).position;
        return <button key={seat.id} type="button" aria-label={'Ver perspectiva ' + seat.id}
          aria-pressed={active} onClick={() => { if (!active) onCompare(); }}>
          <strong>{SECTOR_BY_ID.get(seat.sector)?.name} <span>{seat.id}</span></strong>
          <span>Altura est. {measure.format(eye[1])} m</span>
          <span>A la cancha ≈ {measure.format(distanceToField(eye))} m</span>
        </button>;
      })}
    </div>
  </section>;
}
