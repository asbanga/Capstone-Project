
## Trying out auth (first time)

Accounts and login are working on the backend. You can test them from the terminal before the frontend is connected. The scripts send the same requests the frontend will.

### 1. Start everything

Open **two terminals**, both in `backend/`.

**Terminal 1** (database + server):

```bash
docker compose up -d
uv run alembic upgrade head      # creates the users table if you don't have it yet
uv run fastapi dev app/main.py
```

Leave it running. Any errors (tracebacks) show up here.

**Terminal 2**: quick check:

```bash
curl http://localhost:8000/api/v1/health
# {"status":"ok"}
```

### 2. Sign up and log in by hand: `try_auth.py`

```bash
cd backend
uv run python testing_scripts/try_auth.py
```

You'll get a menu:

```
1) Sign up   2) Log in   3) Check /me with current token   4) Log out   q) Quit
```

| Option | What it does |
|---|---|
| **1 Sign up** | Asks for email, password (hidden while typing, 8+ characters), and display name. Calls `POST /auth/register`. |
| **2 Log in** | Asks for email and password. Calls `POST /auth/login`. |
| **3 Check /me** | Calls `GET /auth/me` with the token from your last sign-up/login. Confirms the token works. |
| **4 Log out** | Forgets the token. Option 3 should then return 401. |

Each request prints the HTTP status and the JSON body. A successful sign-up looks like:

```
  -> HTTP 201
  {
    "user": { "id": "u_...", "email": "you@example.com", "display_name": "You" },
    "access_token": "eyJ..."
  }
```

Every error has the shape `{"error": "..."}`. This is what the frontend will receive too.

**Things worth trying:**

| Try this | Expected |
|---|---|
| Sign up with an email that's already registered | **409** |
| Log in with your email in UPPERCASE | **200** (emails are stored lowercase) |
| Wrong password, or an email that doesn't exist | **401**, same message for both (on purpose) |
| Password under 8 characters, or a malformed email | **422** |
| Option 3 after option 4 | **401** |


