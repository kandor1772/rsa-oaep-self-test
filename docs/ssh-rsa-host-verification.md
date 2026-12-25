# SSH checks for RSA-OAEP cluster jobs

The [cluster example](../README.md#cluster-use) depends on a working SSH connection. SSH checks the server identity before the user can sign in and run the utility. An RSA SSH key and an RSA-OAEP application key serve different purposes.

## Procedure

1. Use [ssh-keygen](https://man.openbsd.org/ssh-keygen) to look up the expected server key in the SSH client's trust file.
2. Connect with [strict host checking](https://man.openbsd.org/ssh_config#StrictHostKeyChecking) enabled. If the presented host key differs from the saved key, verify it independently with the server administrator before changing the trust file.
3. If the connection times out before the handshake, check service availability. The client cannot verify a host key at that stage.
4. After host verification succeeds, check the server's advertised user signature algorithms. When using an RSA login key, confirm that the server and client share an RSA-SHA2 signature such as `rsa-sha2-512`.
5. Confirm the authorized account can run a simple remote command before starting a cluster job.

## Results

Initial attempts timed out before SSH authentication. A later attempt reached the server but the first RSA login-key probe reported no mutual signature algorithm. On the successful retry, the server advertised `ssh-ed25519,rsa-sha2-512,rsa-sha2-256`. The client verified the saved RSA host key and authenticated with the spare RSA login key, signing with `rsa-sha2-512`. A remote hostname command returned successfully.

The observed SSH login used RSA public-key authentication with an RSA-SHA2 signature. It did not break RSA or demonstrate a vulnerability. The RSA-OAEP utility was not invoked by this SSH check.
