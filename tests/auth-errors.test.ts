import assert from 'node:assert/strict';
import { test } from 'node:test';
import { authErrorMessage } from '../src/lib/authErrors.ts';

test('explica que el correo ya tiene cuenta', () => {
  assert.equal(
    authErrorMessage('User already registered'),
    'Ese correo ya tiene una cuenta. Inicia sesión.',
  );
});

test('traduce credenciales incorrectas y correo sin confirmar', () => {
  assert.equal(authErrorMessage('Invalid login credentials'), 'Correo o contraseña incorrectos.');
  assert.equal(
    authErrorMessage('Email not confirmed'),
    'Tu correo aún no está confirmado. Revisa tu bandeja de entrada.',
  );
});

test('traduce contraseña corta, correo inválido y límite de intentos', () => {
  assert.equal(
    authErrorMessage('Password should be at least 6 characters'),
    'La contraseña debe tener al menos 6 caracteres.',
  );
  assert.equal(
    authErrorMessage('Email address "x" is invalid'),
    'Ese correo no es válido. Revísalo e inténtalo de nuevo.',
  );
  assert.equal(
    authErrorMessage('Email rate limit exceeded'),
    'Demasiados intentos. Espera un momento e inténtalo de nuevo.',
  );
});

test('deja pasar mensajes desconocidos', () => {
  assert.equal(authErrorMessage('Something unexpected'), 'Something unexpected');
});
