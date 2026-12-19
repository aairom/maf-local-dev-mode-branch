"""Tests for the obsolete stub's package_vsix.py (run against an isolated temp copy)."""
import hashlib
import json
import pathlib
import shutil
import subprocess
import sys
import tempfile
import unittest
import xml.etree.ElementTree as ET
import zipfile

REPO = pathlib.Path(__file__).resolve().parent.parent
SCRIPT = REPO / "_obsolete-stub" / "package_vsix.py"
FILES = ["package.json", "README.md", "LICENSE.md", "dist/extension.js", "resources/icon.svg"]


class PackageVsixTests(unittest.TestCase):
    def setUp(self):
        self.tmp = pathlib.Path(tempfile.mkdtemp(prefix="pkgvsix-"))
        self.addCleanup(shutil.rmtree, self.tmp, True)
        shutil.copy(SCRIPT, self.tmp / "package_vsix.py")
        self.src = self.tmp / "extension-src"

    def make_src(self, description="A test extension", skip=()):
        pkg = {"name": "demo", "version": "1.2.3", "publisher": "pub", "displayName": "Demo", "description": description}
        for rel in FILES:
            if rel in skip:
                continue
            p = self.src / rel
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text(json.dumps(pkg) if rel == "package.json" else f"content of {rel}")

    def run_script(self):
        return subprocess.run([sys.executable, str(self.tmp / "package_vsix.py")], capture_output=True, text=True, timeout=30)

    def test_builds_a_valid_vsix_with_expected_entries(self):
        self.make_src()
        r = self.run_script()
        self.assertEqual(r.returncode, 0, r.stderr)
        out = self.tmp / "maf-local-dev-mode-1.0.0.vsix"
        self.assertTrue(out.exists())
        with zipfile.ZipFile(out) as z:
            self.assertIsNone(z.testzip())
            names = set(z.namelist())
            self.assertEqual(names, {"[Content_Types].xml", "extension.vsixmanifest", *("extension/" + f for f in FILES)})

    def test_manifest_is_well_formed_and_uses_package_metadata(self):
        self.make_src()
        self.run_script()
        with zipfile.ZipFile(self.tmp / "maf-local-dev-mode-1.0.0.vsix") as z:
            root = ET.fromstring(z.read("extension.vsixmanifest"))
            ET.fromstring(z.read("[Content_Types].xml"))
        ns = {"v": "http://schemas.microsoft.com/developer/vsx-schema/2011"}
        ident = root.find("v:Metadata/v:Identity", ns)
        self.assertEqual((ident.get("Id"), ident.get("Version"), ident.get("Publisher")), ("demo", "1.2.3", "pub"))

    def test_reported_sha256_matches_the_file(self):
        self.make_src()
        r = self.run_script()
        digest = hashlib.sha256((self.tmp / "maf-local-dev-mode-1.0.0.vsix").read_bytes()).hexdigest()
        self.assertIn(digest, r.stdout)

    def test_fails_when_package_json_is_missing(self):
        self.make_src(skip=("package.json",))
        r = self.run_script()
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("package.json", r.stderr)

    def test_fails_when_a_packed_file_is_missing(self):
        self.make_src(skip=("dist/extension.js",))
        r = self.run_script()
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("extension.js", r.stderr)

    def test_fails_without_extension_src(self):
        r = self.run_script()
        self.assertNotEqual(r.returncode, 0)

    def test_escapes_xml_special_characters_in_the_description(self):
        # B24: the manifest is built with an f-string and is not XML-escaped.
        self.make_src(description="Tools & helpers <beta>")
        self.run_script()
        out = self.tmp / "maf-local-dev-mode-1.0.0.vsix"
        if not out.exists():
            self.fail("no package was produced")
        with zipfile.ZipFile(out) as z:
            try:
                ET.fromstring(z.read("extension.vsixmanifest"))
            except ET.ParseError as e:
                self.fail(f"B24 open: manifest is not well-formed XML ({e})")

    test_escapes_xml_special_characters_in_the_description = unittest.expectedFailure(
        test_escapes_xml_special_characters_in_the_description)  # B24 open


if __name__ == "__main__":
    unittest.main()
