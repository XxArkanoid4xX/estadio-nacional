import * as T from 'three';
import type { Seat } from '../data/inventory.ts';
import { buildColiseum } from '../model/coliseum.ts';
import { buildField } from '../model/field.ts';
import { outline, rowDepth, rowHeight, SECTORS, type SectorId } from '../model/layout.ts';
import { createLighting, type LightingMode } from '../model/lighting.ts';
import { createSeating } from '../model/seating.ts';
import { buildTerraces, selectedSectorBand, sectorTargets } from '../model/terraces.ts';
import { buildTrack, type TrackMode } from '../model/track.ts';
import { createCamera } from './camera.ts';
import { seatPose, sectorCenter, type ViewMode } from './poses.ts';
import { greciaApproach } from '../model/grecia.ts';
import type { SolarReading } from '../model/solar.ts';
import { collectSolarBarriers, measureSun } from '../model/solar-exposure.ts';

export interface SceneState {
  view: ViewMode;
  lighting: LightingMode;
  track: TrackMode;
  sector: SectorId | null;
  seat: Seat | null;
  revision: number;
}

interface Callbacks {
  onSector: (sector: SectorId) => void;
  onSeat: (seat: Seat) => void;
  onContextLost: () => void;
}

export function mountStadium(canvas: HTMLCanvasElement, callbacks: Callbacks, initial: SceneState) {
  const viewport = canvas.parentElement!;
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  const scene = new T.Scene();
  const small = window.matchMedia('(pointer: coarse)').matches || viewport.clientWidth < 650;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  const seating = createSeating(), lighting = createLighting(!small);
  const track = buildTrack();
  const coliseum = buildColiseum();
  const terraces = buildTerraces();
  const grecia = greciaApproach();
  scene.add(coliseum, terraces, buildField(), track.group, seating.group, lighting.group, grecia);
  scene.updateMatrixWorld(true);
  const solarBarriers = collectSolarBarriers([coliseum, terraces, grecia]);
  let solarReading: SolarReading | undefined;
  const proxies = sectorTargets();
  const bands = new Map(SECTORS.map(sector => [sector.id, selectedSectorBand(sector)] as const));
  scene.add(...proxies, ...bands.values());
  const ring = new T.Mesh(new T.TorusGeometry(.34, .031, 7, 30), new T.MeshBasicMaterial({ color: '#ffed9b', depthTest: false }));
  ring.rotation.x = -Math.PI / 2;
  ring.renderOrder = 3;
  ring.visible = false;
  scene.add(ring);

  let state = initial, pending = 0, disposed = false, width = 0, height = 0;
  const controller = createCamera(canvas, invalidate);
  const raycaster = new T.Raycaster(), ndc = new T.Vector2();
  const projected = new T.Vector3();
  const markerLayer = viewport.querySelector<HTMLElement>('[data-marker-layer]');
  const markers = SECTORS.map(sector => ({
    point: sector.id === 'pacifico' ? outline(220, rowDepth(21), rowHeight(21)) : sectorCenter(sector.id),
    element: markerLayer?.querySelector<HTMLElement>('[data-sector-marker="' + sector.id + '"]'),
  }));

  function invalidate() {
    if (!pending && !disposed) pending = requestAnimationFrame(draw);
  }

  function draw(time: number) {
    pending = 0;
    const moving = controller.update(time);
    if (width && height) {
      renderer.render(scene, controller.camera);
      if (markerLayer && state.view !== 'seat') {
        for (const { point, element } of markers) {
          if (!element) continue;
          projected.set(point[0], point[1] + 1.2, point[2]).project(controller.camera);
          const visible = projected.z < 1 && Math.abs(projected.x) < .93 && Math.abs(projected.y) < .9;
          element.style.visibility = visible ? 'visible' : 'hidden';
          if (visible) element.style.transform = 'translate3d(' + (projected.x * .5 + .5) * width + 'px, ' + (-projected.y * .5 + .5) * height + 'px, 0) translate(-50%, -50%)';
        }
      }
    }
    if (moving) invalidate();
  }

  const resize = new ResizeObserver(() => {
    const newWidth = canvas.clientWidth, newHeight = canvas.clientHeight;
    if (!newWidth || !newHeight || (newWidth === width && newHeight === height)) return;
    const ratioChanged = !width || Math.abs(newWidth / newHeight - width / height) > .32;
    width = newWidth; height = newHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.35 : 1.7));
    renderer.setSize(width, height, false);
    controller.camera.aspect = width / height;
    controller.camera.updateProjectionMatrix();
    if (ratioChanged && state.view !== 'seat') controller.go(state.view, state.sector, state.seat, true);
    invalidate();
  });
  resize.observe(canvas);

  function setState(next: SceneState) {
    if (next.lighting !== state.lighting) {
      lighting.setMode(next.lighting, solarReading);
      renderer.shadowMap.needsUpdate = true;
    }
    if (next.track !== state.track) track.setMode(next.track);
    for (const [id, band] of bands) band.visible = id === next.sector && next.view !== 'seat';
    if (next.revision !== state.revision) controller.go(next.view, next.sector, next.seat);
    seating.setSelection(next.sector, next.seat, next.view === 'seat');
    ring.visible = Boolean(next.seat && next.view !== 'seat');
    if (next.seat) ring.position.set(next.seat.position[0], next.seat.position[1] + .94, next.seat.position[2]);
    state = next;
    invalidate();
  }
  lighting.setMode(initial.lighting);
  track.setMode(initial.track);
  setState(initial);

  let start: { x: number; y: number; id: number } | null = null;
  function down(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0) { start = null; return; }
    start = { x: event.clientX, y: event.clientY, id: event.pointerId };
  }
  function click(event: PointerEvent) {
    const point = start;
    start = null;
    if (!point || point.id !== event.pointerId || Math.hypot(event.clientX - point.x, event.clientY - point.y) > 6 ||
      state.view === 'seat' || controller.moving) return;
    const rect = canvas.getBoundingClientRect();
    ndc.set(2 * (event.clientX - rect.left) / rect.width - 1, 1 - 2 * (event.clientY - rect.top) / rect.height);
    raycaster.setFromCamera(ndc, controller.camera);
    const seat = state.sector && seating.pick(raycaster, state.sector);
    const sector = raycaster.intersectObjects(proxies, false)[0]?.object.userData.sector as SectorId | undefined;
    if (seat && (!sector || sector === seat.sector)) callbacks.onSeat(seat);
    else if (sector && sector !== state.sector) callbacks.onSector(sector);
  }
  function cancel() { start = null; }
  function lost(event: Event) { event.preventDefault(); callbacks.onContextLost(); }
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointerup', click);
  canvas.addEventListener('pointercancel', cancel);
  canvas.addEventListener('webglcontextlost', lost);

  return {
    setSolar(reading?: SolarReading, seat?: Seat | null) {
      if (reading !== solarReading) {
        solarReading = reading;
        lighting.setMode(state.lighting, reading);
        renderer.shadowMap.needsUpdate = true;
        invalidate();
      }
      return reading && seat ? measureSun(seatPose(seat).position, reading, solarBarriers) : undefined;
    },
    update: setState,
    zoom: controller.zoom,
    dispose() {
      disposed = true;
      cancelAnimationFrame(pending);
      resize.disconnect();
      controller.dispose();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointerup', click);
      canvas.removeEventListener('pointercancel', cancel);
      canvas.removeEventListener('webglcontextlost', lost);
      const resources = new Set<T.Material | T.BufferGeometry | T.Texture>();
      scene.traverse(object => {
        if (!(object instanceof T.Mesh || object instanceof T.LineSegments)) return;
        resources.add(object.geometry);
        if (object instanceof T.InstancedMesh) object.dispose();
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
          resources.add(material);
          if (material.map) resources.add(material.map);
        }
      });
      lighting.group.traverse(object => {
        if (object instanceof T.DirectionalLight || object instanceof T.SpotLight) object.shadow.dispose();
      });
      resources.forEach(resource => resource.dispose());
      renderer.dispose();
    },
  };
}
