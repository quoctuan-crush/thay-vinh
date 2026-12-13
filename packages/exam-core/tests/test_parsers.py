import sys
from pathlib import Path
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/"src"))

from exam_core.parsers.dimacs import parse_col
from exam_core.parsers.registrations import parse_registrations
from exam_core.parsers.stu_crs import parse_stu_crs


class ParsersTest(unittest.TestCase):
    def test_stu_crs(self):
        result = parse_stu_crs("1 2\n2","1 1\n2 2")
        self.assertEqual(3,len(result["enrollments"]))
        with self.assertRaises(ValueError):
            parse_stu_crs("1 2","1 1\n2 2")

    def test_dimacs(self):
        self.assertEqual(parse_col("c example\np edge 3 1\ne 3 1"),{"vertices":3,"edges":[[1,3]]})
        with self.assertRaises(ValueError):
            parse_col("p edge 3 1\ne 1 1")

    def test_registration(self):
        source='ma_sv,ma_mon,ten_mon,ca_cho_phep,phong_may\nS1,WEB,"Web, nâng cao",C1|C2,1'
        result=parse_registrations(source,["C1","C2"])
        self.assertTrue(result["courses"][0]["requireLab"])
        self.assertEqual("Web, nâng cao",result["courses"][0]["name"])
        with self.assertRaises(ValueError):
            parse_registrations(source+"\nS1,WEB,Web,,1",["C1","C2"])
