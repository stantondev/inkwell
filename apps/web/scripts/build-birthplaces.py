"""Builds public/astro/places.txt, the birthplace list the chart page searches
in the browser (so the town someone was born in is never sent to Inkwell).

Source: GeoNames cities5000.txt and admin1CodesASCII.txt (CC BY 4.0,
https://download.geonames.org/export/dump/). Run:
    python3 -I scripts/build-birthplaces.py <folder with the two files> public/astro/places.txt

Format: first line is the time zone names joined by "|". Every other line is
name|region|country code|latitude|longitude|time zone number, biggest first.
"""
import sys, os

src, out = sys.argv[1], sys.argv[2]
admin = {}
with open(os.path.join(src, "admin1CodesASCII.txt"), encoding="utf-8") as f:
    for line in f:
        p = line.rstrip("\n").split("\t")
        admin[p[0]] = p[1]

rows, zones = [], {}
with open(os.path.join(src, "cities5000.txt"), encoding="utf-8") as f:
    for line in f:
        p = line.rstrip("\n").split("\t")
        name, lat, lon, cc, a1, pop, tz = p[1], p[4], p[5], p[8], p[10], int(p[14] or 0), p[17]
        if not tz or "|" in name:
            continue
        region = admin.get(cc + "." + a1, "")
        if region == name:
            region = ""
        zone = zones.setdefault(tz, len(zones))
        rows.append((pop, "|".join([name, region.replace("|", " "), cc, "%.3f" % float(lat), "%.3f" % float(lon), str(zone)])))

rows.sort(key=lambda r: -r[0])
with open(out, "w", encoding="utf-8") as f:
    f.write("|".join(sorted(zones, key=zones.get)) + "\n")
    for _, row in rows:
        f.write(row + "\n")
print(len(rows), "places,", len(zones), "time zones")
