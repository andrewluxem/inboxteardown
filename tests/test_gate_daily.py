import unittest

from social.daily.gate_daily import collect_specimen_urls


class SpecimenURLTests(unittest.TestCase):
    def test_tracker_snapshot_skips_table_headers_and_keeps_specimens(self):
        episode = {
            "format": "Tracker Snapshot",
            "slides": [
                {"type": "cover", "specimen": {"src": "cover.png"}},
                {"type": "tracker-pulse"},
                {
                    "type": "tracker-table",
                    "columns": ["Brand", "Latest Cutoff / Move", "Sends", "Avg Score"],
                },
                {"type": "callout-single", "specimen": {"src": "detail.png"}},
                {"type": "closing"},
            ],
        }
        self.assertEqual(collect_specimen_urls(episode["slides"]), {"cover.png", "detail.png"})

    def test_comparison_columns_still_require_screenshot_checks(self):
        slide = {
            "type": "callout-compare",
            "columns": [
                {"specimen": {"src": "left.png"}},
                {"specimen": {"src": "right.png"}},
            ],
        }
        self.assertEqual(collect_specimen_urls([slide]), {"left.png", "right.png"})
