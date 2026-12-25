"""Verify an authorized RSA SSH login by running hostname once."""
import argparse
import subprocess
import sys
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", help="SSH account@hostname on port 22")
    parser.add_argument("identity", type=Path, help="path to an authorized RSA private key")
    args = parser.parse_args()
    identity = args.identity.expanduser()
    if not identity.is_file():
        parser.error("the identity must be an existing file")

    command = [
        "ssh", "-4", "-T", "-F", "none",
        "-o", "StrictHostKeyChecking=yes",
        "-o", "UpdateHostKeys=no",
        "-o", "HostKeyAlgorithms=rsa-sha2-512",
        "-o", "PubkeyAcceptedAlgorithms=rsa-sha2-512",
        "-o", "PreferredAuthentications=publickey",
        "-o", "IdentitiesOnly=yes",
        "-o", "IdentityAgent=none",
        "-o", "BatchMode=yes",
        "-o", "ConnectTimeout=30",
        "-i", str(identity.resolve()), "--", args.destination, "hostname",
    ]
    try:
        result = subprocess.run(command, stdin=subprocess.DEVNULL,
                                stdout=subprocess.PIPE, timeout=45)
    except FileNotFoundError:
        print("OpenSSH client not found.", file=sys.stderr)
        return 1
    except subprocess.TimeoutExpired:
        print("SSH did not finish within 45 seconds.", file=sys.stderr)
        return 1
    if result.returncode:
        return result.returncode
    if not result.stdout.strip():
        print("Remote hostname command returned empty output.", file=sys.stderr)
        return 1
    print("Authorized RSA SSH login passed. The server returned a hostname.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
