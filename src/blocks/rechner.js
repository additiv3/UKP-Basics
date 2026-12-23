// Interactive calculators. block.modell selects a model below; sliders are logarithmic.
// Models are physics definitions only (no material data); thresholds are free user inputs.
import { h } from '../ui/dom.js';
import { math, tex, sub } from '../core/richtext.js';
import { num, si, sci } from '../core/format.js';
import { t } from '../core/i18n.js';
import { HC_EV_NM } from '../core/constants.js';
import { control } from '../sims/kit.js';

const MODELS = {
  fluenz: {
    titel: 'Fluenz- und Intensitätsrechner',
    inputs: [
      { id: 'Ep', label: 'Pulsenergie', unit: 'µJ', min: 0.1, max: 1000, value: 10 },
      { id: 'w0', label: 'Strahlradius w₀ (1/e²)', unit: 'µm', min: 2, max: 100, value: 15 },
      { id: 'tau', label: 'Pulsdauer τ', unit: 'fs', min: 10, max: 10000, value: 300 },
      { id: 'f', label: 'Repetitionsrate', unit: 'kHz', min: 1, max: 10000, value: 100 },
      { id: 'Fth', label: 'Schwellfluenz (frei gewählt, kein Materialwert)', unit: 'J/cm²', min: 0.05, max: 20, value: 1 },
    ],
    compute(v) {
      const Ep = v.Ep * 1e-6; // J
      const tau = v.tau * 1e-15; // s
      const w0cm = v.w0 * 1e-4; // cm
      const F = Ep / (Math.PI * w0cm ** 2); // mean fluence, J/cm^2
      return [
        { label: 'Spitzenleistung ≈ Eₚ/τ', value: si(Ep / tau, 'W') },
        { label: 'Mittlere Leistung Eₚ·f', value: si(Ep * v.f * 1e3, 'W') },
        { label: 'Mittelfluenz F', value: `${num(F)} J/cm²`, tone: 'accent' },
        { label: 'Spitzenfluenz 2F', value: `${num(2 * F)} J/cm²` },
        { label: 'Spitzenintensität ≈ 2F/τ', value: `${sci((2 * F) / tau)} W/cm²` },
        { label: 'Zeit zwischen zwei Pulsen 1/f', value: si(1 / (v.f * 1e3), 's') },
        { label: 'F / F_th', value: num(F / v.Fth), bar: F / v.Fth },
      ];
    },
    formel: 'F=\\frac{E_\\mathrm{p}}{\\pi w_0^2},\\qquad I_0\\approx\\frac{2F}{\\tau}',
    hinweis: 'F und F_th sind Mittelfluenzen. Die Spitzenintensität gilt für die Strahlmitte und ein rechteckiges Zeitprofil; der echte Puls hat einen Formfaktor (Gauß 0,94, sech² 0,88).',
  },
  photon: {
    titel: 'Photonenenergie-Rechner',
    inputs: [
      { id: 'lam', label: 'Wellenlänge λ', unit: 'nm', min: 200, max: 2500, value: 1030 },
      { id: 'Eg', label: 'Bandlücke (frei gewählt)', unit: 'eV', min: 0.5, max: 12, value: 5 },
    ],
    compute(v) {
      const E = HC_EV_NM / v.lam;
      const n = Math.ceil(v.Eg / E);
      return [
        { label: 'Photonenenergie hν', value: `${num(E)} eV` },
        { label: 'Mindestzahl Photonen ⌈E_g / hν⌉', value: String(n) },
        { label: 'Photonen pro Elektron-Loch-Paar', value: n === 1 ? t('lineare Absorption möglich') : t('{n}-Photonen-Prozess nötig', { n }) },
      ];
    },
    formel: 'h\\nu=\\frac{hc}{\\lambda}\\approx\\frac{1239{,}84\\ \\mathrm{eV\\,nm}}{\\lambda},\\quad n_\\mathrm{min}=\\left\\lceil \\frac{E_\\mathrm{g}}{h\\nu}\\right\\rceil',
    hinweis: 'Die Bandlücke ist ein frei gewählter Zahlenwert zum Ausprobieren, keine Materialangabe.',
  },
};

export function render(block) {
  const model = MODELS[block.modell];
  if (!model) return h('div', {}, `Unbekannter Rechner „${block.modell}"`);

  const values = Object.fromEntries(model.inputs.map((i) => [i.id, i.value]));
  const outputs = h('div', { class: 'calc-out' });
  const rows = model.inputs.map((inp) =>
    control({ label: inp.label, unit: inp.unit, min: inp.min, max: inp.max, value: inp.value, log: true, onInput: (v) => { values[inp.id] = v; update(); } }),
  );

  function update() {
    outputs.replaceChildren(
      ...model.compute(values).map((o) =>
        h(
          'div',
          { class: `calc-item ${o.tone ?? ''}` },
          h('span', { class: 'calc-item-label', html: sub(t(o.label)) }),
          h('strong', {}, o.value),
          o.bar === undefined
            ? null
            : h(
                'div',
                { class: `calc-bar ${o.bar >= 1 ? 'over' : 'under'}`, role: 'img', 'aria-label': o.bar >= 1 ? t('über der gewählten Schwelle') : t('unter der gewählten Schwelle') },
                h('div', { class: 'calc-bar-fill', style: `width:${Math.min(100, (Math.log10(Math.max(o.bar, 0.01)) + 2) * 25)}%` }),
                h('div', { class: 'calc-bar-mark', title: t('Schwelle (Verhältnis 1)') }),
              ),
        ),
      ),
    );
  }
  update();

  return h('div', {}, h('strong', { class: 'callout-title' }, block.titel ?? t(model.titel)), h('div', { class: 'formula small', html: math(tex(model.formel), true) }), ...rows.map((r) => r.el), outputs, h('p', { class: 'hint', html: sub(t(model.hinweis)) }));
}
