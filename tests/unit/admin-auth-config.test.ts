import test from 'node:test';
import assert from 'node:assert/strict';
import { hasAdminAuthConfiguration } from '../../src/server/adminAuthConfig.ts';

const validHash = `scrypt$16384$${'0123456789abcdef'.repeat(2)}$${'0123456789abcdef'.repeat(8)}`;

test('public API can start when admin authentication is not configured', () => {
  assert.equal(hasAdminAuthConfiguration({}), false);
  assert.equal(hasAdminAuthConfiguration({
    ADMIN_USER: 'admin',
    JWT_SECRET: 'jwt-secret',
  }), false);
  assert.equal(hasAdminAuthConfiguration({
    ADMIN_USER: 'admin',
    ADMIN_PASSWORD: 'legacy-plaintext',
    JWT_SECRET: 'jwt-secret',
  }), false);
});

test('admin authentication requires a username, correctly encoded scrypt hash and dedicated admin secret', () => {
  assert.equal(hasAdminAuthConfiguration({
    ADMIN_USER: 'admin',
    ADMIN_PASSWORD_HASH: validHash,
    ADMIN_SECRET: 'admin-secret',
  }), true);
  assert.equal(hasAdminAuthConfiguration({
    ADMIN_USER: 'admin',
    ADMIN_PASSWORD_HASH: validHash,
    JWT_SECRET: 'jwt-secret',
  }), false);
  assert.equal(hasAdminAuthConfiguration({
    ADMIN_USER: 'admin',
    ADMIN_PASSWORD_HASH: 'plaintext',
    ADMIN_SECRET: 'admin-secret',
  }), false);
  assert.equal(hasAdminAuthConfiguration({
    ADMIN_USER: 'admin',
    ADMIN_PASSWORD: 'legacy-plaintext',
    ADMIN_PASSWORD_HASH: '',
    ADMIN_SECRET: 'admin-secret',
  }), false);
});

test('blank usernames do not enable admin authentication', () => {
  assert.equal(hasAdminAuthConfiguration({
    ADMIN_USER: '   ',
    ADMIN_PASSWORD_HASH: validHash,
    ADMIN_SECRET: 'admin-secret',
  }), false);
});
