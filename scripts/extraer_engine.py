"""Extrae de Code.gs las funciones del motor y sus dependencias."""
import re, sys, pathlib

ruta = sys.argv[1] if len(sys.argv) > 1 else 'fuente/Code.gs'
salida = sys.argv[2] if len(sys.argv) > 2 else 'engine_funcs.js'
src = pathlib.Path(ruta).read_text()

def cuerpo(nombre):
    m = re.search(r'^function ' + nombre + r'\s*\(', src, re.M)
    if not m:
        return None
    i = src.index('{', m.start())
    prof, j, en, esc = 0, i, None, False
    while j < len(src):
        ch = src[j]
        if en:
            if esc: esc = False
            elif ch == '\\': esc = True
            elif ch == en: en = None
        else:
            if ch in '"\'':
                en = ch
            elif ch == '{':
                prof += 1
            elif ch == '}':
                prof -= 1
                if prof == 0:
                    return src[m.start():j+1]
        j += 1
    return None

todas = set(re.findall(r'^function ([A-Za-z0-9_]+)\s*\(', src, re.M))
objetivo = ['getMeta', 'getFichas', 'getFichasPorIds', 'buscarCursos', 'buscarPorCompetencias']
vistas, pend = set(), list(objetivo)
while pend:
    n = pend.pop()
    if n in vistas:
        continue
    b = cuerpo(n)
    if not b:
        print('FALTA', n)
        continue
    vistas.add(n)
    for f in todas:
        if f != n and re.search(r'\b' + f + r'\s*\(', b) and f not in vistas:
            pend.append(f)

pathlib.Path(salida).write_text('\n\n'.join(cuerpo(n) for n in sorted(vistas)))
print('engine_funcs.js:', len(vistas), 'funciones')
