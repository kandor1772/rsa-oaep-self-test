import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';

const cli = new URL('./rsa-oaep.mjs', import.meta.url).pathname;

test('round-trips empty, binary and larger data using a public/private key pair', () => {
  const dir = mkdtempSync(join(tmpdir(), 'rsa-oaep-test-'));
  try {
    const privateKey = join(dir, 'private.pem');
    const publicKey = join(dir, 'public.pem');
    execFileSync('openssl', ['genpkey', '-algorithm', 'RSA', '-pkeyopt', 'rsa_keygen_bits:2048', '-out', privateKey], {stdio: 'ignore'});
    execFileSync('openssl', ['pkey', '-in', privateKey, '-pubout', '-out', publicKey]);
    for (const input of [Buffer.alloc(0), Buffer.from([0, 1, 255, 0]), Buffer.alloc(512 * 1024, 42)]) {
      const encrypted = spawnSync(process.execPath, [cli, 'encrypt', publicKey], {input});
      assert.equal(encrypted.status, 0, encrypted.stderr.toString());
      const decrypted = spawnSync(process.execPath, [cli, 'decrypt', privateKey], {input: encrypted.stdout});
      assert.equal(decrypted.status, 0, decrypted.stderr.toString());
      assert.deepEqual(decrypted.stdout, input);
    }
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});

test('rejects an altered authenticated envelope without outputting plaintext', () => {
  const dir = mkdtempSync(join(tmpdir(), 'rsa-oaep-test-'));
  try {
    const privateKey = join(dir, 'private.pem');
    const publicKey = join(dir, 'public.pem');
    execFileSync('openssl', ['genpkey', '-algorithm', 'RSA', '-pkeyopt', 'rsa_keygen_bits:2048', '-out', privateKey], {stdio: 'ignore'});
    execFileSync('openssl', ['pkey', '-in', privateKey, '-pubout', '-out', publicKey]);
    const encrypted = spawnSync(process.execPath, [cli, 'encrypt', publicKey], {input: Buffer.from('private test data')});
    assert.equal(encrypted.status, 0, encrypted.stderr.toString());
    encrypted.stdout[encrypted.stdout.length - 1] ^= 1;
    const decrypted = spawnSync(process.execPath, [cli, 'decrypt', privateKey], {input: encrypted.stdout});
    assert.notEqual(decrypted.status, 0);
    assert.equal(decrypted.stdout.length, 0);
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});
