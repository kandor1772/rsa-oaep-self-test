# SSH checks for RSA-OAEP cluster jobs

The [cluster example](../README.md#cluster-use) depends on a working SSH connection. SSH checks the server identity before the user can sign in and run the utility. An RSA SSH key and an RSA-OAEP application key serve different purposes.

## Procedure

1. Use [ssh-keygen](https://man.openbsd.org/ssh-keygen) to look up the expected server key in the SSH client's trust file.
2. Connect with [strict host checking](https://man.openbsd.org/ssh_config#StrictHostKeyChecking) enabled. If the presented host key differs from the saved key, verify it independently with the server administrator before changing the trust file.
3. If the connection times out before the handshake, check service availability. The client cannot verify a host key at that stage.
4. After host verification succeeds, check the server's advertised user signature algorithms. When using an RSA login key, confirm that the server and client share an RSA-SHA2 signature such as `rsa-sha2-512`.
5. Confirm the authorized account can run a simple remote command before starting a cluster job.

## Results

| Check | Observation |
| --- | --- |
| SSH availability | Early connections timed out. A later connection completed the handshake. The cause of the timeouts was undetermined. |
| RSA signature negotiation | In an early attempt, the server advertised only `ssh-ed25519` for user authentication. The RSA client reported no mutual signature algorithm. A later session advertised `ssh-ed25519,rsa-sha2-512,rsa-sha2-256`. |
| Authorized RSA spare | The client verified the saved RSA host key. Its debug log recorded the client signing with `rsa-sha2-512`. The server accepted the login and returned a hostname. |
| Unlisted key | The same account rejected a fresh, unlisted Ed25519 key with `Permission denied (publickey)`. This control covered one Ed25519 key. |
| RSA-OAEP round trip | In Ubuntu, the [OpenSSL self-test](../rsa-oaep.sh) generated a disposable 2048-bit RSA key, encrypted a fixed message with OAEP using SHA-256 for both OAEP and MGF1, and decrypted it with the matching private key. The recovered bytes matched the input. |

The SSH result demonstrates access with an authorized credential. The OAEP result demonstrates correct decryption with the matching private key for one test message. Neither experiment demonstrated an authentication bypass or private-key recovery.

## Reproduce the checks

On a client with Python 3 and OpenSSH, supply a real DNS name and an RSA identity already authorized by the server. The [Python SSH check](../scripts/check_ssh_spare.py) uses IPv4 on port 22 and requires a previously verified RSA host key in the client's standard trust records. It runs in batch mode with the agent disabled, so the identity must be usable without a prompt. It ignores SSH config aliases. It prints a success message only when the remote command exits successfully and returns a nonempty hostname.

```sh
python3 scripts/check_ssh_spare.py account@host.example /path/to/authorized-rsa-key
```

To repeat the independent encryption check on Linux or macOS with Bash and OpenSSL 3, run this command from the repository root.

```sh
bash rsa-oaep.sh
```
