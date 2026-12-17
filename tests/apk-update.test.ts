import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatBytes, isNewerBuild, parseBuildVersion } from '../src/features/update/version.ts';

test('detecta una versión de APK más nueva por versionCode', () => {
  assert.equal(isNewerBuild(1002, 1003), true);
  assert.equal(isNewerBuild(1003, 1003), false);
  assert.equal(isNewerBuild(1004, 1003), false);
  assert.equal(isNewerBuild(0, 1001), true);
});

test('interpreta el build nativo y tolera valores vacíos o inválidos', () => {
  assert.equal(parseBuildVersion('1007'), 1007);
  assert.equal(parseBuildVersion(1007), 1007);
  assert.equal(parseBuildVersion(null), 0);
  assert.equal(parseBuildVersion(''), 0);
  assert.equal(parseBuildVersion('desconocido'), 0);
  assert.equal(parseBuildVersion('-5'), 0);
});

test('formatea el tamaño del APK para mostrar', () => {
  assert.equal(formatBytes(64 * 1024 * 1024), '64,0 MB');
  assert.equal(formatBytes(1536 * 1024), '1,5 MB');
  assert.equal(formatBytes(512 * 1024), '512 KB');
  assert.equal(formatBytes(0), '0 MB');
});
