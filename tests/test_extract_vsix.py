"""Tests for tests/extract_vsix.py (run against an isolated temp copy with a synthetic .vsix)."""
import pathlib
import shutil
import subprocess
import sys
import tempfile
import unittest
import zipfile

SCRIPT = pathlib.Path(__file__).resolve().parent / "extract_vsix.py"


class ExtractVsixTests(unittest.TestCase):
    def setUp(self):
        self.root = pathlib.Path(tempfile.mkdtemp(prefix="extract-"))
        self.addCleanup(shutil.rmtree, self.root, True)
        (self.root / "tests").mkdir()
        shutil.copy(SCRIPT, self.root / "tests" / "extract_vsix.py")
        self.dest = self.root / "tests" / "_vsix"

    def make_vsix(self, entries):
        with zipfile.ZipFile(self.root / "demo.vsix", "w") as z:
            for name, data in entries.items():
                z.writestr(name, data)

    def run_script(self):
        return subprocess.run([sys.executable, str(self.root / "tests" / "extract_vsix.py")],
                              capture_output=True, text=True, timeout=30)

    def test_extracts_package_json_out_and_node_modules_js(self):
        self.make_vsix({"extension/package.json": "{}", "extension/out/a.js": "1",
                        "extension/node_modules/x/index.js": "2", "extension/node_modules/x/package.json": "{}"})
        r = self.run_script()
        self.assertEqual(r.returncode, 0, r.stderr)
        for rel in ("package.json", "out/a.js", "node_modules/x/index.js", "node_modules/x/package.json"):
            self.assertTrue((self.dest / "extension" / rel).exists(), rel)

    def test_skips_non_runtime_files_and_vscode_settings(self):
        self.make_vsix({"extension/package.json": "{}", "extension/out/a.js": "1", "extension/out/a.js.map": "m",
                        "extension/node_modules/x/.vscode/settings.json": "{}", "extension/readme.md": "r",
                        "extension/media/logo.png": "p"})
        self.run_script()
        ext = self.dest / "extension"
        self.assertFalse((ext / "out" / "a.js.map").exists())
        self.assertFalse((ext / "node_modules/x/.vscode/settings.json").exists())
        self.assertFalse((ext / "readme.md").exists())
        self.assertFalse((ext / "media").exists())

    def test_blocks_zip_slip_entries(self):
        self.make_vsix({"extension/package.json": "{}", "extension/out/../../../evil.js": "x"})
        self.run_script()
        self.assertFalse((self.root / "evil.js").exists())
        self.assertFalse((self.root / "tests" / "evil.js").exists())

    def test_second_run_is_a_no_op(self):
        self.make_vsix({"extension/package.json": "{}", "extension/out/a.js": "1"})
        self.run_script()
        r = self.run_script()
        self.assertEqual(r.returncode, 0)
        self.assertIn("already extracted", r.stdout)

    def test_re_extracts_when_the_vsix_changes(self):
        self.make_vsix({"extension/package.json": "{}", "extension/out/a.js": "1"})
        self.run_script()
        self.make_vsix({"extension/package.json": "{}", "extension/out/b.js": "2"})
        r = self.run_script()
        self.assertIn("extracted", r.stdout)
        self.assertTrue((self.dest / "extension/out/b.js").exists())

    def test_exits_with_a_message_when_no_vsix_exists(self):
        r = self.run_script()
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("No .vsix found", r.stderr)


if __name__ == "__main__":
    unittest.main()
