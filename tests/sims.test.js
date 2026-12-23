// The formulas behind the simulations: compared with hand calculations, limits and conservation laws.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { splitTask } from '../src/ui/trycards.js';
import EN from '../src/i18n/en.js';

const near = (got, want, rel = 0.01, msg = '') => assert.ok(Math.abs(got - want) <= rel * Math.abs(want), `${msg} ${got} statt ${want}`);
const sims = readdirSync(new URL('../src/sims/', import.meta.url)).filter((f) => f.endsWith('.js') && f !== 'kit.js').map((f) => f.slice(0, -3));
const sim = (id) => import(`../src/sims/${id}.js`);

test('every simulation is complete, listed in the lab and every task has an answer in both languages', async () => {
  const listed = JSON.parse(readFileSync(new URL('../content/labor.json', import.meta.url), 'utf8')).sims.map((s) => s.id);
  assert.deepEqual([...listed].sort(), sims);
  for (const id of sims) {
    const mod = await sim(id);
    assert.ok(mod.meta?.titel && mod.meta.kurz && typeof mod.mount === 'function', id);
    assert.ok(mod.aufgaben?.length, `${id}: no tasks`);
    for (const task of mod.aufgaben) {
      for (const text of [task, EN[task]]) {
        const { ask, answer } = splitTask(text);
        assert.ok(ask.endsWith('?') && answer, `${id}: „Frage? (Antwort.)“ expected: ${text}`);
      }
    }
  }
});

test('splitTask: the last balanced brackets are the answer', () => {
  assert.deepEqual(splitTask('Was passiert? (Nichts.)'), { ask: 'Was passiert?', answer: 'Nichts.' });
  assert.deepEqual(splitTask('Warum (kurz)? (Weil f(x) gilt.)'), { ask: 'Warum (kurz)?', answer: 'Weil f(x) gilt.' });
  assert.deepEqual(splitTask('Ohne Antwort'), { ask: 'Ohne Antwort', answer: '' });
});

test('fluence: a Gaussian has twice the mean fluence at its peak, a flat top the same', async () => {
  const { peakFactor, toMean } = await sim('fluenz');
  near(peakFactor(2), 2, 1e-6);
  near(peakFactor(300), 1, 0.02);
  assert.equal(toMean(5, 'peak'), 2.5);
  assert.equal(toMean(5, 'mean'), 5);
});

test('beam: Rayleigh length, radius and field curvature without f-theta lens', async () => {
  const { rayleigh, radius } = await sim('gauss');
  const beam = { lam: 1030, w0: 10, m2: 1.2 };
  near(rayleigh(beam), 254, 0.005);
  near(radius(beam, rayleigh(beam)), 10 * Math.SQRT2, 1e-9);
  const { spot, defocus, widening } = await sim('scanner');
  near(spot(160, 5), 12.6e-3, 0.01);
  near(defocus(160, 10), 2.47, 0.01);
  near(widening(160, 5, 10, true), 6.2, 0.02);
  assert.equal(widening(160, 5, 10, false), 1);
});

test('Bessel beam: zeros of J0, core and rings carry similar power', async () => {
  const { besselJ, ringPower, onAxis } = await sim('bessel');
  near(besselJ(0, 1), 0.7651977, 1e-6);
  near(besselJ(1, 1), 0.4400506, 1e-6);
  assert.ok(Math.abs(besselJ(0, 2.4048)) < 1e-4);
  [1, 1.263, 1.277, 1.28].forEach((v, i) => near(ringPower(i), v, 0.002));
  near(onAxis(0.5), 1, 1e-9);
});

test('pulses: mode locking, autocorrelation, dispersion, bandwidth, CPA', async () => {
  const { modePower } = await sim('moden');
  const inPhase = Array(20).fill(0);
  near(modePower(0, inPhase), 20, 1e-9);
  const mean = Array.from({ length: 1000 }, (_, i) => modePower(i / 1000, inPhase)).reduce((a, b) => a + b) / 1000;
  near(mean, 1, 1e-6, 'mean power');
  const { autocorrelation, fwhm } = await sim('autokorrelation');
  const d = Array.from({ length: 401 }, (_, i) => -4 + i * 0.02);
  near(fwhm(d, autocorrelation('gauss', false, d)), 1.414, 0.003);
  near(fwhm(d, autocorrelation('sech', false, d)), 1.543, 0.003);
  const { stretched, spectralWidth } = await sim('puls');
  near(stretched(100, 8000), 243, 0.005);
  near(spectralWidth(100, 1030), 15.6, 0.005);
  const { chain } = await sim('cpa');
  assert.deepEqual(chain({ tau0: 200, S: 1e4, G: 1e5, Eseed: 1 }).map((s) => Number(s.P.toPrecision(6))), [5e3, 0.5, 5e4, 5e8]);
});

