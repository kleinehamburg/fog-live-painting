import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "data" / "ne_110m_admin_0_countries.geojson"
OUTPUT = ROOT.parent / "public" / "data" / "map-paths.json"
VIEWBOX = (0, 0, 1920, 1080)
PADDING = 28
CAPITALS = {
    "USA": {"name": "Washington, D.C.", "lon": -77.0369, "lat": 38.9072},
    "GBR": {"name": "London", "lon": -0.1278, "lat": 51.5074},
    "FRA": {"name": "Paris", "lon": 2.3522, "lat": 48.8566},
    "RUS": {"name": "Moscow", "lon": 37.6173, "lat": 55.7558},
    "CHN": {"name": "Beijing", "lon": 116.4074, "lat": 39.9042},
    "CAN": {"name": "Ottawa", "lon": -75.6972, "lat": 45.4215},
    "DEU": {"name": "Berlin", "lon": 13.4050, "lat": 52.5200},
    "JPN": {"name": "Tokyo", "lon": 139.6917, "lat": 35.6895},
    "IND": {"name": "New Delhi", "lon": 77.2090, "lat": 28.6139},
    "AUS": {"name": "Canberra", "lon": 149.1300, "lat": -35.2809},
    "ITA": {"name": "Rome", "lon": 12.4964, "lat": 41.9028},
    "BRA": {"name": "Brasília", "lon": -47.8825, "lat": -15.7939},
    "MEX": {"name": "Mexico City", "lon": -99.1332, "lat": 19.4326},
    "ARG": {"name": "Buenos Aires", "lon": -58.3816, "lat": -34.6037},
    "KOR": {"name": "Seoul", "lon": 126.9780, "lat": 37.5665},
    "IDN": {"name": "Jakarta", "lon": 106.8456, "lat": -6.2088},
    "TUR": {"name": "Ankara", "lon": 32.8597, "lat": 39.9334},
    "SAU": {"name": "Riyadh", "lon": 46.6753, "lat": 24.7136},
    "ZAF": {"name": "Pretoria", "lon": 28.2293, "lat": -25.7479},
}


def natural_earth(lon, lat):
    lam = math.radians(lon)
    phi = math.radians(lat)
    phi2 = phi * phi
    phi4 = phi2 * phi2
    x = lam * (
        0.8707
        - 0.131979 * phi2
        + phi4 * (-0.013791 + phi4 * (0.003971 * phi2 - 0.001529 * phi4))
    )
    y = phi * (
        1.007226
        + phi2 * (0.015085 + phi4 * (-0.044475 + 0.028874 * phi4 - 0.005916 * phi2 * phi4))
    )
    return x, y


def iter_rings(geometry):
    if not geometry:
        return
    if geometry["type"] == "Polygon":
        for ring in geometry["coordinates"]:
            yield ring
    elif geometry["type"] == "MultiPolygon":
        for polygon in geometry["coordinates"]:
            for ring in polygon:
                yield ring


