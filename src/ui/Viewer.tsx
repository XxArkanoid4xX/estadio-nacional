import { useEffect, useMemo, useRef, useState, type Dispatch } from 'react';
import { Box, Compass, Expand, Layers3, Minus, Moon, Plus, RotateCcw, Sun, View } from 'lucide-react';
import type { mountStadium } from '../view/engine.ts';
import { SECTORS, SECTOR_BY_ID } from '../model/layout.ts';
import type { ViewMode } from '../view/poses.ts';
import type { Action, ExperienceState } from './selection.ts';
import { currentMatchTime, readSun, type MatchTime, type SolarReading } from '../model/solar.ts';
import { SolarControls } from './SolarControls.tsx';

const labels: Record<ViewMode, string> = {
  overview: 'Vista general', aerial: 'Vista aérea', sector: 'Vista de tribuna', location: 'Localidad en el plano', seat: 'Vista desde tu butaca',
};

export function Viewer({ state, dispatch }: { state: ExperienceState; dispatch: Dispatch<Action> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLElement>(null);
  const current = useRef(state);
  const engine = useRef<ReturnType<typeof mountStadium> | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const [retry, setRetry] = useState(0);
  const [markers, setMarkers] = useState(false);
  const [clock, setClock] = useState<MatchTime | null>(null);
  const sun = useMemo(() => clock ? readSun(clock) : null, [clock]);
  const [sample, setSample] = useState<{ sun: SolarReading; seat: string; exposure?: string }>();
  useEffect(() => {
    if (status !== 'ready') return;
    const request = requestAnimationFrame(() => {
      const exposure = engine.current?.setSolar(sun ?? undefined, state.seat);
      if (sun && state.seat) setSample({ sun, seat: state.seat.id, exposure });
    });
    return () => cancelAnimationFrame(request);
  }, [status, state.seat, sun]);
  const canLabel = state.view === 'overview' || state.view === 'aerial';

  useEffect(() => { current.current = state; engine.current?.update(state); }, [state]);
  useEffect(() => {
    let active = true;
    const element = canvas.current!;
    import('../view/engine.ts').then(({ mountStadium }) => {
      if (!active) return;
      engine.current = mountStadium(element, {
        onSector: id => dispatch({ type: 'sector', id }),
        onSeat: seat => dispatch({ type: 'seat', seat }),
        onContextLost: () => setStatus('unavailable'),
      }, current.current);
      setStatus('ready');
    }).catch(error => {
      if (!active) return;
      setStatus('unavailable');
      console.warn('El visor 3D no se pudo inicializar.', error);
    });
    return () => { active = false; engine.current?.dispose(); engine.current = null; };
  }, [dispatch, retry]);

  function go(view: ViewMode) { dispatch({ type: 'view', view }); }

  return <section className="viewer" id="explorador" ref={stage} aria-label="Visor 3D del Coliseo Central" data-mode={state.view} data-light={sun ? (sun.altitude < -4 ? 'night' : 'day') : state.lighting}>
    <div className="stage" data-render={status}>
      <canvas ref={canvas} tabIndex={status === 'ready' ? 0 : -1} aria-label="Modelo del Estadio Nacional. Arrastra para girar o usa las flechas. Pellizca o usa la rueda para acercar." />
      <div data-marker-layer className="markers" hidden={!markers || !canLabel}>
        {SECTORS.map(sector => <button key={sector.id} data-sector-marker={sector.id} onClick={() => dispatch({ type: 'sector', id: sector.id })}>{sector.name}</button>)}
      </div>
      {status !== 'ready' && <div className="stage-message" role="status">
        <Box size={28} />
        {status === 'loading' ? <p>Cargando el Coliseo Central…</p> : <>
          <p>No se pudo iniciar el visor 3D.</p>
          <button onClick={() => { setStatus('loading'); setRetry(retry + 1); }}>Volver a intentar</button>
        </>}
      </div>}
    </div>
    <div className="stage-top">
      <div className="mode-chip"><i />{labels[state.view]}</div>
      <div className="scene-light" aria-label="Iluminación del recinto">
        <button aria-label="Iluminación diurna" title="Día" aria-pressed={!clock && state.lighting === 'day'} onClick={() => { setClock(null); dispatch({ type: 'light', mode: 'day' }); }}><Sun size={17} /></button>
        <button aria-label="Iluminación nocturna" title="Noche" aria-pressed={!clock && state.lighting === 'night'} onClick={() => { setClock(null); dispatch({ type: 'light', mode: 'night' }); }}><Moon size={16} /></button>
      </div>
    </div>
    <SolarControls clock={clock} reading={sun} change={setClock} current={currentMatchTime} seatCode={state.seat?.id}
      exposure={sample?.sun === sun && sample?.seat === state.seat?.id ? sample?.exposure : undefined} />
    {state.view === 'seat' && state.seat && <div className="perspective-chip"><View size={14} />{SECTOR_BY_ID.get(state.seat.sector)?.name} · Fila {state.seat.row} · Asiento {state.seat.number}</div>}
    <div className="viewer-tools" aria-label="Cámara">
      <button aria-label="Acercar" title="Acercar" disabled={status !== 'ready'} onClick={() => engine.current?.zoom(.82)}><Plus size={18} /></button>
      <button aria-label="Alejar" title="Alejar" disabled={status !== 'ready'} onClick={() => engine.current?.zoom(1.22)}><Minus size={18} /></button>
      <button aria-label="Restablecer cámara" title="Restablecer" onClick={() => go('overview')}><RotateCcw size={16} /></button>
      <button aria-label="Etiquetas de los sectores" title="Etiquetas de los sectores" disabled={!canLabel} aria-pressed={canLabel && markers} onClick={() => setMarkers(!markers)}><Layers3 size={16} /></button>
      <button aria-label="Pantalla completa" title="Pantalla completa" hidden={!document.fullscreenEnabled} onClick={() => {
        if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
        else void stage.current?.requestFullscreen().catch(() => {});
      }}><Expand size={16} /></button>
    </div>
    <div className="stage-bottom">
      <div className="view-tabs" aria-label="Vistas">
        <button onClick={() => go('overview')} aria-pressed={state.view === 'overview'}><Box size={15} />General</button>
        <button onClick={() => go('aerial')} aria-pressed={state.view === 'aerial'}><Compass size={15} />Aérea</button>
        {state.sector && state.view !== 'seat' && <button onClick={() => go('sector')} aria-pressed={state.view === 'sector'}>Sector</button>}
        {state.view === 'seat' && <button onClick={() => go('location')}>Volver a la butaca</button>}
      </div>
      <span>{state.view === 'seat' ? 'Arrastra para mirar alrededor' : 'Arrastra para girar · pellizca o usa la rueda'}</span>
    </div>
    <div className="track-control">
      <label htmlFor="track-look">Pista atlética</label>
      <select id="track-look" value={state.track} onChange={event => dispatch({ type: 'track', mode: event.target.value === 'red' ? 'red' : 'blue' })}>
        <option value="blue">Azul histórica</option>
        <option value="red">Roja · desde Santiago 2023</option>
      </select>
    </div>
  </section>;
}
