"""Analysis integration checks with synthetic pose/motion, without video decoding."""

import unittest
from pathlib import Path
from unittest.mock import Mock, patch

import numpy as np
import pandas as pd

from app.backend.services.analysis import analyze


class AnalysisPipelineTests(unittest.TestCase):
    def setUp(self):
        self.fps = 30
        times = np.arange(0, 12, 1 / self.fps)
        lift = (1 - np.cos(np.pi * times)) / 2
        self.frames = pd.DataFrame({"time_s": times})
        self.flow = pd.DataFrame({
            "time_s": times,
            "dt": 1 / self.fps,
            "shoulder_px": 100.0,
            "camera_inliers": 1.0,
            "background_error_px": 0.2,
        })
        for side in ("left", "right"):
            self.frames[f"{side}_wrist_y"] = -0.2 * lift
            self.frames[f"{side}_upper_arm"] = 0.2
            self.frames[f"{side}_flexion"] = 20 + 100 * lift
            self.flow[f"{side}_dx"] = 2 * np.sin(np.pi * times)
            self.flow[f"{side}_dy"] = 0.3 * np.sin(2 * np.pi * 6 * times)

    def run_analysis(self, choice="speed_shaking"):
        progress = Mock()
        with patch(
            "app.backend.services.analysis.track_pose",
            return_value=(
                self.frames.copy(), self.fps,
                {False: self.flow.copy(), True: self.flow.copy()},
            ),
        ) as tracking:
            result = analyze(Path("synthetic.mp4"), progress, lambda: False, choice)
        expected_modes = (False,) if choice == "speed_only" else (False, True)
        self.assertEqual(tracking.call_args.kwargs["motion_modes"], expected_modes)
        progress.assert_called_with(98, "Preparing your results")
        return result

    def test_detected_curls_reach_both_bundled_models_after_fourth_rep(self):
        for choice, family in (
            ("speed_only", "ridge_speed_only"),
            ("speed_shaking", "ridge_speed_transverse"),
        ):
            with self.subTest(model=choice):
                result = self.run_analysis(choice)
                self.assertEqual(result["rep_count"], 6)
                self.assertEqual(result["model_choice"], choice)
                self.assertEqual(result["model"]["family"], family)
                self.assertFalse(result["model"]["evaluated_refit"])
                self.assertIsNone(result["prediction_unavailable_reason"])
                self.assertEqual(result["tracking_coverage"], 1.0)
                for rep in result["reps"][:3]:
                    self.assertIsNone(rep["rir"])
                    self.assertEqual(rep["prediction_status"], "building_history")
                for rep in result["reps"][3:]:
                    self.assertTrue(np.isfinite(rep["rir"]))
                    self.assertEqual(rep["prediction_status"], "available")
                    self.assertIsNone(rep["prediction_reason"])

    def test_motion_gap_preserves_count_but_withholds_estimates_with_reasons(self):
        missing = self.flow.time_s.between(5, 5.2)
        self.flow.loc[missing, ["left_dx", "left_dy", "right_dx", "right_dy"]] = np.nan
        for choice in ("speed_only", "speed_shaking"):
            with self.subTest(model=choice):
                result = self.run_analysis(choice)
                self.assertEqual(result["rep_count"], 6)
                for rep in result["reps"][3:]:
                    self.assertIsNone(rep["rir"])
                    self.assertEqual(rep["prediction_status"], "unavailable")
                    self.assertIn("tracking gap", rep["prediction_reason"])
                self.assertIsNotNone(result["prediction_unavailable_reason"])

    def test_low_visibility_preserves_detected_reps_without_predicting_rir(self):
        self.frames["right_flexion"] = np.nan
        result = self.run_analysis()
        self.assertEqual(result["rep_count"], 6)
        self.assertEqual(result["tracking_coverage"], 0.0)
        self.assertIsNone(result["model"])
        self.assertTrue(all(rep["rir"] is None for rep in result["reps"]))
        self.assertIn("visibility", result["prediction_unavailable_reason"])
        self.assertTrue(any("Both arms" in warning for warning in result["warnings"]))

    def test_stationary_arms_return_no_reps_or_invented_predictions(self):
        for side in ("left", "right"):
            self.frames[f"{side}_wrist_y"] = -0.1
            self.frames[f"{side}_flexion"] = 30.0
        result = self.run_analysis()
        self.assertEqual(result["rep_count"], 0)
        self.assertEqual(result["reps"], [])
        self.assertIsNone(result["model"])
        self.assertIn("No complete curls", result["prediction_unavailable_reason"])

    def test_short_set_reports_history_requirement(self):
        self.frames = self.frames.loc[self.frames.time_s < 6].copy()
        result = self.run_analysis()
        self.assertEqual(result["rep_count"], 3)
        self.assertTrue(all(rep["rir"] is None for rep in result["reps"]))
        self.assertIn("4 completed reps", result["prediction_unavailable_reason"])

    def test_model_failure_keeps_detected_reps_and_reports_unavailability(self):
        with patch(
            "app.backend.services.analysis.predictor.predict",
            side_effect=RuntimeError("The prediction model is missing."),
        ):
            result = self.run_analysis()
        self.assertEqual(result["rep_count"], 6)
        self.assertTrue(all(rep["rir"] is None for rep in result["reps"]))
        self.assertEqual(result["prediction_unavailable_reason"], "The prediction model is missing.")
