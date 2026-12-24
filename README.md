# RSA OAEP for software and clusters

A small Node.js command-line utility that encrypts bytes with an RSA public key and decrypts them with the matching RSA private key. It can run directly or on a cluster. Other software can call it and pass data over standard input and output.

## Key roles

- Encrypt with a publicly available PEM RSA public key.
- Decrypt with the corresponding private key, kept on the machine or cluster doing the decryption.

A public key cannot decrypt the ciphertext. If you need private-key signing and public-key verification, that is a different operation.

## Format and algorithms

RSA-OAEP with SHA-256 wraps a fresh 256-bit AES key. AES-256-GCM encrypts the input and authenticates it. This supports input larger than RSA's direct plaintext limit. The binary envelope starts with `RSAOAEP1`, a two-byte wrapped-key length, the wrapped key, a 12-byte nonce, a 16-byte authentication tag and the ciphertext.

The utility buffers one input in memory before writing output. It writes no plaintext during decryption until the authentication check succeeds. Use a maintained system Node.js release. No third-party packages are needed.

## Local use

```sh
node rsa-oaep.mjs encrypt recipient-public.pem < message.bin > message.rsaoaep
node rsa-oaep.mjs decrypt recipient-private.pem < message.rsaoaep > message.bin
```

Use a passphrase-protected private key by setting `RSA_OAEP_PASSPHRASE` in the process environment. Avoid placing passphrases in command arguments.

## Cluster use

Install this repository and Node.js on the cluster. Keep the private key on that cluster and give the calling software the cluster command. For an SSH host alias named `crypto-cluster`:

```sh
ssh crypto-cluster 'node /opt/rsa-oaep/rsa-oaep.mjs encrypt /keys/recipient-public.pem' < message.bin > message.rsaoaep
ssh crypto-cluster 'node /opt/rsa-oaep/rsa-oaep.mjs decrypt /keys/recipient-private.pem' < message.rsaoaep > message.bin
```

Any software that can launch a process and stream standard input and output can use the same interface. Configure SSH access and the private key on the cluster according to your environment. This repository does not include or transmit keys.

## Self-test

```sh
bash rsa-oaep.sh
```

The self-test creates an ephemeral RSA key, encrypts a fixed message, decrypts it and compares the bytes. It requires Bash and OpenSSL 3.
