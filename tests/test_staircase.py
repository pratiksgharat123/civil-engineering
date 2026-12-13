import unittest

from staircase import design_advanced_staircase, design_staircase


class StaircaseDesignTests(unittest.TestCase):
    def test_default_three_metre_flight(self):
        design = design_staircase(3000)

        self.assertEqual(design.number_of_risers, 17)
        self.assertEqual(design.number_of_treads, 16)
        self.assertAlmostEqual(design.riser_height_mm, 176.470588, places=5)
        self.assertAlmostEqual(design.tread_depth_mm, 277.058824, places=5)
        self.assertAlmostEqual(design.twice_riser_plus_tread_mm, 630.0)

    def test_explicit_tread_depth(self):
        design = design_staircase(3000, 150, 300)

        self.assertEqual(design.number_of_risers, 20)
        self.assertEqual(design.number_of_treads, 19)
        self.assertEqual(design.riser_height_mm, 150)
        self.assertEqual(design.total_going_mm, 5700)
        self.assertEqual(design.twice_riser_plus_tread_mm, 600)

    def test_rejects_non_positive_dimensions(self):
        with self.assertRaisesRegex(ValueError, "floor_height_mm"):
            design_staircase(0)
        with self.assertRaisesRegex(ValueError, "preferred_riser_mm"):
            design_staircase(3000, -175)
        with self.assertRaisesRegex(ValueError, "tread_depth_mm"):
            design_staircase(3000, 175, 0)

    def test_advanced_reinforced_concrete_design(self):
        design = design_advanced_staircase(
            floor_height_mm=3000,
            preferred_riser_mm=150,
            tread_depth_mm=300,
            width_mm=1000,
            waist_slab_mm=150,
            live_load_kn_m2=3,
            finishes_kn_m2=1,
        )

        self.assertEqual(design.geometry.number_of_risers, 20)
        self.assertGreater(design.factored_load_kn_m2, 0)
        self.assertGreater(design.design_moment_kn_m_per_m, 0)
        self.assertGreater(design.required_steel_mm2_per_m, 0)
        self.assertGreater(design.main_bar_spacing_mm, 0)
        self.assertLessEqual(design.main_bar_spacing_mm, 300)
        self.assertTrue(design.checks["riser"])
        self.assertTrue(design.checks["tread"])


if __name__ == "__main__":
    unittest.main()
