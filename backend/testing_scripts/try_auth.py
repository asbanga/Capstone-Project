"""Interactive auth tester: acts like the front end's sign-up / login forms.

Start the server first:  uvicorn app.main:app --reload
Then run:               python try_auth.py
Uses only the standard library, so no extra installs.
"""
import json
import os
import urllib.error
import urllib.request
from getpass import getpass

BASE = os.environ.get("BASE", "http://127.0.0.1:8000/api/v1")


def call(method, path, body=None, token=None):
    """Send a request and return (status_code, parsed_json)."""
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(BASE + path, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req) as resp:
            return resp.status, json.loads(resp.read() or b"{}")
    except urllib.error.HTTPError as e:  # 4xx/5xx still have a JSON body
        return e.code, json.loads(e.read() or b"{}")
    except urllib.error.URLError:
        raise SystemExit(f"Can't reach {BASE}. Is uvicorn running?")


def show(status, data):
    print(f"\n  -> HTTP {status}")
    print("  " + json.dumps(data, indent=2).replace("\n", "\n  ") + "\n")


def sign_up():
    print("\n--- Sign up ---")
    body = {
        "email": input("Email: "),
        "password": getpass("Password (hidden, min 8 chars): "),
        "display_name": input("Display name: "),
    }
    status, data = call("POST", "/auth/register", body)
    show(status, data)
    return data.get("access_token")


def log_in():
    print("\n--- Log in ---")
    body = {"email": input("Email: "), "password": getpass("Password (hidden): ")}
    status, data = call("POST", "/auth/login", body)
    show(status, data)
    return data.get("access_token")


def who_am_i(token):
    print("\n--- /auth/me ---")
    if not token:
        print("(no token yet, so this should come back 401)")
    show(*call("GET", "/auth/me", token=token))


def main():
    print(f"Talking to {BASE}")
    token = None
    actions = {"1": sign_up, "2": log_in}
    while True:
        print("1) Sign up   2) Log in   3) Check /me with current token   4) Log out   q) Quit")
        choice = input("> ").strip().lower()
        if choice in actions:
            new_token = actions[choice]()
            if new_token:
                token = new_token
                print("  (token saved for /me)\n")
        elif choice == "3":
            who_am_i(token)
        elif choice == "4":
            token = None
            print("  (token cleared)\n")
        elif choice == "q":
            break


if __name__ == "__main__":
    main()
