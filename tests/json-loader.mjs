import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Cargador para `node --test`: el código de la app se escribe para Metro
// (imports sin extensión y JSON directo), cosas que el ESM de Node no acepta.
// Aquí se resuelven las extensiones y se leen los .json sin atributos.

const EXTENSIONES = ['.ts', '.tsx', '.mjs', '.js', '.json'];

export function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('.') && !/\.[a-z]+$/i.test(specifier) && context.parentURL) {
    const base = new URL(specifier, context.parentURL);
    for (const ext of EXTENSIONES) {
      const url = new URL(`${base.href}${ext}`);
      if (existsSync(fileURLToPath(url))) {
        return { url: url.href, shortCircuit: true };
      }
    }
  }
  return nextResolve(specifier, context);
}

export function load(url, context, nextLoad) {
  if (url.endsWith('.json')) {
    return { format: 'json', source: readFileSync(new URL(url), 'utf8'), shortCircuit: true };
  }
  return nextLoad(url, context);
}
