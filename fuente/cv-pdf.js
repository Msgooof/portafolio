// Saca el CV en PDF (A4) en los tres idiomas: cv.pdf, cv-en.pdf, cv-pt.pdf.
//   node fuente/cv-pdf.js        (desde experimentos ajenos/portafolio-ux, después de armar.py)
// Usa el Playwright instalado en redes/reels/_motor y el Chrome del equipo.
const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../../../redes/reels/_motor/node_modules/playwright'));
const raiz = path.resolve(__dirname, '..');
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  for (const s of ['', '-en', '-pt']) {
    const p = await b.newPage();
    await p.goto(require('url').pathToFileURL(path.join(raiz, `cv${s}.html`)).href, { waitUntil: 'networkidle' });
    await p.pdf({ path: path.join(raiz, `cv${s}.pdf`), format: 'A4', printBackground: true, preferCSSPageSize: true });
    console.log('pdf', `cv${s}.pdf`);
    await p.close();
  }
  await b.close();
})();
