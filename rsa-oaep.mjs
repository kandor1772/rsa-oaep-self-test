#!/usr/bin/env node
import {
  constants,
  createCipheriv,
  createDecipheriv,
  createPrivateKey,
  createPublicKey,
  privateDecrypt,
  publicEncrypt,
  randomBytes,
} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';

const MAGIC = Buffer.from('RSAOAEP1', 'ascii');
const IV_BYTES = 12;
const TAG_BYTES = 16;
const KEY_BYTES = 32;
const MAX_WRAPPED_KEY_BYTES = 0xffff;

function fail(message) {
  process.stderr.write(`${message}\n`);
  process.exitCode = 2;
}

function readStdin() {
  return readFileSync(0);
}

function readKey(path, kind) {
  if (!path) throw new Error(`Missing ${kind} key path`);
  const pem = readFileSync(path);
  const passphrase = process.env.RSA_OAEP_PASSPHRASE;
  const key = kind === 'public'
    ? createPublicKey(pem)
    : createPrivateKey(passphrase ? {key: pem, passphrase} : pem);
  if (key.asymmetricKeyType !== 'rsa') throw new Error('RSA keys are required');
  if ((key.asymmetricKeyDetails?.modulusLength ?? 0) < 2048) {
    throw new Error('RSA keys must be at least 2048 bits');
  }
  return key;
}

function encrypt(input, keyPath) {
  const publicKey = readKey(keyPath, 'public');
  const dataKey = randomBytes(KEY_BYTES);
  const iv = randomBytes(IV_BYTES);
  const wrappedKey = publicEncrypt({
    key: publicKey,
    padding: constants.RSA_PKCS1_OAEP_PADDING,
    oaepHash: 'sha256',
  }, dataKey);
  if (wrappedKey.length > MAX_WRAPPED_KEY_BYTES) throw new Error('RSA key is too large');
  const cipher = createCipheriv('aes-256-gcm', dataKey, iv);
  const ciphertext = Buffer.concat([cipher.update(input), cipher.final()]);
  const header = Buffer.alloc(MAGIC.length + 2 + wrappedKey.length + IV_BYTES);
  MAGIC.copy(header, 0);
  header.writeUInt16BE(wrappedKey.length, MAGIC.length);
  wrappedKey.copy(header, MAGIC.length + 2);
  iv.copy(header, MAGIC.length + 2 + wrappedKey.length);
  return Buffer.concat([header, cipher.getAuthTag(), ciphertext]);
}

function decrypt(input, keyPath) {
  const privateKey = readKey(keyPath, 'private');
  const minLength = MAGIC.length + 2 + IV_BYTES + TAG_BYTES;
  if (input.length < minLength || !input.subarray(0, MAGIC.length).equals(MAGIC)) {
    throw new Error('Unrecognized or truncated RSAOAEP1 input');
  }
  const wrappedLength = input.readUInt16BE(MAGIC.length);
  const ivOffset = MAGIC.length + 2 + wrappedLength;
  const tagOffset = ivOffset + IV_BYTES;
  const ciphertextOffset = tagOffset + TAG_BYTES;
  if (wrappedLength === 0 || input.length < ciphertextOffset) {
    throw new Error('Truncated RSAOAEP1 input');
  }
  const dataKey = privateDecrypt({
    key: privateKey,
    padding: constants.RSA_PKCS1_OAEP_PADDING,
    oaepHash: 'sha256',
  }, input.subarray(MAGIC.length + 2, ivOffset));
  if (dataKey.length !== KEY_BYTES) throw new Error('Invalid wrapped data key');
  const decipher = createDecipheriv('aes-256-gcm', dataKey, input.subarray(ivOffset, tagOffset));
  decipher.setAuthTag(input.subarray(tagOffset, ciphertextOffset));
  return Buffer.concat([decipher.update(input.subarray(ciphertextOffset)), decipher.final()]);
}

function main(args) {
  const [action, keyPath, ...rest] = args;
  if (rest.length || !['encrypt', 'decrypt'].includes(action) || !keyPath) {
    fail('Usage: node rsa-oaep.mjs encrypt PUBLIC_KEY.pem < input > envelope\n' +
         '       node rsa-oaep.mjs decrypt PRIVATE_KEY.pem < envelope > output');
    return;
  }
  const output = action === 'encrypt' ? encrypt(readStdin(), keyPath) : decrypt(readStdin(), keyPath);
  writeFileSync(1, output);
}

try {
  main(process.argv.slice(2));
} catch (error) {
  fail(error instanceof Error ? error.message : 'RSA operation failed');
}
