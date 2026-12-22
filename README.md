# CSC418 DevOps — Assignment Submission Portal (Lab Final)

Containerised **Assignment Submission Portal** built with **Node.js / Express**, **Docker**, **Docker Compose**, and **Jenkins CI/CD**.

## Student & Repository Info
- **Student:** M.Sheraz Ijaz (`FA23-BSE-065`)
- **Course:** CSC418 DevOps — Lab Final Examination
- **GitHub Repository:** `https://github.com/sherazijaz5041-glitch/devops-midterm`
- **Docker Hub Image:** `https://hub.docker.com/r/sheraz112/devops-portal`

## Environment Variables
| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `DATA_DIR` | `./data` (Docker: `/data`) | Directory where `submissions.json` is stored |
| `PORT` | `3000` | Port the server listens on (always binds to `0.0.0.0`) |
| `HOST_PORT` | `3001` | Host port mapped by Docker Compose (`3001:3000`) |

---

## Method 1: Dockerfile (`docker build` / `docker run`)

### Build the image
```powershell
docker build -t sheraz112/devops-portal:latest .
```

### Run the automated tests inside a container
```powershell
docker run --rm --name portal-test sheraz112/devops-portal:latest npm test
```

### Start the portal with a named volume
```powershell
docker volume create csc418_portal_data
docker run -d --name assignment-portal `
  -p 3001:3000 `
  -e DATA_DIR=/data `
  -e PORT=3000 `
  -v csc418_portal_data:/data `
  sheraz112/devops-portal:latest
```

### Prove persistence across container removal
```powershell
# 1. Save a submission via UI (http://localhost:3001) or API
Invoke-RestMethod -Uri "http://localhost:3001/api/submissions" -Method Post `
  -ContentType "application/json" `
  -Body '{"studentName":"M.Sheraz Ijaz","regNo":"FA23-BSE-065","assignmentTitle":"Lab Final","submissionUrl":"https://github.com/sherazijaz5041-glitch/devops-midterm"}'

# 2. Remove and recreate container using the same named volume
docker rm -f assignment-portal
docker run -d --name assignment-portal -p 3001:3000 -e DATA_DIR=/data -e PORT=3000 -v csc418_portal_data:/data sheraz112/devops-portal:latest

# 3. Verify the submission is still listed
Invoke-RestMethod -Uri "http://localhost:3001/api/submissions"
```

---

## Method 2: Docker Compose (`compose.yaml`)

### Start the portal (builds automatically)
```powershell
docker compose up -d
```

### Run the automated tests via the Compose test service
```powershell
docker compose --profile test run --rm tests
```

### Prove persistence across `docker compose down` / `up -d`
```powershell
docker compose down
docker compose up -d
Invoke-RestMethod -Uri "http://localhost:3001/api/submissions"
```

> **Note:** `docker compose down` stops and removes containers/networks while keeping the named volume `csc418_portal_data` intact. Running **`docker compose down -v`** **deletes the named volume as well**, permanently erasing all saved submissions.

### Inspect the named volume
```powershell
docker volume ls
docker volume inspect csc418_portal_data
```

---

## Jenkins Pipeline (`Jenkinsfile`)
The pipeline runs automatically on every GitHub push (via webhook):
1. **Check Docker Environment** — prints `docker version` and `docker compose version`, sets commit SHA tag.
2. **Build** — builds `sheraz112/devops-portal:<commit-sha>` from `Dockerfile`.
3. **Test with Docker** — runs Jest tests inside `docker run --rm`, outputs `test-reports/docker-junit.xml`.
4. **Test with Compose** — runs Jest tests via `docker compose --profile test run --rm tests`, outputs `test-reports/compose-junit.xml`.
5. **Push Image to Docker Hub (Bonus)** — logs in with Jenkins credential `dockerhub-creds` and pushes the commit-SHA-tagged image.
6. **Deploy** — deploys/updates the `portal` service with `docker compose up -d --no-build portal` attached to `csc418_portal_data`.
7. **Health Check (Bonus)** — waits until container health is `healthy` and `http://localhost:3001/api/health` returns HTTP `200`; fails the build otherwise.

> Failing tests fail the build immediately, skip Push/Deploy/Health Check, leave the running portal and its volume untouched, publish JUnit results, and remove temporary test containers.

---

## Local Tests (Midterm 3 Cases — Isolated Temp Storage)
```powershell
npm test
```
The test suite uses `os.tmpdir()` via `process.env.DATA_DIR` so tests never write to the portal's real data directory.
