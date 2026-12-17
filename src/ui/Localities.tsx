import { useId, useState, type Dispatch, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronRight, LocateFixed, MapPin, Search, ScanLine, Ticket, View } from 'lucide-react';
import { findSeat, INVENTORY, TOTAL_SEATS, type Seat } from '../data/inventory.ts';
import { SECTORS, SECTOR_BY_ID, type Sector, type SectorId } from '../model/layout.ts';
import type { Action, ExperienceState } from './selection.ts';
import { SeatPlan } from './SeatPlan.tsx';
import { distanceToField, SeatComparison } from './SeatComparison.tsx';

const count = new Intl.NumberFormat('es-CL');
const money = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' });

function revealViewer() {
  if (window.matchMedia('(max-width: 830px)').matches) {
    document.getElementById('explorador')?.scrollIntoView({ block: 'start' });
  }
}

function Lookup({ onSeat }: { onSeat: (seat: Seat) => void }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const seat = findSeat(String(new FormData(event.currentTarget).get('code') ?? ''));
    if (!seat) { setError('No encontramos esa localidad. Revisa el código.'); return; }
    setError('');
    setOpen(false);
    onSeat(seat);
  }
  return <div className="lookup">
    <button className="lookup-open" aria-expanded={open} onClick={() => { setOpen(!open); setError(''); }}><Search size={16} />Buscar por código</button>
    {open && <form onSubmit={submit}>
      <label htmlFor="seat-code">Código de localidad</label>
      <div><input id="seat-code" name="code" placeholder="Ej. MQ-04-010" autoFocus required /><button type="submit" aria-label="Buscar localidad"><ArrowRight size={18} /></button></div>
      {error && <p role="alert">{error}</p>}
    </form>}
  </div>;
}

function RowPicker({ sector, seat, onSeat }: { sector: Sector; seat: Seat | null; onSeat: (seat: Seat) => void }) {
  const [row, setRow] = useState(seat?.row ?? 1);
  const [block, setBlock] = useState<number | null>(null);
  const rowId = useId(), blockId = useId();
  const rowSeats = INVENTORY.get(sector.id)!.filter(seat => seat.row === row);
  const blocks = [...new Set(rowSeats.map(seat => seat.block))];
  const seats = block === null ? rowSeats : rowSeats.filter(seat => seat.block === block);
  return <>
    <div className="location-filters">
      <div><label htmlFor={rowId}>Fila</label>
        <select id={rowId} value={row} onChange={event => {
          setRow(Number(event.target.value));
          setBlock(null);
        }}>
          {Array.from({ length: sector.rows }, (_, i) => <option key={i + 1} value={i + 1}>Fila {i + 1}</option>)}
        </select>
      </div>
      <div><label htmlFor={blockId}>Bloque</label>
        <select id={blockId} value={block ?? ''} onChange={event => setBlock(event.target.value === '' ? null : Number(event.target.value))}>
          <option value="">Todos</option>
          {blocks.map(id => <option key={id} value={id}>Bloque {id + 1}</option>)}
        </select>
      </div>
    </div>
    <div className="seat-grid" role="group" aria-label={'Localidades de la fila ' + row}>
      {seats.map(entry => (
        <button key={entry.id} className={entry.available ? '' : 'busy'} aria-pressed={seat?.id === entry.id}
          aria-label={'Asiento ' + entry.number + ', ' + (entry.available ? 'disponible' : 'no disponible')}
          title={entry.id} onClick={() => onSeat(entry)}>{entry.number}</button>
      ))}
    </div>
    <div className="seat-legend"><span><i /> Disponible</span><span><i /> Seleccionado</span><span><i /> No disponible</span></div>
  </>;
}

function TicketBox({ seat, state, dispatch }: { seat: Seat; state: ExperienceState; dispatch: Dispatch<Action> }) {
  return <div className="ticket">
    <div className="ticket-head"><Ticket size={18} /><strong>{seat.id}</strong><span>{seat.available ? 'Disponible' : 'No disponible'}</span></div>
    <dl>
      <div><dt>Fila</dt><dd>{seat.row}</dd></div><div><dt>Asiento</dt><dd>{seat.number}</dd></div>
      <div><dt>Precio simulado</dt><dd>{money.format(seat.price)}</dd></div>
    </dl>
    <p><LocateFixed size={13} /> Aprox. {Math.round(distanceToField(seat.position))} m hasta el borde de cancha</p>
    <button className="primary" onClick={() => {
      dispatch({ type: 'view', view: state.view === 'seat' ? 'location' : 'seat' });
      revealViewer();
    }}>{state.view === 'seat' ? <MapPin size={16} /> : <View size={17} />}{state.view === 'seat' ? 'Ver ubicación' : 'Ver desde mi butaca'}</button>
    {state.confirmed
      ? <p className="confirmed" role="status"><Check size={17} />Selección de demostración confirmada</p>
      : <button className="confirm" disabled={!seat.available} onClick={() => dispatch({ type: 'confirm' })}>Confirmar selección</button>}
  </div>;
}

export function Localities({ state, dispatch }: { state: ExperienceState; dispatch: Dispatch<Action> }) {
  const sector = state.sector ? SECTOR_BY_ID.get(state.sector) : undefined;
  const select = (seat: Seat) => dispatch({ type: 'seat', seat });
  const chooseSector = (id: SectorId) => dispatch({ type: 'sector', id });
  return <aside className="localities" id="localidades" tabIndex={-1} aria-labelledby="section-title">
    <div className="panel-top">
      {sector
        ? <button className="back" onClick={() => dispatch({ type: 'clear' })}><ArrowLeft size={15} />Todos los sectores</button>
        : <div className="panel-heading"><ScanLine size={19} />Selección de localidades</div>}
      <h2 id="section-title">{sector?.name ?? 'Elige tu sector'}</h2>
      <p>{sector ? sector.description : count.format(TOTAL_SEATS) + ' localidades de demostración'}</p>
      {sector && <p className="sector-meta">{count.format(INVENTORY.get(sector.id)!.length)} localidades · {money.format(sector.price)}</p>}
    </div>
    <div className="panel-content">
      <SeatPlan selected={state.sector} track={state.track} choose={chooseSector} />
      {sector ? <>
        {state.seat && <TicketBox seat={state.seat} state={state} dispatch={dispatch} />}
        {state.view === 'seat' && state.seat && state.previousPerspective && (
          <SeatComparison current={state.seat} previous={state.previousPerspective} onCompare={() => {
            dispatch({ type: 'compare' });
            revealViewer();
          }} />
        )}
        <RowPicker key={sector.id + ':' + (state.seat?.row ?? 1)} sector={sector} seat={state.seat} onSeat={select} />
      </> : <div className="sector-list">
        {SECTORS.map((sector, i) => <button key={sector.id} className="sector-item" onClick={() => chooseSector(sector.id)}>
          <span className={'sector-symbol tone-' + i} aria-hidden="true">{sector.code}</span>
          <span><strong>{sector.name}</strong><small>{sector.side} · {sector.kind}</small></span>
          <ChevronRight size={17} className="sector-arrow" />
        </button>)}
      </div>}
    </div>
    <div className="panel-foot">
      <Lookup onSeat={select} />
      <p>Localidades, disponibilidad y precios de demostración. El sector de memoria de Galería Norte queda fuera de la selección.</p>
    </div>
  </aside>;
}
