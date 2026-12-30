"""Loopback-only development server with an editor key stored outside the web root."""

import os
import secrets
from pathlib import Path

import uvicorn


def main():
    if not os.getenv("KAMPUS_ADMIN_TOKEN"):
        folder = Path(".local")
        folder.mkdir(mode=0o700, exist_ok=True)
        path = folder / "admin-token.txt"
        if not path.exists():
            path.write_text(secrets.token_urlsafe(32), encoding="ascii")
            path.chmod(0o600)
        os.environ["KAMPUS_ADMIN_TOKEN"] = path.read_text(encoding="ascii").strip()
        print("Local editor key in .local/admin-token.txt")
    uvicorn.run("api.main:app", host="127.0.0.1", port=8000)


if __name__ == "__main__":
    main()
