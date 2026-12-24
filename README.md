# RSA OAEP self-test

This shell script creates a temporary RSA-2048 key pair, encrypts a fixed test message with RSA-OAEP and SHA-256, decrypts it with the matching private key, and compares the recovered bytes. It checks that the local OpenSSL installation can complete a round trip.

It accepts no keys or ciphertext from the user and does not decrypt outside the temporary test. The generated files are removed when the script exits.

## Run

Requires Bash and OpenSSL 3 on macOS or Linux.

```sh
bash rsa-oaep.sh
```

A successful run prints `RSA-2048 OAEP-SHA256 passed.`
