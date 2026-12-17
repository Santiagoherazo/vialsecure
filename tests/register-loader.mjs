// Registra el cargador de pruebas. Uso: node --import ./tests/register-loader.mjs --test ...
import { registerHooks } from 'node:module';
import { load, resolve } from './json-loader.mjs';

registerHooks({ resolve, load });
