"""Regression checks for the «hero-bar» profile of the scene gates (PLAN-138, R-393, 2026-11-28).

The Events hero bar is half dark on purpose, so it has its own profile in
scripts/check-scene-prompt.py and scripts/check-scene-art.py. These tests pin:
- the golden reference passes the image gate (the profile is calibrated on it);
- a prompt built from the guide passes, and one missing guide clauses fails;
- the black-background edit request passes;
- a bar whose left half was redrawn fails H3;
- the default quest profile is untouched (the quest prompts still pass).
"""

import re
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
PROMPT_GATE = ROOT / "scripts/check-scene-prompt.py"
ART_GATE = ROOT / "scripts/check-scene-art.py"
GUIDE = ROOT / ".mw/specs/composition-system/hero-prompt-guide.md"
GOLDEN = ROOT / ".mw/specs/hud-eventi/refs/ref-eventi-bar-battle-empty-2026-11-27.jpeg"
HALF = ROOT / ".mw/specs/composition-system/half"
PILOT_RAW = ROOT / ".mw/specs/composition-system/hero-pilot-20261128/raw"
QUEST_PROMPTS = ROOT / ".mw/specs/quest-goblin-scenes/prompts-v2"

ASSEDIO = {
    "SOURCE_LINE": "",
    "STYLE_REF_LINE": "",
    "SCENE": "a castle under siege at sunset, a burning town on the hills behind it",
    "FIRST": "the dark silhouette of a wooden siege tower",
    "SUBJECT": "the castle walls and towers with red banners, lit from behind by the sunset",
    "TOP": "the burning town and thick smoke columns, with flaming projectiles arcing across the sky",
    "BOTTOM": "rubble and a broken palisade with a battered shield bearing a red cross, leaning in front",
    "LINE_END": "ends in a leaf-shaped tip that curves upward and thins out, its tail hidden under the mass",
    "LIGHT": "backlit by the setting sun and the fires: warm orange fire against cool grey smoke and stone",
    "ACCENT": "the ruby red of the banners and of the shield",
    "LIFE": "black crows circling the smoke",
}


def run(*args):
    return subprocess.run([sys.executable, *map(str, args)], capture_output=True, text=True)


def guide_prompt(fields):
    text = GUIDE.read_text()
    m = re.search(r"```text\n(Image 1 is the left part.*?)```", text, re.S)
    prompt = m.group(1)
    for key, value in fields.items():
        prompt = prompt.replace("{" + key + "}", value)
    assert "{" not in prompt, "unfilled field in the guide's base prompt"
    return prompt


class HeroBarPromptGateTest(unittest.TestCase):
    def gate(self, text, tmp_name):
        path = ROOT / "test-results" / tmp_name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)
        try:
            return run(PROMPT_GATE, "--profile", "hero-bar", path)
        finally:
            path.unlink(missing_ok=True)

    def test_guide_example_passes(self):
        r = self.gate(guide_prompt(ASSEDIO), "_hero_prompt_ok.txt")
        self.assertEqual(r.returncode, 0, r.stdout)

    def test_missing_guide_clauses_fail(self):
        bad = guide_prompt(ASSEDIO).replace("first element", "element").replace("#FF00FF", "")
        r = self.gate(bad, "_hero_prompt_bad.txt")
        self.assertEqual(r.returncode, 1)
        self.assertIn("FAIL hero:first-element", r.stdout)
        self.assertIn("FAIL hero:magenta", r.stdout)

    def test_black_background_request_passes(self):
        r = self.gate("Same image, change nothing else: replace only the magenta background with flat pure black #000000.\n", "_hero_prompt_black.txt")
        self.assertEqual(r.returncode, 0, r.stdout)

    def test_default_quest_profile_untouched(self):
        # Exit codes of the committed gate before the hero-bar profile existed (2026-11-28):
        # f4-combattimento already failed green-tone(day); that is quest debt, not ours.
        expected = {"anteprima.txt": 0, "f1-tracce.txt": 0, "f4-combattimento.txt": 1}
        for name, code in expected.items():
            r = run(PROMPT_GATE, QUEST_PROMPTS / name)
            self.assertEqual(r.returncode, code, f"{name}: {r.stdout}")
            self.assertNotIn("hero:", r.stdout)


class HeroBarArtGateTest(unittest.TestCase):
    def test_golden_reference_passes(self):
        r = run(ART_GATE, "--profile", "hero-bar", "--frame", "113,228,1284", GOLDEN)
        self.assertEqual(r.returncode, 0, r.stdout)

    @unittest.skipUnless((PILOT_RAW / "assedio-bar-0.png").exists(), "pilot raw not present")
    def test_redrawn_left_half_fails(self):
        r = run(ART_GATE, "--profile", "hero-bar", "--template", HALF / "hero-half-template-magenta.png", PILOT_RAW / "assedio-bar-0.png")
        self.assertEqual(r.returncode, 1)
        self.assertIn("FAIL H3", r.stdout)

    def test_default_scene_profile_never_fails_on_exit_code(self):
        r = run(ART_GATE, ROOT / "src/assets/mood/rude-beauty/assalto-goblin.jpg")
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertNotIn("[hero-bar]", r.stdout)


if __name__ == "__main__":
    unittest.main()
