import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium, devices } from 'playwright';
import { PerspectiveCamera, Vector3 } from 'three';
import { INVENTORY } from '../src/data/inventory.ts';
import { SECTORS } from '../src/model/layout.ts';
import { viewPose } from '../src/view/poses.ts';

const base = process.env.NACIONAL_URL || 'http://127.0.0.1:4174/';
const evidence = process.env.NACIONAL_EVIDENCE;
if (evidence) await mkdir(evidence, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.NACIONAL_CHROMIUM,
  args: ['--use-angle=' + (process.env.NACIONAL_ANGLE || 'swiftshader'), '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const errors = [];

async function frame(page, count = 3) {
  await page.evaluate(count => new Promise(resolve => {
    function advance() { if (--count <= 0) resolve(); else requestAnimationFrame(advance); }
    requestAnimationFrame(advance);
  }), count);
}
async function record(page, name) {
  if (evidence) await page.screenshot({ path: evidence + '/' + name + '.png', fullPage: true });
}
async function load(context) {
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });
  const result = await page.goto(base, { waitUntil: 'domcontentloaded' });
  assert.equal(result.status(), 200);
  await page.locator('[data-render="ready"]').waitFor({ timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  await frame(page);
  const canvas = page.locator('canvas');
  assert.ok(await canvas.evaluate(canvas => canvas.width > 100 && canvas.height > 100));
  return { page, canvas, stage: page.locator('#explorador') };
}

async function chooseSector(page, name) {
  await page.locator('.sector-item').filter({ has: page.getByText(name, { exact: true }) }).click();
  await page.getByRole('heading', { name, exact: true }).waitFor();
}
async function drag(page, box, right = false) {
  const button = right ? 'right' : 'left';
  await page.mouse.move(box.x + box.width * .41, box.y + box.height * .45);
  await page.mouse.down({ button });
  await page.mouse.move(box.x + box.width * .51, box.y + box.height * .48, { steps: 6 });
  await page.mouse.up({ button });
  await frame(page, 6);
}

try {
  const desk = await browser.newContext({ viewport: { width: 1440, height: 920 }, reducedMotion: 'reduce' });
  const { page, canvas, stage } = await load(desk);
  await page.getByRole('heading', { name: 'Estadio Nacional', exact: true }).waitFor();
  await page.locator('.intro-image').evaluate(image => image.decode());
  await page.getByRole('link', { name: 'Explorar estadio', exact: true }).click();
  await record(page, 'escritorio');
  const box = await canvas.boundingBox();
  const before = await canvas.screenshot();
  await drag(page, box);
  const orbited = await canvas.screenshot();
  assert.notDeepEqual(orbited, before, 'órbita');
  await drag(page, box, true);
  assert.notDeepEqual(await canvas.screenshot(), orbited, 'desplazamiento');
  const panned = await canvas.screenshot();
  await page.getByRole('button', { name: 'Acercar', exact: true }).click();
  await frame(page);
  assert.notDeepEqual(await canvas.screenshot(), panned, 'zoom');
  await page.getByRole('button', { name: 'Restablecer cámara', exact: true }).click();
  assert.equal(await stage.getAttribute('data-mode'), 'overview');
  // Start the projected seat check without any residual orbit damping.
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('[data-render="ready"]').waitFor({ timeout: 60000 });
  await frame(page);
  await page.getByRole('button', { name: 'Aérea', exact: true }).click();
  assert.equal(await stage.getAttribute('data-mode'), 'aerial');
  await frame(page);
  const blue = await canvas.screenshot();
  await page.getByLabel('Pista atlética').selectOption('red');
  assert.equal(await page.getByRole('group', { name: 'Plano de los cinco sectores' }).getAttribute('data-track'), 'red');
  await frame(page);
  assert.notDeepEqual(await canvas.screenshot(), blue, 'cambio de acabado de pista');
  await record(page, 'aerea-roja');
  await page.getByLabel('Pista atlética').selectOption('blue');
  await page.getByRole('button', { name: 'Etiquetas de los sectores' }).click();
  await frame(page);
  const pacific = await page.locator('[data-sector-marker="pacifico"]').boundingBox();
  const canopy = await page.locator('[data-sector-marker="marquesina"]').boundingBox();
  assert.ok(pacific && canopy && Math.abs(pacific.y - canopy.y) > 39, 'Pacífico y Marquesina tienen etiquetas separadas');
  await page.locator('[data-sector-marker="andes"]').click();
  await page.getByRole('heading', { name: 'Andes' }).waitFor();
  await frame(page);

  // Un rayo real sobre una silla visible, usando la proyección de la vista de tribuna.
  const bounds = await canvas.boundingBox(), aspect = bounds.width / bounds.height;
  const targetSeat = INVENTORY.get('andes').find(seat => seat.row === 20 && seat.number > 68 && seat.available);
  assert.ok(targetSeat);
  const pose = viewPose('sector', aspect, 'andes', null);
  const camera = new PerspectiveCamera(43, aspect, .8, 1180);
  camera.position.set(...pose.position);
  camera.lookAt(...pose.target);
  camera.updateMatrixWorld();
  const projected = new Vector3(...targetSeat.position);
  projected.y += .57;
  projected.x -= .17 * Math.sin(targetSeat.yaw);
  projected.z -= .17 * Math.cos(targetSeat.yaw);
  projected.project(camera);
  await page.mouse.click(bounds.x + (.5 + projected.x / 2) * bounds.width, bounds.y + (.5 - projected.y / 2) * bounds.height);
  await page.getByText(targetSeat.id, { exact: true }).waitFor({ timeout: 10000 });
  await page.getByRole('button', { name: 'Ver desde mi butaca' }).click();
  assert.equal(await stage.getAttribute('data-mode'), 'seat');
  await frame(page);
  await record(page, 'butaca-andes');
  const east = await canvas.screenshot();
  await canvas.focus();
  await page.keyboard.press('ArrowRight');
  await frame(page);
  assert.notDeepEqual(await canvas.screenshot(), east, 'giro desde la butaca');
  await page.getByRole('button', { name: 'Confirmar selección' }).click();
  await page.getByRole('status').filter({ hasText: 'Selección de demostración confirmada' }).waitFor();
  await page.getByRole('button', { name: 'Volver a la butaca' }).click();
  await page.getByText(targetSeat.id, { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Buscar por código' }).click();
  await page.getByLabel('Código de localidad').fill('MQ-80-999');
  await page.getByRole('button', { name: 'Buscar localidad' }).click();
  await page.getByRole('alert').waitFor();
  await page.getByLabel('Código de localidad').fill('mq 4 10');
  await page.getByRole('button', { name: 'Buscar localidad' }).click();
  await page.getByText('MQ-04-010', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Ver desde mi butaca' }).click();
  await frame(page);
  const west = await canvas.screenshot();
  assert.notDeepEqual(east, west, 'perspectivas de sectores distintos');
  await record(page, 'butaca-marquesina');
  const comparison = page.getByRole('region', { name: 'Comparar perspectivas' });
  await comparison.getByRole('button', { name: 'Ver perspectiva ' + targetSeat.id, exact: true }).click();
  assert.equal(await comparison.getByRole('button', { name: 'Ver perspectiva ' + targetSeat.id, exact: true }).getAttribute('aria-pressed'), 'true');
  assert.equal(await stage.getAttribute('data-mode'), 'seat');
  await frame(page);
  assert.notDeepEqual(await canvas.screenshot(), west, 'el comparador vuelve a la posición de Andes');
  await comparison.getByRole('button', { name: 'Ver perspectiva MQ-04-010', exact: true }).click();
  await frame(page);
  await page.getByRole('button', { name: 'Iluminación nocturna' }).click();
  await frame(page);
  assert.notDeepEqual(await canvas.screenshot(), west, 'iluminación');
  await page.getByRole('button', { name: 'General', exact: true }).click();
  await frame(page);
  await record(page, 'noche');

  const sunPanel = page.locator('.match-sun');
  await sunPanel.locator('summary').click();
  await sunPanel.getByRole('checkbox', { name: 'Simular fecha y hora' }).check();
  await sunPanel.getByLabel('Fecha del partido').fill('2026-12-21');
  await sunPanel.getByLabel('Hora del partido').fill('08:30');
  await sunPanel.locator('output').getByText(/MQ-04-010.*(Sol|Sombra)/).waitFor();
  await frame(page);
  const morningSolar = await canvas.screenshot();
  await sunPanel.getByLabel('Hora del partido').fill('18:00');
  await frame(page);
  assert.notDeepEqual(await canvas.screenshot(), morningSolar, 'la hora del partido modifica la luz');
  await sunPanel.getByLabel('Hora del partido').fill('23:30');
  await sunPanel.locator('output').getByText(/Sol bajo el horizonte/).waitFor();
  await sunPanel.locator('summary').click();
  await page.getByRole('button', { name: 'Todos los sectores' }).click();
  for (const { name } of SECTORS) {
    await chooseSector(page, name);
    assert.equal(await stage.getAttribute('data-mode'), 'sector');
    await page.getByRole('button', { name: 'Todos los sectores' }).click();
  }
  const plan = page.getByRole('group', { name: 'Plano de los cinco sectores' });
  assert.equal(await plan.getByRole('button').count(), 5);
  assert.equal(await page.getByRole('link', { name: /Graderías de la Dignidad/ }).getAttribute('href'), '#patrimonio');
  const south = plan.getByRole('button', { name: 'Galería Sur en el plano', exact: true });
  await south.click();
  assert.equal(await south.getAttribute('aria-pressed'), 'true');
  await page.getByRole('heading', { name: 'Galería Sur', exact: true }).waitFor();
  const reserve = INVENTORY.get('sur').find(seat => seat.row === 4 && !seat.available);
  assert.ok(reserve);
  await page.getByLabel('Fila', { exact: true }).selectOption('4');
  await page.getByLabel('Bloque', { exact: true }).selectOption(String(reserve.block));
  const row = page.getByRole('group', { name: 'Localidades de la fila 4' });
  assert.equal(await row.getByRole('button').count(), INVENTORY.get('sur').filter(seat => seat.row === 4 && seat.block === reserve.block).length);
  await row.getByRole('button', { name: 'Asiento ' + reserve.number + ', no disponible', exact: true }).click();
  assert.equal(await page.getByRole('button', { name: 'Confirmar selección' }).isEnabled(), false);
  await desk.close();
  console.log('Escritorio: plano, bloques, comparador, raycast, navegación, pista, iluminación y confirmación.');

  const tablet = await browser.newContext({ ...devices['iPad (gen 7)'], reducedMotion: 'reduce' });
  const tab = await load(tablet);
  assert.ok(await tab.page.evaluate(() => document.documentElement.scrollWidth === document.documentElement.clientWidth));
  await tab.page.getByRole('link', { name: 'Abrir plano de localidades', exact: true }).tap();
  const tabletPlan = tab.page.getByRole('group', { name: 'Plano de los cinco sectores' });
  for (const sector of ['Pacífico', 'Marquesina']) {
    await tabletPlan.getByRole('button', { name: sector + ' en el plano', exact: true }).tap();
    await tab.page.getByRole('heading', { name: sector, exact: true }).waitFor();
  }
  await tab.page.getByRole('button', { name: 'Aérea', exact: true }).tap();
  await frame(tab.page);
  await record(tab.page, 'tablet');
  await tablet.close();
  console.log('Tablet: plano táctil de Pacífico y Marquesina, vista aérea y sin desbordamiento.');

  const mobile = await browser.newContext({ ...devices['iPhone 13'], reducedMotion: 'reduce' });
  const phone = await load(mobile);
  assert.ok(await phone.page.evaluate(() => document.documentElement.scrollWidth === document.documentElement.clientWidth));
  await record(phone.page, 'telefono');
  await phone.page.getByRole('link', { name: 'Explorar estadio', exact: true }).tap();
  const touchBox = await phone.canvas.boundingBox();
  const client = await mobile.newCDPSession(phone.page);
  const x = Math.round(touchBox.x + touchBox.width * .44), y = Math.round(touchBox.y + touchBox.height * .52);
  const first = await phone.canvas.screenshot();
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let i = 1; i <= 7; i++) await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + i * 6, y: y + i }] });
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await frame(phone.page);
  assert.notDeepEqual(await phone.canvas.screenshot(), first, 'órbita táctil');
  await phone.page.getByRole('button', { name: 'Galería Norte en el plano', exact: true }).tap();
  await phone.page.getByRole('heading', { name: 'Galería Norte' }).waitFor();
  await phone.page.getByLabel('Fila', { exact: true }).selectOption('4');
  await phone.page.getByLabel('Bloque', { exact: true }).selectOption('1');
  const firstMobile = phone.page.getByRole('button', { name: /, disponible/ }).first();
  const code = await firstMobile.getAttribute('title');
  await firstMobile.tap();
  await phone.page.getByRole('button', { name: 'Ver desde mi butaca' }).tap();
  assert.equal(await phone.stage.getAttribute('data-mode'), 'seat');
  await phone.page.getByRole('button', { name: 'Buscar por código' }).tap();
  await phone.page.getByLabel('Código de localidad').fill('MQ-04-010');
  await phone.page.getByRole('button', { name: 'Buscar localidad' }).tap();
  await phone.page.getByRole('button', { name: 'Ver desde mi butaca' }).tap();
  const previous = phone.page.getByRole('button', { name: 'Ver perspectiva ' + code, exact: true });
  await previous.tap();
  assert.equal(await previous.getAttribute('aria-pressed'), 'true');
  await phone.stage.getByText(/Galería Norte · Fila 4/).waitFor();
  await mobile.close();
  console.log('Teléfono: giro táctil, sector, fila, bloque, búsqueda y comparación de vistas.');
  assert.deepEqual(errors, [], 'sin errores de consola, página o HTTP');
} finally {
  await browser.close();
}