test('excitation: photon number, Keldysh parameter, critical density and energy balance', async () => {
  const { photonCount } = await sim('mpa');
  assert.deepEqual([photonCount(9, 1030), photonCount(9, 515), photonCount(5, 1030)], [8, 4, 5]);
  const { keldysh, tunnelTime } = await sim('keldysh');
  near(keldysh(1e13, 1030, 9), 1.846, 0.002);
  near(tunnelTime(1e13, 9) / tunnelTime(4e13, 9), 2, 1e-9);
  const { critical, drude, shares } = await sim('plasma');
  near(critical(1030), 1.05e21, 0.01);
  near(critical(515) / critical(1030), 4, 1e-9);
  near(drude(0, 1030, 1).R, 0.0337, 0.01, 'glass without free electrons');
  const s = shares(1e22, 1030, 1, 1);
  near(s.R + s.A + s.T, 1, 1e-12);
});

test('absorption: linear and multiphoton depth profiles solve dI/dz = -β·I^n', async () => {
  const { depthProfile } = await sim('absorption');
  for (const n of [2, 3, 6]) {
    const [a, z, dz] = [1.7, 0.8, 1e-5];
    const slope = (depthProfile(1, z + dz, n, a) - depthProfile(1, z - dz, n, a)) / (2 * dz);
    near(slope, -a * depthProfile(1, z, n, a) ** n, 1e-4, `n=${n}`);
  }
});

test('heat: diffusion keeps the energy, the two-temperature model as well', async () => {
  const { erfc, heatProfile } = await sim('diffusion');
  near(erfc(0.5), 0.4795001, 1e-6);
  for (const s of [0.01, 1, 3.99, 4.01, 20]) {
    const dz = 0.01 * (1 + s);
    let sum = 0;
    for (let z = dz / 2; z < 12 * (1 + s); z += dz) sum += heatProfile(z, s) * dz;
    near(sum, 1, 2e-3, `s=${s}`);
  }
  const { simulate } = await sim('ttm');
  for (const tau of [10, 1000, 20000]) {
    const { rows } = simulate({ tau, E: 10, tauEp: 1, eps: 0.01 });
    const end = rows.at(-1);
    near((0.01 * end.Te ** 2) / 2 + end.Tl, 11.005, 2e-3, `τ=${tau} fs`);
    near(end.Te, end.Tl, 0.01, 'equilibrium');
  }
});

test('ablation: incubation, dose ripple, heat accumulation', async () => {
  const { pulsesToAblation } = await sim('inkubation');
  near(pulsesToAblation(0.5, 0.9), 1024, 1e-9);
  near(pulsesToAblation(0.5, 0.8), 32, 1e-9);
  assert.equal(pulsesToAblation(0.5, 1), Infinity);
  assert.equal(pulsesToAblation(1.2, 0.8), 1);
  const { ripple } = await sim('ueberlapp');
  near(ripple(10, 10), 0.0144, 0.01);
  near(ripple(15, 10), 0.223, 0.01);
  const { kernel, baseAfter } = await sim('akkumulation');
  near(kernel(0, 0, 0), 1, 1e-9);
  assert.ok(baseAfter(40, 0.01) > baseAfter(40, 10));
  assert.ok(baseAfter(10, 1) < baseAfter(20, 1));
});

test('packaging: dies per wafer, Weibull, shear and bow, yield', async () => {
  const { dieMap, areaShares } = await sim('waferkarte');
  assert.equal(dieMap(300, 26, 0.08).cells.length, 82);
  assert.ok(dieMap(300, 2, 0.02).cells.length > 1.05 * dieMap(300, 2, 0.08).cells.length);
  const a = areaShares(10, 0.08, 0.1);
  near(a.good + a.bad + a.street, 1, 1e-12);
  const { failure, quantile, fitWeibull } = await sim('weibull');
  near(failure(500, 8, 500), 0.632, 0.001);
  const ideal = Array.from({ length: 12 }, (_, i) => quantile((i + 0.5) / 12, 8, 500));
  near(fitWeibull(ideal).m, 8, 1e-9);
  near(fitWeibull(ideal).s0, 500, 1e-9);
  const { shear, curvature } = await sim('verzug');
  near(shear(14e-6, 100, 0.01, 50e-6), 0.28, 1e-9);
  near(curvature(14e-6, 100, 5e-4, 5e-4, 1), (1.5 * 14e-6 * 100) / 1e-3, 1e-9, 'two equal layers: 1.5·Δα·ΔT/h');
  const { yieldOf, allowed } = await sim('ausbeute');
  near(yieldOf(50000, 1e-6), 0.951, 0.001);
  near(yieldOf(50000, allowed(50000, 0.9)), 0.9, 1e-9);
});
