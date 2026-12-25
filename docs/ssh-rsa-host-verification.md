# SSH checks for RSA-OAEP cluster jobs

The [cluster example](../README.md#cluster-use) depends on a working SSH connection. SSH checks the server identity before the user can sign in and run the utility. An RSA host key and an RSA-OAEP application key serve different purposes.

## Procedure

1. Use [ssh-keygen](https://man.openbsd.org/ssh-keygen) to look up the expected server key in the SSH client's trust file.
2. Connect with [strict host checking](https://man.openbsd.org/ssh_config#StrictHostKeyChecking) enabled. If the presented RSA key differs from the saved key, verify the current key independently with the server administrator before changing the trust file.
3. If the connection times out before the handshake, check service availability. The client cannot verify a host key at that stage.
4. After host verification succeeds, confirm that the authorized account can run a simple remote command before starting a cluster job.

## Results

Two connection attempts ended at different stages. One stopped at RSA host verification because the key differed from the saved entry. The other timed out before the SSH handshake. Neither reached user authentication. No remote RSA-OAEP operation ran, so these results do not evaluate the encryption utility or the user's login key.
