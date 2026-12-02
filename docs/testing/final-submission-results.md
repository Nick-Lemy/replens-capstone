# Final-submission code changes and local verification

Evidence date: 2 December 2026, Africa/Kigali. These local checks were recorded against the combined working tree, before its changes were split into focused pull requests, based on `f1d54431cf7f5fe0ff72956187ce2d5f095a56a1`. They are separate from the November evaluation. No new participant study, physical-phone test, or hosted benchmark was conducted. The Google Docs report was not edited during this code pass.

## Feedback and implementation

| Feedback | Change and location | Evidence and limit |
| --- | --- | --- |
| Distinguish RIR from physiological fatigue | AnalyzePage, InfoPage, AuthLayout, ModelMetadata and the renamed RirEstimate component now describe experimental remaining-repetition estimates. | Frontend build and Chromium/WebKit fixture checks passed. This is a terminology correction, not improved model accuracy. |
| Do not attribute every slowdown to fatigue or tell a resting user to accelerate | LiveCamera describes slower recent reps neutrally and explains that live count/pace are provisional. | The new `live-counter.spec.ts` checks five synthetic cycles, slowing, lost tracking and recovery in all three browser projects. It does not test a physical camera or prove live counting accuracy. |
| Explain omitted personal and exercise factors | InfoPage and ModelMetadata identify load, training experience, rest and intended pace as factors not supplied as model inputs. ModelSelector defines shaking as a video-derived feature without physiological validation. | These limits describe the existing model contract. No new inputs, training or validation were added. |
| Strengthen the weak core-pipeline checks | Six new analysis tests run the real rep detector, signal features and bundled predictors on synthetic pose/motion tables. Four new landmark tests exercise geometry, translation, visibility and degenerate joints. | Both models respect the initial history requirement; bad tracking and low visibility withhold estimates while preserving detected counts. Pose/video decoding is replaced in the synthetic analysis tests. |
| Show identifiable test outputs | Dated backend, browser, build and artifact logs are retained with this revision. The optional real-video browser test now asserts selected model, count consistency and availability states. | Local results are recorded below. They do not establish prediction accuracy, real email delivery or user acceptance. |
| Preserve failure evidence | The invalid-video smoke test's overly broad text selector was corrected. CI is configured to retain logs, coverage, browser reports and available failure traces for 14 days. | The original selector failure and passing retest are preserved. The modified CI workflow has not been run on GitHub in this session. Artifact configuration follows the [official upload action](https://github.com/actions/upload-artifact). |
| Give moderators complete setup instructions | Root README now covers cloning, Compose and separate-process setup, accounts, migrations, analysis/review/history, test databases, browser checks and troubleshooting. | Compose configuration parsed successfully. A fresh application-image build and full Compose-stack launch were not performed in this pass. |

The model bundles, coefficients, feature order, preprocessing and historical research results were preserved. No additional exercises or physiological interpretations were introduced.

## Observed final checks

All evidence links below are relative to this repository. Evidence files are under `training/results/final_submission_20261202/`. Saved text logs have trailing whitespace removed and a final newline added; their substantive content is unchanged.

| Check | Observed result | Record |
| --- | --- | --- |
| Full backend discovery with branch tracking enabled | 45 passed, zero skipped, zero failed, against disposable PostgreSQL 16 on loopback port 55432; email mocked. | [Backend log](../../training/results/final_submission_20261202/backend-tests.log) |
| Coverage for auth, routes, services and sessions | 66% combined coverage. Analysis orchestration 100%, landmark extraction 98%, linear predictor 83%, motion features 38%, pose tracking 9%. | [Coverage text](../../training/results/final_submission_20261202/backend-coverage.log), [machine-readable coverage](../../training/results/final_submission_20261202/backend-coverage.json) |
| Browser fixture/synthetic-counter suite | 21 passed, six opt-in live cases skipped, zero failed. Desktop Chromium, emulated iPhone Chromium and emulated iPhone WebKit. | [Browser log](../../training/results/final_submission_20261202/browser-tests.log) |
| Real local API in desktop Chromium | Both checks passed: corrupt-upload failure and recovery; approved curl recording reached results with the selected speed-plus-transverse model and consistent rep/status fields. | [Live API retest](../../training/results/final_submission_20261202/live-backend-tests.log) |
| Frontend production build | Passed; existing bundle-size warning above 500 kB remains. | [Build log](../../training/results/final_submission_20261202/frontend-build.log) |
| Submission syntax/private-output/model-provenance check | Passed. | [Submission check](../../training/results/final_submission_20261202/submission-check.log) |
| Frozen research-artifact recomputation | Passed: 33 matched examples, four people, approximately 2.25 vs 2.22 participant-averaged MAE; 15% target not met. | [Artifact check](../../training/results/final_submission_20261202/research-artifacts.log) |
| Compose configuration | `docker compose config --quiet` returned exit code 0. | Configuration check only; not a full-stack runtime test. |

The local machine used Python 3.12.14, Node 26.8.1 and pnpm 11.25.0 on arm64 macOS. CI targets Node 24; this local run does not independently establish Node 24 compatibility. [Environment and source-file inventory](../../training/results/final_submission_20261202/environment.json) identify the tested source files. The inventory describes that combined revision, not an individual pull request in isolation. Generated source digests were omitted from the published metadata after a generic high-entropy scanner flagged the provenance file.

The real-video browser journey took 19.6 seconds including browser actions, upload, processing and polling. This is one local integration journey, not backend-only processing latency, a physical-phone measurement, a percentile, or evidence that the two-second target was achieved. It did not compare predictions with reviewed RIR labels. Private-clip runs disabled screenshots, traces and video recordings; the source recording was neither changed nor copied into these evidence files.

## Initial problems and retests

- Before OrbStack started, discovery completed with seven PostgreSQL tests skipped. Those [initial results](../../training/results/final_submission_20261202/backend-tests-without-postgres.log) are superseded by the 45-test PostgreSQL-backed run above. Do not combine their coverage percentages.
- The initial frontend build encountered pnpm's automatic dependency check under restricted networking. The existing dependencies supported a build with the check disabled. The locked Playwright dependency was subsequently installed from the local cache, and the normal `pnpm build` and browser commands passed outside that restriction. The [initial build attempt](../../training/results/final_submission_20261202/frontend-build-initial-attempt.log) and [dependency installation](../../training/results/final_submission_20261202/frontend-install.log) remain available. No package manifest or lockfile was changed.
- The first real-API run passed the valid-video journey but failed the corrupt-upload test because its locator matched both a preview warning and ordinary upload text. The [original run](../../training/results/final_submission_20261202/live-backend-initial-attempt.log) and [error context](../../training/results/final_submission_20261202/live-backend-initial-failure.md) are retained. The test now waits for the actual analysis-failure notice and an enabled retry button. Both checks passed on retest; the backend error trace for the deliberately corrupt upload is expected negative-test output.

## Interpretation limits

High coverage of the analysis orchestration and landmark geometry does not validate MediaPipe detections or the complete optical-flow pipeline. Pose tracking and motion tracking remain weakly covered in this unit-test run. The one real-video journey provides additional functional evidence outside that coverage measurement. No claim of physiological tremor detection, reliable RIR, injury prevention, physical-phone compatibility, user acceptance, or production load capacity follows from these checks.
