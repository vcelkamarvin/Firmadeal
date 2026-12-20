"""Generate the lightweight atlas from the checked CSV and BKG VG250 WFS payload."""
import csv
import hashlib
import json
import math
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
csv_path = root / "src/data/firmadeal/ifm.csv"
source = Path(sys.argv[1])
raw = source.read_bytes()
layers = json.loads(raw)["features"]

def projected(point):
    longitude, latitude = point[:2]
    return (longitude * math.cos(math.radians(51)) - 3.38) * 65, (55.2 - latitude) * 65

def simplified(points, tolerance=0.4):
    if len(points) < 3:
        return points
    ax, ay = points[0]
    bx, by = points[-1]
    dx, dy = bx - ax, by - ay
    denominator = dx * dx + dy * dy
    distances = []
    for x, y in points[1:-1]:
        t = min(1, max(0, ((x - ax)*dx + (y - ay)*dy)/denominator)) if denominator else 0
        distances.append(math.hypot(x - ax - t*dx, y - ay - t*dy))
    distance = max(distances)
    if distance <= tolerance:
        return [points[0], points[-1]]
    index = distances.index(distance) + 1
    return simplified(points[:index + 1])[:-1] + simplified(points[index:])

geo = {}
for feature in layers:
    props = feature["properties"]
    if props["gf"] != 4 or props["bsg"] != 1:
        continue
    paths = []
    for polygon in feature["geometry"]["coordinates"]:
        for ring in polygon:
            clean = simplified([projected(point) for point in ring])
            if len(clean) >= 4:
                paths.append("M" + "L".join(f"{x:.1f},{y:.1f}" for x,y in clean[:-1]) + "Z")
    geo[props["sn_l"]] = "".join(paths)

with csv_path.open(encoding="utf-8") as file:
    rows = list(csv.DictReader(file))
if sorted(geo) != sorted(r["land_id"] for r in rows) or len(geo) != 16:
    raise ValueError("Both input sources must contain the same 16 unique state IDs")
data = [
    dict(id=row["land_id"], name=row["land"], transfers=int(row["ifm_transfers_2026_2030"]),
         rate=int(row["ifm_per_1000_2026_2030"]), path=geo[row["land_id"]])
    for row in rows
]
target = root / "src/data/firmadeal/atlas.json"
target.write_text(json.dumps(data, ensure_ascii=False, separators=(",",":")) + "\n")
print("BKG GeoJSON SHA-256", hashlib.sha256(raw).hexdigest())
print("IfM CSV SHA-256", hashlib.sha256(csv_path.read_bytes()).hexdigest())