def main():
    collection = json.loads(SOURCE.read_text())
    features = collection["features"]

    projected_features = []
    minimum_x = minimum_y = math.inf
    maximum_x = maximum_y = -math.inf
    for feature in features:
        rings = []
        for ring in iter_rings(feature.get("geometry")):
            if len(ring) < 3:
                continue
            projected_ring = [(x, -y) for x, y in (natural_earth(point[0], point[1]) for point in ring)]
            rings.append((ring, projected_ring))
            for x, y in projected_ring:
                minimum_x = min(minimum_x, x)
                minimum_y = min(minimum_y, y)
                maximum_x = max(maximum_x, x)
                maximum_y = max(maximum_y, y)
        if rings:
            projected_features.append((feature, rings))

    available_width = VIEWBOX[2] - PADDING * 2
    available_height = VIEWBOX[3] - PADDING * 2
    scale = min(
        available_width / (maximum_x - minimum_x),
        available_height / (maximum_y - minimum_y),
    )
    offset_x = (VIEWBOX[2] - (maximum_x - minimum_x) * scale) / 2 - minimum_x * scale
    offset_y = (VIEWBOX[3] - (maximum_y - minimum_y) * scale) / 2 - minimum_y * scale

    def screen(point):
        return (
            point[0] * scale + offset_x,
            point[1] * scale + offset_y,
        )

    def project_lon_lat(lon, lat):
        x, y = natural_earth(lon, lat)
        return screen((x, -y))

    countries = []
    used_ids = set()
    for feature, rings in projected_features:
        properties = feature["properties"]
        iso3 = properties.get("ISO_A3")
        if not iso3 or iso3 == "-99":
            iso3 = properties.get("ADM0_A3")
        if not iso3 or iso3 in used_ids:
            iso3 = f"{iso3 or 'X'}_{properties.get('NAME', 'Country').replace(' ', '_')}"
        used_ids.add(iso3)

        path_parts = []
        for original_ring, projected_ring in rings:
            current = []
            previous_lon = None
            for (lon, lat), projected in zip(original_ring, projected_ring):
                if previous_lon is not None and abs(lon - previous_lon) > 180:
                    if len(current) >= 2:
                        path_parts.append(current)
                    current = []
                x, y = screen(projected)
                point = (round(x, 2), round(y, 2))
                if not current or current[-1] != point:
                    current.append(point)
                previous_lon = lon
            if len(current) >= 2:
                path_parts.append(current)

        if not path_parts:
            continue

        segments = []
        for part in path_parts:
            commands = [f"M{part[0][0]:.2f},{part[0][1]:.2f}"]
            commands.extend(f"L{x:.2f},{y:.2f}" for x, y in part[1:])
            commands.append("Z")
            segments.append("".join(commands))

        center = None
        label_x = properties.get("LABEL_X")
        label_y = properties.get("LABEL_Y")
        if isinstance(label_x, (int, float)) and isinstance(label_y, (int, float)):
            projected_x, projected_y = natural_earth(label_x, label_y)
            screen_x, screen_y = screen((projected_x, -projected_y))
            center = [round(screen_x, 2), round(screen_y, 2)]

        capital = None
        if iso3 in CAPITALS:
            capital_info = CAPITALS[iso3]
            capital_x, capital_y = project_lon_lat(capital_info["lon"], capital_info["lat"])
            capital = {
                "name": capital_info["name"],
                "lon": capital_info["lon"],
                "lat": capital_info["lat"],
                "x": round(capital_x, 2),
                "y": round(capital_y, 2),
            }

        countries.append(
            {
                "iso3": iso3,
                "name": properties.get("NAME") or properties.get("ADMIN") or iso3,
                "path": "".join(segments),
                "center": center,
                "capital": capital,
            }
        )

    china = next((country for country in countries if country["iso3"] == "CHN"), None)
    taiwan = next((country for country in countries if country["iso3"] == "TWN"), None)
    if china and taiwan:
        china["path"] += taiwan["path"]
        china["mergedIso3"] = ["TWN"]
        countries = [country for country in countries if country["iso3"] != "TWN"]

    # Institutional seats are symbolic hotspots, not territorial country shapes.
    institution_seats = [
        ("EUR", "European Union", 4.3517, 50.8503, "Brussels"),
        ("AFU", "African Union", 38.7469, 9.0250, "Addis Ababa"),
    ]
    for iso3, name, lon, lat, capital_name in institution_seats:
        x, y = project_lon_lat(lon, lat)
        radius = 10
        countries.append(
            {
                "iso3": iso3,
                "name": name,
                "path": (
                    f"M{x:.2f},{y-radius:.2f}"
                    f"L{x+radius:.2f},{y:.2f}"
                    f"L{x:.2f},{y+radius:.2f}"
                    f"L{x-radius:.2f},{y:.2f}Z"
                ),
                "center": [round(x, 2), round(y, 2)],
                "capital": {
                    "name": capital_name,
                    "lon": lon,
                    "lat": lat,
                    "x": round(x, 2),
                    "y": round(y, 2),
                },
                "kind": "institution",
            }
        )

    payload = {
        "source": "Natural Earth 1:110m Admin 0 Countries",
        "projection": "Natural Earth",
        "viewBox": "0 0 1920 1080",
        "countries": countries,
    }
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(payload, separators=(",", ":")))
    print(f"Wrote {len(countries)} country paths to {OUTPUT}")


if __name__ == "__main__":
    main()
