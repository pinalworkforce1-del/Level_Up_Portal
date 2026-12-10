#!/usr/bin/env python3
"""QA-only employee snapshot overlay; never publish licensed exports without approval."""
import argparse
import json
from pathlib import Path
import math
import re

METRICS=("employment","entryHourly","averageHourly","recentHires","experiencedHourly","annualOpenings","medianHourly","growthPct")
PREP=("typicalEducation","workExperience","typicalOjt")

def overlay(snapshot, pilot):
    if snapshot.get("sourceStatus")!="loaded" or snapshot.get("datarun")!="2026.4":
        raise ValueError("Expected validated Lightcast 2026.4 snapshot")
    if (pilot.get("schemaVersion"),pilot.get("geographyKey"),pilot.get("population"),pilot.get("datarun"),pilot.get("projectionPeriod"))!=(1,"pinal","Employees","2026.4","2026–2035"):
        raise ValueError("Unexpected employee dataset provenance")
    if not re.fullmatch(r"[0-9a-f]{64}",pilot.get("sourceSha256","")):
        raise ValueError("Missing original export fingerprint")
    catalog=snapshot["catalog"]
    rows=pilot["occupations"]
    old=snapshot["geographies"]["pinal"]["occupations"]
    if len(catalog)!=798 or set(rows)!=set(catalog) or set(old)!=set(catalog):
        raise ValueError("Employee data must match every one of the 798 SOC codes")
    for soc,m in rows.items():
        if set(m)!=set(METRICS+PREP):
            raise ValueError(f"{soc}: unexpected or missing fields")
        for k in METRICS:
            v=m[k]
            if isinstance(v,bool) or not (v is None or (isinstance(v,str) and v in ("<10","Insf. Data")) or (isinstance(v,(int,float)) and math.isfinite(v))):
                raise ValueError(f"{soc}: invalid metric {k}")
            if isinstance(v,(int,float)) and k!="growthPct" and v<0:
                raise ValueError(f"{soc}: negative {k}")
        for k in PREP:
            if m[k]!=catalog[soc].get(k):
                raise ValueError(f"{soc}: preparation metadata mismatch in {k}; review source")
    # Replace the entire geographic metric set, never fall back field-by-field.
    out=dict(snapshot)
    out["geographies"]=dict(snapshot["geographies"])
    out["geographies"]["pinal"]={**snapshot["geographies"]["pinal"],"occupations":rows,
        "sourceLabel":"Lightcast 2026.4 • Employees • Pinal County, Arizona",
        "sourcePopulation":"Employees","sourceSha256":pilot["sourceSha256"],
        "projectionPeriod":pilot["projectionPeriod"]}
    out["version"]=str(snapshot.get("version","2026.4"))+"-pinal-employee-QA"
    return out

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--base",required=True,type=Path)
    parser.add_argument("--employee",required=True,type=Path)
    parser.add_argument("--output",required=True,type=Path)
    args=parser.parse_args()
    if args.output.resolve()==args.base.resolve():
        raise ValueError("QA overlay must be written separately from original snapshot")
    original=json.loads(args.base.read_text(encoding="utf-8"))
    result=overlay(original,json.loads(args.employee.read_text(encoding="utf-8")))
    assert all(result["geographies"][k]==v for k,v in original["geographies"].items() if k!="pinal")
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(json.dumps(result,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    print("QA overlay validated: Pinal Employees; 798 matched SOCs; other geographies unchanged.")

if __name__=="__main__":
    main()
