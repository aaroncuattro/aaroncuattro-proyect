// --pendientes: lista los [RELLENAR] que quedan en la configuración del proyecto, por archivo.
import { existsSync } from 'node:fs';
import { P, read, rel, docsDelPadre, esPlantillaGenerica } from './comun.mjs';

export function archivosDelProyecto() {
  return [
    ...docsDelPadre().filter((f) => !esPlantillaGenerica(f)),
    P('local-dev', 'services.json'),
  ].filter((f) => existsSync(f));
}

export function pendientes() {
  let total = 0;
  const resumen = [];
  for (const file of archivosDelProyecto()) {
    const lineas = read(file).split('\n');
    const hits = [];
    lineas.forEach((linea, i) => {
      const n = (linea.match(/\[RELLENAR/g) ?? []).length;
      if (n > 0) hits.push({ linea: i + 1, n, texto: linea.trim() });
    });
    if (hits.length === 0) continue;
    const n = hits.reduce((a, h) => a + h.n, 0);
    total += n;
    resumen.push([rel(file), n]);
    console.log(`\n${rel(file)} (${n})`);
    for (const h of hits) console.log(`  ${h.linea}: ${h.texto.length > 140 ? `${h.texto.slice(0, 137)}…` : h.texto}`);
  }
  console.log(`\nTotal: ${total} [RELLENAR] en ${resumen.length} archivos.`);
  if (total > 0) {
    console.log('Los datos del proyecto (organización, hosts, prefijo, versiones) se rellenan con el asistente (--inicio);');
    console.log('el resto, a mano en cada archivo. Prioridad: 00-descripcion, 14-stack-despliegue y 15-guia-secretos-env antes del primer despliegue.');
  }
}
