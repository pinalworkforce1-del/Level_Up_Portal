"""Validate the approved all-19 employee-only Lightcast archive, and preserve raw county evidence."""
import hashlib, json, math, re, zipfile
from pathlib import Path
ARCHIVE = Path("data/qa/level-up-employee-lmi-2026q4-all-19-qa.zip")
SHA256 = "201eecd63c81c802f120c5b9c684df798b43f19d4748559a9a17baf0b3c2440a"
GEOS = set("pinal coconino apache navajo gila az chaves curry de-baca eddy guadalupe harding lea lincoln otero quay roosevelt union nm".split())
FIELDS = "employment entryHourly averageHourly recentHires experiencedHourly annualOpenings medianHourly growthPct typicalEducation workExperience typicalOjt".split()
def require(ok, msg):
    if not ok:
        raise ValueError(msg)
def sources():
    require(ARCHIVE.is_file(), f"Upload approved archive at {ARCHIVE}")
    require(hashlib.sha256(ARCHIVE.read_bytes()).hexdigest()==SHA256, "Archive checksum mismatch")
    with zipfile.ZipFile(ARCHIVE) as z:
        require(set(z.namelist())=={f"{k}-employees-2026q4.compact.json" for k in GEOS}|{"qa-manifest.json"}, "Unexpected archive contents")
        manifest=json.loads(z.read("qa-manifest.json"))
        fingerprints={x["key"]:x["sourceSha256"] for x in manifest["geographies"]}
        require(set(fingerprints)==GEOS,"Missing manifest geography")
        for k in sorted(GEOS):
            d=json.loads(z.read(f"{k}-employees-2026q4.compact.json"))
            require((d["schemaVersion"],d["geographyKey"],d["population"],d["datarun"],d["projectionPeriod"])==(1,k,"Employees","2026.4","2026–2035"),f"{k}: provenance mismatch")
            require(re.fullmatch(r"[a-f0-9]{64}",d["sourceSha256"]) and d["sourceSha256"]==fingerprints[k],f"{k}: source fingerprint mismatch")
            require(d["fields"]==FIELDS and len(d["rows"])==798,f"{k}: schema mismatch")
            rows={}
            for row in d["rows"]:
                require(len(row)==12 and row[0] not in rows,f"{k}: malformed/duplicate row")
                m={}
                for i,field in enumerate(FIELDS):
                    v=row[i+1]
                    if i<8:
                        require(v is None or (isinstance(v,str) and v in ("<10","Insf. Data")) or (type(v) in (int,float) and math.isfinite(v) and (i==7 or v>=0)),f"{k}/{row[0]}/{field}: invalid value")
                    else:
                        options=d["enums"][i-8]
                        require(type(v) is int and 0<=v<len(options),f"{k}: invalid enum")
                        v=options[v]
                    m[field]=v
                triplet=[m[x] for x in ("entryHourly","medianHourly","experiencedHourly")]
                if all(type(v) in (int,float) and v>0 for v in triplet):
                    require(triplet==sorted(triplet),f"{k}/{row[0]}: inverted wages")
                rows[row[0]]=m
            yield k,d,rows
def overlay(snapshot):
    require(snapshot["datarun"]=="2026.4" and set(snapshot["geographies"])==GEOS and len(snapshot["catalog"])==798,"Canonical catalog mismatch")
    catalog=snapshot["catalog"]
    original_pinal=snapshot["geographies"]["pinal"]
    for k,d,rows in sources():
        require(set(rows)==set(catalog),f"{k}: SOC mismatch")
        for soc,m in rows.items():
            require(all(m[f]==catalog[soc].get(f) for f in FIELDS[8:]),f"{k}/{soc}: preparation metadata mismatch")
        if k=="pinal":
            require(rows==original_pinal["occupations"] and d["sourceSha256"]==original_pinal["sourceSha256"],"Pinal pilot changed")
        g=snapshot["geographies"][k]
        # Statewide labels in the legacy display catalog may include a statewide suffix.
        # Keep the established display label and verify source identity independently.
        if k in ("az","nm"):
            state = {"az":"Arizona","nm":"New Mexico"}[k]
            require(d["label"]==state and re.fullmatch(re.escape(state)+r"(?:\s*[–—-]?\s*\(?statewide\)?)?",g["label"],re.I),f"{k}: geography label mismatch: {g['label']!r}")
        else:
            require(d["label"]==g["label"],f"{k}: geography label mismatch: {g['label']!r}")
        snapshot["geographies"][k]={**g,"occupations":rows,"sourcePopulation":"Employees","sourceSha256":d["sourceSha256"],"sourceLabel":d["sourceLabel"],"projectionPeriod":d["projectionPeriod"]}
    snapshot["version"]="2026.4-employees-all19-20261210"
    verify(snapshot)
    return snapshot
def verify(snapshot):
    require(snapshot["sourceStatus"]=="loaded" and set(snapshot["geographies"])==GEOS and len(snapshot["catalog"])==798,"Final snapshot incomplete")
    for k,d,rows in sources():
        g=snapshot["geographies"][k]
        require(g["sourcePopulation"]=="Employees" and g["sourceSha256"]==d["sourceSha256"] and g["sourceLabel"]==d["sourceLabel"] and g["projectionPeriod"]==d["projectionPeriod"],f"{k}: final provenance mismatch")
        require(g["occupations"]==rows,f"{k}: final occupation field mismatch")
    print("Verified all 19 employee-only geographies, 15,162 occupation records and 166,782 source fields.")
if __name__=="__main__":
    import sys
    verify(json.loads(Path(sys.argv[1]).read_text(encoding="utf-8")))
