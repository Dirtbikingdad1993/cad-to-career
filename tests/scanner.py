"""Isolated tests. No uploads, production credentials, or live heartbeat."""
import sys
import unittest
from pathlib import Path
from unittest.mock import patch
from uuid import uuid4
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
import scan_evidence as scanner

class Screening(unittest.TestCase):
    def setUp(self):
        self.row=dict(user_id=str(uuid4()),id=str(uuid4()))
        self.row["evidence_paths"]=[f"{self.row['user_id']}/{self.row['id']}/{uuid4()}-model.{ext}" for ext in ("step","pdf")]

    def test_no_heartbeat_without_scanner(self):
        with patch.object(scanner.shutil,"which",return_value=None),patch.object(scanner,"request") as mock:
            with self.assertRaises(RuntimeError):
                scanner.main()
            mock.assert_not_called()

    def test_cross_account_duplicate_and_bad_path_before_reads(self):
        a,b=self.row['evidence_paths']
        with patch.object(scanner,"request") as mock:
            for invalid in ([a,a],[a,b+".txt"],[a,b.replace(self.row['user_id'],str(uuid4()))],[a,b+"/../a.pdf"]):
                self.assertFalse(scanner.check(dict(self.row,evidence_paths=invalid)))
            mock.assert_not_called()

    def test_signature_size_and_clearance(self):
        step=Path('resources/workshop/plate-complete.step').read_bytes()
        sample=b'%PDF-1.4\n'
        for payloads,clean,expected in [([step,sample],True,True),([step,step],True,False),([step],False,False)]:
            with patch.object(scanner,"request",side_effect=payloads),patch.object(scanner,"clean",return_value=clean):
                self.assertEqual(scanner.check(self.row),expected)
        with patch.object(scanner,"LIMIT",3),patch.object(scanner,"request",return_value=step),patch.object(scanner,"clean") as scan:
            self.assertFalse(scanner.check(self.row))
            scan.assert_not_called()

    def test_reference_files_and_engine_failure(self):
        for ext in ["FCStd","stl","dxf","step"]:
            self.assertTrue(scanner.format_matches(ext.lower(),Path("resources/workshop/plate-complete."+ext).read_bytes()))
        with patch.object(scanner.subprocess,"run") as run:
            run.return_value.returncode=2
            with self.assertRaises(RuntimeError):
                scanner.clean(b'test')

if __name__=="__main__":unittest.main()
