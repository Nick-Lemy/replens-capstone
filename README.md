# RepLens

RepLens is a mobile-friendly research app that estimates repetitions in reserve (RIR) from videos of simultaneous dumbbell curls. Users can review the completed set, compare experimental estimates, and save results. RIR describes how many complete repetitions may remain; it is not a direct measurement of physiological fatigue.

**Live app:** [replens.lemy.dev](https://replens.lemy.dev)

**Repository:** [Nick-Lemy/replens-capstone](https://github.com/Nick-Lemy/replens-capstone)

## Project materials

- [Walkthrough video](https://youtu.be/-ybq-vpknGs)
- [Earlier product technical report (PDF, 5 pages)](https://docs.google.com/document/d/1Rh4gr-WbmZ6Vy0pwLF2HmcjopIbazBuQhyZO31RoJY0/export?format=pdf): a separate earlier assignment, not the final capstone report.

## Quick review path

1. Clone the repository and start the Docker stack below. Guest analysis does not require email-service credentials.
2. Check `/api/health` and `/api/models`, then analyze an approved curl recording.
3. Review repetition counts, availability states, optional confirmed-failure review, and guest history.
4. Run the automated checks. Account route tests need a separate disposable PostgreSQL database.
5. Read [research setup and cohort limitations](training/README.md) and [testing evidence](docs/testing/evaluation-summary.md). Historical records describe the dated runs, not every subsequent revision.

## Technical requirements

| Area | Requirements |
| --- | --- |
| Docker run | Docker Engine and Docker Compose; no host Python, Node or PostgreSQL installation |
| Local development | Python 3.12, Node.js 24, pnpm 11.25.0, FFmpeg and `ffprobe` |
| Backend | FastAPI 0.162, OpenCV 5.0, MediaPipe 1.1, NumPy 2.5 |
| Frontend | React 19, TypeScript 7, Vite 8, Tailwind CSS 4, TanStack Query 5 |
| ML notebooks | JupyterLab and the packages in `training/requirements.txt`, including PyTorch, scikit-learn and Weights & Biases |
| Video | Complete curl set, at most 250 MB and 3 minutes, at least 25 fps; 30 fps or higher recommended |
| Hardware | Phone or camera with a steady view of both arms. The hosted backend runs on an x64 Ubuntu 24.04 VM with 2 vCPUs and 8 GiB RAM. |

The application models are bundled as JSON. The app does not require the notebook dependencies or private training videos. Installing the PWA requires HTTPS or localhost.

## Installation and local run

### Docker Compose

Start Docker Desktop, OrbStack, or another Docker Engine with Compose v2. Clone the project:

```sh
git clone https://github.com/Nick-Lemy/replens-capstone.git
cd replens-capstone
```

Start the frontend, backend and a local PostgreSQL database:

```sh
docker compose up --build
```

Open **http://localhost:5173**. API documentation is at **http://localhost:8000/docs**. The first build downloads the public pose model. PostgreSQL data stays in a Docker volume. Stop the stack with `docker compose down`.

The backend applies database migrations on startup. The frontend waits for the backend health check, so the first launch can take several minutes. Inspect startup without printing private environment files:

```sh
docker compose ps
docker compose logs --tail=80 backend frontend
curl http://localhost:8000/api/health
curl http://localhost:8000/api/models
```

The health response should include `status: "ok"` and `model_available: true`. The models endpoint lists each model's availability. Health alone does not verify a full video analysis or account email delivery.

If either host port is taken, set `REPLENS_FRONTEND_PORT` and `REPLENS_API_PORT` in `.env` before starting Compose.

### Enable accounts in Compose

Guest upload, results, completed-set review and browser-local history work without account credentials. To enable registration, email verification, sign-in, recovery and account history:

```sh
cp compose.env.example .env
openssl rand -hex 32
```

Put the generated value in `JWT_SECRET`. Set your own `RESEND_API_KEY` and `EMAIL_FROM` in `.env`; the sender must use a verified Resend domain. Keep this file private. Apply the configuration:

```sh
docker compose up --build -d
curl http://localhost:8000/api/auth/status
```

The auth status should report `enabled: true` when all required settings are present. This is a configuration check; verify email delivery separately. Compose supplies its local database URL and frontend origin. It does not need production Neon credentials. Use `http://localhost:5173` consistently when testing email links.

### Run without Docker

Install Python 3.12, Node.js 24 and pnpm 11.25.0. Install FFmpeg first: `brew install ffmpeg` on macOS or `sudo apt-get install ffmpeg libgl1` on Ubuntu. Verify `ffmpeg -version` and `ffprobe -version`.

From the repository root:

```sh
python3.12 -m venv training/.venv
source training/.venv/bin/activate
python -m pip install -r app/backend/requirements.txt
python app/backend/setup_models.py
```

Setup downloads the public MediaPipe Heavy pose model and checks its SHA-256 digest. The two Ridge JSON models are already bundled. Private training recordings and PyTorch are not required to run the application.

Start the backend:

```sh
source training/.venv/bin/activate
python -m uvicorn app.backend.main:app --host 127.0.0.1 --port 8000
```

In another terminal, start the frontend:

```sh
cd app/frontend
npm install --global pnpm@11.25.0
pnpm install --frozen-lockfile
pnpm dev
```

Open the app at **http://localhost:5173**. API documentation is at **http://127.0.0.1:8000/docs**. See [app/README.md](app/README.md) for deployment and configuration.

For accounts with separate processes, copy `app/backend/.env.example` to a private `.env.local` in the repository root. Set your local `DATABASE_URL`, a JWT secret of at least 32 characters, `AUTH_FRONTEND_URL`, `RESEND_API_KEY` and `EMAIL_FROM`. Set `FRONTEND_ORIGINS` to the origin you actually open. PostgreSQL URLs use `postgresql+psycopg://USER:PASSWORD@HOST:PORT/DATABASE`; supply your own local values. Load the trusted file and apply migrations before starting Uvicorn:

```sh
source training/.venv/bin/activate
set -a
source .env.local
set +a
python -m alembic -c app/backend/alembic.ini upgrade head
python -m uvicorn app.backend.main:app --host 127.0.0.1 --port 8000
```

Uvicorn does not load `.env` automatically. Skip this account configuration for a guest-only run. For a frontend build hosted separately, set `VITE_API_URL` to the backend origin without `/api` before building, and allow the frontend origin on the backend. Camera access and PWA installation need HTTPS or localhost.

## Review an analysis

1. Use a recording you are permitted to process: one complete simultaneous two-arm dumbbell-curl set, at most 250 MB and three minutes. Use at least 25 fps; 30 fps or higher is recommended. Keep both arms visible and the camera stationary.
2. Choose the file. In **Info → Prediction methods**, select **Speed only** or **Speed + shaking**. Both are experimental Ridge models.
3. Select **Analyze set**. The browser uploads the video and polls a background job. Processing may take minutes. **Cancel analysis** stops the current job; a busy queue returns a retry message.
4. Check the automatic repetition count and inspect individual repetitions. The first three build history. Later estimates may remain **Unavailable** when tracking quality fails; this is distinct from an estimated RIR of zero.
5. Optionally open **Check your rep count**. Observed remaining repetitions can be counted back only after confirming a failure endpoint and that all remaining complete repetitions are visible. A voluntary stop does not establish zero RIR. These reviewed values are separate from model predictions.
6. Save the session and reopen it in **History**. Guests store results and video in that browser. Signed-in users store results/reviews in PostgreSQL; videos remain on the original device. Signing in does not migrate guest history.

The live camera provides provisional repetition counts and pace cues. It does not provide live RIR. A slowdown can reflect rest or intentional tempo, and the model does not take load, training experience, rest, or intended pace as inputs. The application does not determine whether another repetition is safe.

Temporary server uploads are stripped of audio and deleted after processing. Jobs use one bounded in-process worker; a server restart loses unfinished jobs, and multiple replicas do not share job state. See [application details](app/README.md) for storage and deployment boundaries.

## Troubleshooting

| Symptom | Check or action |
| --- | --- |
| Cannot connect to Docker | Start Docker/OrbStack and confirm `docker info` succeeds. |
| Frontend is still waiting | Check `docker compose ps` and backend logs; initial dependency/model downloads need internet access. |
| Host port already in use | Set `REPLENS_FRONTEND_PORT` or `REPLENS_API_PORT` in `.env` and rerun Compose. Use the adjusted URLs. For separate processes, update the Vite proxy with `API_PROXY_TARGET` if the API port changes. |
| Model unavailable or missing | Run `python app/backend/setup_models.py` in the backend environment. Check both bundled JSON files and the models endpoint. Remove an unintended `REPLENS_MODEL_PATH` override. |
| Analysis cannot finish or RIR is unavailable | Check video length, frame rate, framing, light and tracking. An unavailable estimate is an expected quality outcome. |
| MOV uploads but will not play | Some browsers cannot preview HEVC. Create an H.264 MP4 copy using the command below; preserve the original. |
| Camera will not open | Use HTTPS or localhost, grant camera permission, and check browser recording support. |
| Accounts are disabled or verification fails | Check auth status, all account settings, migrations, the sender domain, and whether frontend URLs match. Do not publish secrets in logs or screenshots. |
| Old interface after updating | Accept the PWA update or reload; an installed app can retain its cached shell. |
| Signed-in history has no playable video on another device | Results follow the account; the video stays on the device where it was saved. |

```sh
ffmpeg -i input.MOV -an -c:v libx264 -crf 18 -pix_fmt yuv420p -movflags +faststart output.mp4
```

## Repository structure

```text
app/backend/          FastAPI routes, video processing and model assets
app/frontend/         React pages, components, hooks and API client
training/notebooks/   Data preparation, experiments and results
training/results/     Packaged metrics and validation records
scripts/              Submission and benchmark checks
config/               Deployment configuration
.github/workflows/     CI checks and backend deployment
```

See [training/README.md](training/README.md) for the nine notebooks and their setup. Notebooks 03 to 09 can reproduce saved metrics from packaged numeric results without private videos or retraining.

## Results and limitations

On 33 quality-filtered examples from four people, speed plus candidate shaking reached **2.22 reps MAE**, compared with **2.25** for speed alone, averaging each participant's error equally. This 1.32% difference is fragile and below the proposed 15% target. When each repetition was weighted equally, error increased from **3.02 to 3.07 reps**. The app uses a refit on all accepted examples, which has no separate test score. Predictions remain experimental and can be inaccurate, especially near failure. See [notebook 07](training/notebooks/07_results.ipynb) for the full comparisons.

Video-derived shaking has not been validated as physiological tremor. Wrist speed is normalised image movement, not calibrated metres per second. The original exercise scope changed from squats and bench presses to curls because these were practical to record with available volunteers. These models have not been validated for other exercises.

The proposed two-second end-to-end RIR feedback target was not demonstrated. A historical Azure measurement took 141.76 seconds from accepted upload to completed poll for one 19.43-second clip on a 2-vCPU VM. It is a single workload measurement, not a p95 latency result or a physical-phone benchmark. Needs-survey responses are separate from app acceptance testing; physical-device validation, formal acceptance testing and real email delivery remain evidence gaps in the recorded evaluation.

## Checks

Run from the repository root with the backend environment active:

```sh
python -m pip install -r app/backend/requirements-test.txt
python -m unittest discover -s app/backend/tests -v
python3 scripts/check_submission.py
python3 scripts/validate_research_artifacts.py
```

Without `REPLENS_TEST_DATABASE_URL`, PostgreSQL account/session route tests are explicitly skipped. To include them, start a separate, disposable test database. The following credentials are only for that local throwaway container:

```sh
docker run --detach --rm --name replens-review-tests \
  -e POSTGRES_USER=replens -e POSTGRES_PASSWORD=localtest \
  -e POSTGRES_DB=replens_test -p 127.0.0.1:55432:5432 postgres:16
docker exec replens-review-tests pg_isready -U replens -d replens_test
```

Repeat the readiness check until it accepts connections, then run:

```sh
REPLENS_TEST_DATABASE_URL=postgresql+psycopg://replens:localtest@127.0.0.1:55432/replens_test \
  python -m coverage run --branch \
  --source=app.backend.auth,app.backend.routes,app.backend.services,app.backend.sessions \
  -m unittest discover -s app/backend/tests -v
python -m coverage report -m
docker stop replens-review-tests
```

The route tests apply migrations and **truncate account/session tables**. Use only the disposable database; never point them at development or production data. Coverage reflects this run and the stated modules. Synthetic pipeline tests do not establish pose accuracy, physiological validity, or real-video performance.

Frontend build and browser fixture checks:

```sh
cd app/frontend
pnpm install --frozen-lockfile
pnpm build
pnpm exec playwright install chromium webkit
pnpm test:e2e
```

On Linux, use `pnpm exec playwright install --with-deps chromium webkit` to install browser system dependencies. Fixture journeys simulate API responses. The mobile projects emulate an iPhone viewport in Chromium/WebKit; they are not physical-device tests. Live-backend cases are skipped unless explicitly enabled. HTML results are written to `app/frontend/playwright-report/`; failure traces/screenshots go to `app/frontend/test-results/`. Both directories are ignored by Git.

For a real local API invalid-video smoke check, run from `app/frontend`:

```sh
PLAYWRIGHT_LIVE_API=1 PLAYWRIGHT_PYTHON="$PWD/../../training/.venv/bin/python" \
  pnpm test:e2e tests/browser/live-backend.spec.ts --project=chromium-desktop
```

The runner starts a guest-only local API with account settings unset. To include the valid-video journey, also set `PLAYWRIGHT_REAL_CLIP` to an absolute path to an approved local recording. Private-clip runs disable screenshots, traces and video capture. The valid-clip journey checks the selected model, a positive repetition count, result length and consistent history/available/unavailable states. It does not measure a latency percentile or prediction accuracy.

[GitHub Actions](.github/workflows/check.yml) configures artifact checks, disposable-PostgreSQL backend tests, coverage, the frontend build and browser fixtures. It is configured to retain backend logs/coverage and browser logs, HTML reports and available failure traces as run artifacts for 14 days, including on test failure. Consult an actual run for results; this configuration is not evidence of CI execution. [Historical validation records](training/results/refactor_validation.json) and [test traceability](docs/testing/traceability.md) describe earlier checks and their limits. See the [December 2 revision and local checks](docs/testing/final-submission-results.md) for the final-submission code pass.
