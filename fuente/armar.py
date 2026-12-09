"""Arma las páginas del portafolio en español, inglés y portugués.

    python fuente/armar.py        (desde experimentos ajenos/portafolio-ux)

De dónde sale cada cosa:
  - Colores, letra, forma y movimiento: los tokens de Kharo, leídos de
    .claude/skills/kharo-sistema/tokens/kharo.css. Si cambian los tokens, basta con volver a armar.
  - Estilos del portafolio: fuente/estilos.css (el CV: fuente/cv.css).   Comportamiento: fuente/script.js.
  - Cabecera y cierre (contacto + pie): fuente/partes/.
  - Cada página: fuente/paginas/<nombre>.html, en español. El inglés y el portugués salen de ahí
    con las frases de fuente/traducciones.py.
    Empieza con comentarios de cabecera:
        <!-- titulo: … -->  <!-- descripcion: … -->
    y, si reutiliza el <main> de otra página:  <!-- base: kharo.html -->  (lo que siga se añade detrás).
    Con  <!-- sola: si -->  la página va sin cabecera, cierre ni script (el CV).
  - Idiomas: el español sale como <nombre>.html; el inglés como <nombre>-en.html y el portugués
    como <nombre>-pt.html. Al armar, cada enlace interno (kharo.html, cv.pdf…) pasa al archivo del mismo idioma. {idiomas} pone el selector es · en · pt, después de localizar (así sus enlaces no cambian de idioma).
    El PDF del CV se saca aparte:  node fuente/cv-pdf.js
Todo se pega dentro de cada HTML, para que cada página funcione sola y en la vista previa.
"""
import os, re

AQUI = os.path.dirname(os.path.abspath(__file__))
SALIDA = os.path.dirname(AQUI)
TOKENS = os.path.normpath(os.path.join(SALIDA, '..', '..', '.claude', 'skills', 'kharo-sistema', 'tokens', 'kharo.css'))
leer = lambda *p: open(os.path.join(*p), encoding='utf-8').read()

IDIOMAS = ['es', 'en', 'pt']
sufijo = lambda idioma: '' if idioma == 'es' else '-' + idioma
salida_de = lambda nombre, idioma: nombre[:-5] + sufijo(idioma) + '.html'

tokens = leer(TOKENS)
estilos = leer(AQUI, 'estilos.css')
estilos_cv = leer(AQUI, 'cv.css')
script = leer(AQUI, 'script.js')

def meta(src, clave):
    m = re.search(rf'<!--\s*{clave}:\s*(.*?)\s*-->', src)
    return m.group(1) if m else None

def principal(src):
    return src[src.index('<main>'):src.index('</main>') + len('</main>')]

# Traducciones: fuente/traducciones.py (se lee con exec porque armar corre con python -I).
tabla = {}
exec(leer(AQUI, 'traducciones.py'), tabla)
TEXTOS, SOLO_ES = tabla['TEXTOS'], tabla['SOLO_ES']
claves = sorted({t[0] for t in TEXTOS}, key=len, reverse=True)
patron = re.compile('|'.join(re.escape(c) for c in claves))
usadas = set()

def traduce(txt, idioma):
    i = IDIOMAS.index(idioma)
    dic = {t[0]: t[i] for t in TEXTOS}
    def cambia(m):
        usadas.add(m.group(0))
        return dic[m.group(0)]
    return patron.sub(cambia, txt)

partes = {'es': {n: leer(AQUI, 'partes', n) for n in ('cabecera.html', 'cierre.html')}}
fuentes = {'es': {f: leer(AQUI, 'paginas', f) for f in sorted(os.listdir(os.path.join(AQUI, 'paginas'))) if f.endswith('.html')}}
for idioma in IDIOMAS[1:]:
    partes[idioma] = {n: traduce(t, idioma) for n, t in partes['es'].items()}
    fuentes[idioma] = {n: traduce(t, idioma) for n, t in fuentes['es'].items() if n not in SOLO_ES}

def selector(nombre, idioma):
    enlaces = []
    for otro in IDIOMAS:
        if nombre not in fuentes.get(otro, {}):
            continue
        actual = ' aria-current="true"' if otro == idioma else ''
        enlaces.append(f'<a href="{salida_de(nombre, otro)}" lang="{otro}" hreflang="{otro}"{actual}>{otro}</a>')
    return '<span class="idiomas">' + ''.join(enlaces) + '</span>' if len(enlaces) > 1 else ''

def localiza(html, idioma):
    """Lleva los enlaces internos al archivo del mismo idioma."""
    if idioma == 'es':
        return html
    nombres = '|'.join(re.escape(n[:-5]) for n in fuentes[idioma])
    html = re.sub(rf'href="({nombres})\.html', lambda m: f'href="{m.group(1)}-{idioma}.html', html)
    return html.replace('href="cv.pdf"', f'href="cv-{idioma}.pdf"')

def cabeza(titulo, descripcion, idioma, hojas):
    estilos_html = ''.join(f'<style>\n{h}\n</style>\n' for h in hojas)
    return f'''<!DOCTYPE html>
<html lang="{idioma}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{titulo}</title>
<meta name="description" content="{descripcion or ''}">
<!-- GENERADO por fuente/armar.py desde fuente/ y los tokens de Kharo. No editar aquí: edita fuente/ y vuelve a armar. -->
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Fjalla+One&family=Josefin+Sans:wght@300;400;600;700&display=swap" rel="stylesheet">
{estilos_html}</head>
<body>
'''

for idioma, paginas in fuentes.items():
    cabecera, cierre = partes[idioma]['cabecera.html'], partes[idioma]['cierre.html']
    for nombre, src in paginas.items():
        titulo, descripcion = meta(src, 'titulo'), meta(src, 'descripcion')
        idiomas = selector(nombre, idioma)
        if meta(src, 'sola'):
            # Página sola (el CV): solo tokens y letra, sin cabecera, cierre ni script.
            cuerpo = re.sub(r'<!--\s*(titulo|descripcion|sola):.*?-->\s*', '', src)
            html = cabeza(titulo, descripcion, idioma, [tokens, estilos_cv]) + cuerpo + '\n</body>\n</html>\n'
        else:
            base = meta(src, 'base')
            if base:
                extra = re.sub(r'<!--\s*(titulo|descripcion|base):.*?-->\s*', '', src)
                cuerpo = principal(paginas[base]) + '\n' + extra
            else:
                cuerpo = principal(src)
            raiz = '' if nombre == 'index.html' else 'index.html'
            html = (cabeza(titulo, descripcion, idioma, [tokens, estilos])
                    + '\n' + cabecera.replace('{raiz}', raiz)
                    + '\n\n' + cuerpo + '\n\n' + cierre
                    + f'<script>\n{script}\n</script>\n</body>\n</html>\n')
        salida = salida_de(nombre, idioma)
        open(os.path.join(SALIDA, salida), 'w', encoding='utf-8', newline='').write(localiza(html, idioma).replace('{idiomas}', idiomas))
        print('armada', salida)

sobran = [c for c in claves if c not in usadas]
if sobran:
    print('\nAVISO: estas frases de fuente/traducciones.py ya no aparecen en español (¿cambió el texto?):')
    for c in sobran:
        print('  -', c[:90])
