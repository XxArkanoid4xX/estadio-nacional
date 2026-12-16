import assert from 'node:assert/strict';
import test from 'node:test';
import { INVENTORY, findSeat, SEATS_BY_ID, TOTAL_SEATS } from '../src/data/inventory.ts';
import { COVERED_FROM, FIELD, MARQUESINA, MEMORY, MEMORY_ROWS, outline, ROW_DEPTH, rowBlocks, rowDepth, rowHeight, SECTORS, TRACK } from '../src/model/layout.ts';
import { trackLoop } from '../src/model/track.ts';
import { changeSelection, initialSelection } from '../src/ui/selection.ts';
import { seatPose, viewPose } from '../src/view/poses.ts';

test('cancha y ocho carriles con dos rectas y curvas continuas dentro del óvalo', () => {
  assert.deepEqual(FIELD, { width: 68, length: 105 });
  assert.equal(TRACK.lanes, 8);
  assert.ok(Math.abs(2 * TRACK.straight + 2 * Math.PI * (TRACK.inside + .30) - 400) < .1);
  const outer = TRACK.inside + TRACK.lane * TRACK.lanes;
  const loop = trackLoop(outer);
  assert.equal(loop.length, 162);
  const measure = loop.map(([x,,z], i) => Math.hypot(x - loop[(i + 1) % loop.length][0], z - loop[(i + 1) % loop.length][2]));
  assert.equal(measure.filter(length => Math.abs(length - TRACK.straight) < .001).length, 2);
  for (const [x,,z] of loop) {
    const angle = Math.asin(z / 98);
    const edge = outline(Math.sign(x) < 0 ? 180 - angle * 180 / Math.PI : angle * 180 / Math.PI, 0, 0);
    assert.ok(Math.abs(edge[0]) > Math.abs(x));
  }
});

test('la numeración es única y los asientos tienen separación y altura de escalón', () => {
  assert.equal(SEATS_BY_ID.size, TOTAL_SEATS);
  assert.ok(TOTAL_SEATS > 27000);
  for (const sector of SECTORS) {
    const seats = INVENTORY.get(sector.id)!;
    const rows = Array.from({ length: sector.rows }, (_, i) => seats.filter(seat => seat.row === i + 1));
    assert.ok(seats.some(seat => seat.available) && seats.some(seat => !seat.available));
    for (const [row, sequence] of rows.entries()) {
      const indices = rowBlocks(sector, row);
      const level = row + sector.first;
      sequence.forEach((seat, i) => {
        assert.equal(seat.number, i + 1);
        assert.equal(seat.price, sector.price);
        const [from, to] = indices[seat.block];
        assert.ok(seat.angle > from && seat.angle < to);
        assert.deepEqual(seat.position, outline(seat.angle, rowDepth(level) + ROW_DEPTH * .65, rowHeight(level)));
        if (i && sequence[i - 1].block === seat.block) {
          const a = sequence[i - 1].position, b = seat.position;
          assert.ok(Math.hypot(a[0] - b[0], a[2] - b[2]) >= .60);
        }
      });
    }
  }
});

test('las graderías de memoria y la marquesina se excluyen del inventario que las rodea', () => {
  const north = INVENTORY.get('norte')!;
  assert.ok(north.every(seat => seat.row > MEMORY_ROWS || seat.angle < MEMORY[0] || seat.angle > MEMORY[1]));
  const pacific = INVENTORY.get('pacifico')!;
  assert.ok(pacific.every(seat => seat.row <= COVERED_FROM || seat.angle < MARQUESINA[0] || seat.angle > MARQUESINA[1]));
  assert.ok(INVENTORY.get('marquesina')!.every(seat => seat.angle > MARQUESINA[0] && seat.angle < MARQUESINA[1]));
});

test('cada butaca produce su propia cámara y el buscador identifica su código completo', () => {
  const west = findSeat(' mq 4 10 ')!, east = findSeat('AN-04-010')!;
  assert.equal(west.id, 'MQ-04-010');
  assert.equal(east.sector, 'andes');
  assert.equal(findSeat('mq 4'), undefined);
  assert.equal(findSeat('mq 99 10'), undefined);
  assert.ok(Math.abs(seatPose(west).position[1] - west.position[1] - 1.17) < 1e-9);
  assert.notDeepEqual(seatPose(west).position, seatPose(findSeat('MQ-04-011')!).position);
  assert.notDeepEqual(seatPose(west).position, seatPose(east).position);
  const aerial = viewPose('aerial', 1.6, null, null);
  assert.ok(viewPose('aerial', .7, null, null).position[1] > aerial.position[1]);
  assert.ok(aerial.position[2] > aerial.target[2], 'la cabecera norte queda arriba');
  const height = (aerial.position[1] - 20) * Math.tan(43 * Math.PI / 360);
  assert.ok(height > 150, 'los extremos del Coliseo caben en la vista aérea');
});

test('el comparador registra perspectivas visitadas y conserva la pista y la iluminación', () => {
  const first = findSeat('AN-04-010')!, second = findSeat('MQ-04-010')!;
  let state = changeSelection(initialSelection, { type: 'seat', seat: first });
  state = changeSelection(state, { type: 'view', view: 'seat' });
  state = changeSelection(state, { type: 'seat', seat: second });
  assert.equal(state.lastPerspective, first);
  assert.equal(state.previousPerspective, null);
  assert.equal(changeSelection(state, { type: 'compare' }), state);
  state = changeSelection(state, { type: 'view', view: 'seat' });
  state = changeSelection(state, { type: 'light', mode: 'night' });
  state = changeSelection(state, { type: 'track', mode: 'red' });
  const compared = changeSelection(state, { type: 'compare' });
  assert.equal(compared.seat, first);
  assert.equal(compared.sector, first.sector);
  assert.equal(compared.view, 'seat');
  assert.equal(compared.previousPerspective, second);
  assert.equal(compared.lighting, 'night');
  assert.equal(compared.track, 'red');
  assert.equal(compared.confirmed, false);
  const back = changeSelection(compared, { type: 'compare' });
  assert.equal(back.seat, second);
  assert.ok(back.revision > compared.revision);
});

test('los controles de escena y cámara conservan la localidad y la confirmación respeta el estado', () => {
  const seat = INVENTORY.get('marquesina')!.find(entry => entry.available)!;
  const chosen = changeSelection(initialSelection, { type: 'seat', seat });
  const red = changeSelection(chosen, { type: 'track', mode: 'red' });
  const night = changeSelection(red, { type: 'light', mode: 'night' });
  const perspective = changeSelection(night, { type: 'view', view: 'seat' });
  assert.equal(perspective.seat, seat);
  assert.equal(perspective.track, 'red');
  assert.equal(perspective.lighting, 'night');
  assert.equal(changeSelection(perspective, { type: 'confirm' }).confirmed, true);
  const reserved = INVENTORY.get('sur')!.find(entry => !entry.available)!;
  assert.equal(changeSelection(changeSelection(perspective, { type: 'seat', seat: reserved }), { type: 'confirm' }).confirmed, false);
  assert.equal(changeSelection(perspective, { type: 'view', view: 'overview' }).seat, seat);
});
