import type { Seat } from '../data/inventory.ts';
import type { SectorId } from '../model/layout.ts';
import type { LightingMode } from '../model/lighting.ts';
import type { SceneState } from '../view/engine.ts';
import type { TrackMode } from '../model/track.ts';
import type { ViewMode } from '../view/poses.ts';

export interface ExperienceState extends SceneState {
  confirmed: boolean;
  lastPerspective: Seat | null;
  previousPerspective: Seat | null;
}
export const initialSelection: ExperienceState = {
  view: 'overview', sector: null, seat: null, lighting: 'day', track: 'blue', revision: 0, confirmed: false,
  lastPerspective: null, previousPerspective: null,
};

export type Action =
  | { type: 'sector'; id: SectorId }
  | { type: 'seat'; seat: Seat }
  | { type: 'view'; view: ViewMode }
  | { type: 'compare' }
  | { type: 'light'; mode: LightingMode }
  | { type: 'track'; mode: TrackMode }
  | { type: 'clear' }
  | { type: 'confirm' };

function showPerspective(state: ExperienceState, seat: Seat): ExperienceState {
  return { ...state, seat, sector: seat.sector, view: 'seat', revision: state.revision + 1,
    confirmed: state.seat?.id === seat.id && state.confirmed,
    lastPerspective: seat,
    previousPerspective: state.lastPerspective?.id === seat.id ? state.previousPerspective : state.lastPerspective,
  };
}

export function changeSelection(state: ExperienceState, action: Action): ExperienceState {
  const revision = state.revision + 1;
  switch (action.type) {
    case 'sector':
      if (state.sector === action.id) return { ...state, view: 'sector', revision };
      return { ...state, sector: action.id, seat: null, view: 'sector', revision, confirmed: false };
    case 'seat':
      return { ...state, sector: action.seat.sector, seat: action.seat, view: 'location', revision,
        confirmed: state.seat?.id === action.seat.id && state.confirmed };
    case 'compare':
      return state.view === 'seat' && state.previousPerspective
        ? showPerspective(state, state.previousPerspective)
        : state;
    case 'view':
      if (action.view === 'seat') return state.seat ? showPerspective(state, state.seat) : state;
      if (action.view === 'location' && !state.seat) return state;
      if (action.view === 'sector' && !state.sector) return state;
      return { ...state, view: action.view, revision };
    case 'light':
      return { ...state, lighting: action.mode };
    case 'track':
      return { ...state, track: action.mode };
    case 'clear':
      return { ...state, sector: null, seat: null, view: 'overview', revision, confirmed: false };
    case 'confirm':
      return state.seat?.available ? { ...state, confirmed: true } : state;
  }
}
