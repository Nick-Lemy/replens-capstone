"""Geometry and visibility checks using synthetic MediaPipe-shaped landmarks."""

import unittest
from types import SimpleNamespace

import numpy as np

from app.backend.services.pose_landmarks import extract_landmarks


class PoseLandmarkTests(unittest.TestCase):
    def pose(self):
        points = [SimpleNamespace(x=0.0, y=0.0, visibility=1.0) for _ in range(33)]
        for shoulder, elbow, wrist, x in ((11, 13, 15, 0.3), (12, 14, 16, 0.7)):
            points[shoulder].x, points[shoulder].y = x, 0.2
            points[elbow].x, points[elbow].y = x, 0.4
            points[wrist].x, points[wrist].y = x, 0.6
        return SimpleNamespace(pose_landmarks=[points])

    def test_missing_pose_returns_missing_values(self):
        row = extract_landmarks(SimpleNamespace(pose_landmarks=[]))
        self.assertTrue(row)
        self.assertTrue(all(np.isnan(value) for value in row.values()))

    def test_geometry_is_relative_to_shoulder_and_translation_invariant(self):
        pose = self.pose()
        row = extract_landmarks(pose)
        self.assertAlmostEqual(row["shoulder_width"], 0.4)
        self.assertAlmostEqual(row["left_flexion"], 0.0)
        self.assertAlmostEqual(row["left_upper_arm"], 0.2)
        self.assertAlmostEqual(row["left_wrist_y"], 0.4)
        for point in pose.pose_landmarks[0]:
            point.x += 0.1
            point.y += 0.05
        shifted = extract_landmarks(pose)
        for key in row:
            if "shoulder_" not in key:
                self.assertAlmostEqual(row[key], shifted[key], places=6)

    def test_occluded_wrist_withholds_only_that_arm(self):
        pose = self.pose()
        pose.pose_landmarks[0][15].visibility = 0.59
        row = extract_landmarks(pose)
        self.assertTrue(np.isnan(row["left_flexion"]))
        self.assertTrue(np.isnan(row["left_wrist_y"]))
        self.assertTrue(np.isfinite(row["right_flexion"]))
        self.assertAlmostEqual(row["shoulder_width"], 0.4)

    def test_coincident_joints_do_not_produce_a_finite_elbow_angle(self):
        pose = self.pose()
        pose.pose_landmarks[0][13].y = 0.2
        row = extract_landmarks(pose)
        self.assertTrue(np.isnan(row["left_flexion"]))
        self.assertTrue(np.isfinite(row["right_flexion"]))
