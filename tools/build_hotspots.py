#!/usr/bin/env python3
"""Build hotspots.js: farming hotspots for the BotW materials used by armor upgrades.

Run from anywhere:  python3 tools/build_hotspots.py
Standard library only. HTTP responses are cached in tools/.cache/ (delete it to refetch).

Data:
  * radar.zeldamods.org            placements in MainField (positions), dragon rails
  * zeldamods/radar content/        actor -> display name, location-marker names
  * leoetlino/botw (tarball)        ActorLink DropTableUser + DropTable YAML

Drop-table model (checked against the YAML, see DROP ASSUMPTIONS in the output header):
  * An actor's ActorLink names its DropTableUser file. A placement uses table
    "Normal" unless its !Parameters.DropTable names another one.
  * Every table in the file named <base>, <base>2, <base>3 ... is rolled
    (e.g. Bokoblin: Normal = 30% fang, Normal2 = 100% horn). This is how radar
    groups them too.
  * Each table is rolled uniform(RepeatNumMin..RepeatNumMax) times. ItemProbability
    is an absolute percentage per roll (no table sums to more than 100; the remainder
    means "nothing"). Expected count = avg rolls * p / 100.
"""
import collections
import datetime
import io
import json
import math
import os
import re
import sys
import tarfile
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, "tools", ".cache")
OUT = os.path.join(ROOT, "hotspots.js")
OUT_PLACES = os.path.join(ROOT, "places.js")

RADAR = "https://radar.zeldamods.org"
RADAR_RAW = "https://raw.githubusercontent.com/zeldamods/radar/master/content/"
BOTW_TARBALL = "https://codeload.github.com/leoetlino/botw/tar.gz/master"

CATEGORIES = {"Minerals", "Monster parts", "Plants", "Dragon parts", "Ancient parts", "Other"}

# Clustering parameters (world units; the map spans x -5000..5000, z -4000..4000).
CELL = 100            # grid resolution
KERNEL = 250          # a cell's score = expected yield of sources within this distance
MIN_SEP = 800         # minimum distance between two hotspots of one material
MAX_SPOTS = 8
REL_MIN = 0.30        # keep a spot only if its score >= 30% of the best spot's
ABS_MIN_YIELD = 5.0   # ... and it holds >= 5 expected items,
ABS_MIN_SOURCES = 3   # ... or >= 3 sources (rare drops),
BOSS_PREFIXES = (     # ... or a boss: one boss is worth a trip on its own
    "Enemy_Giant_", "Enemy_Lynel_", "Enemy_Sandworm", "Enemy_Golem_Junior", "Enemy_Golem_Middle",
    "Enemy_Golem_Senior", "Enemy_Golem_Fire", "Enemy_Golem_Ice",
)
SCALING_ENEMIES = r"^Enemy_(Bokoblin|Moriblin|Lizalfos|Lynel)_"   # families with rank-up variants
MIN_WEIGHT = 0.05     # ignore sources worth less than this per instance
R_MIN, R_MAX = 150, 450
NEAR_LABEL = 1000     # use a location marker as the label if it is this close
POINT_SNAP = 10       # dot markers are snapped to a 10-unit grid and deduped

DRAGON_RAILS = {"Naydra": "0xe61a0932", "Dinraal": "0x54d56291", "Farosh": "0x4fb21727"}
# What to shoot for each dragon part. Checked against thonky.com's dragon-parts guide
# ("shoot Naydra's horn / mouth / hand / any other part of Naydra's body").
DRAGON_SHOOT = [("Horn", "horn"), ("Fang", "mouth"), ("Claw", "claw (hand/leg)"),
                ("Scale", "body (anywhere but horn, mouth or claws)")]

# Shops. Stock tables come from radar's shop_data.json (built from Actor/ShopData).
# "Cooking"/"Compound" tables only hold dummy entries (stock 0), so they are skipped.
SKIP_SHOP_TABLES = {"Cooking", "Compound"}
NON_RUPEE_SHOPS = {"Npc_MamonoShop_A"}     # Kilton sells for Mon, not rupees
NOT_SHOPS = ("Npc_DressFairy_", "Dummy", "TwnObj_", "HorseAssociation")   # fairies upgrade armor
# LocationTag classes for places.js
TOWNS = {"Kakariko Village", "Hateno Village", "Rito Village", "Zora's Domain", "Goron City",
         "Gerudo Town", "Tarrey Town", "Lurelin Village", "Kara Kara Bazaar", "Korok Forest"}
GENERIC_NPC_NAMES = {"Korok", "Traveler", "Hylian"}

# Materials that no placement can explain. Checked by hand; the script still
# verifies there are no clustered sources before using these reasons.
NONE_REASONS = {
    "Star Fragment": "Falls from the sky at random at night; no fixed locations.",
}

EXCLUDED_ACTOR_PREFIXES = (
    "TBox",            # treasure chests: one-time loot
    "Item_Amiibo",     # amiibo drops, not placed in the world
    "Enemy_Dragon",    # dragons: handled as routes (their drop table rolls 0 times)
)
EXCLUDED_TAGS = {"RevivalNone", "RevivalNoneForDrop"}   # ActorLink tags: never respawns (one-time loot)

# Friendly names for placed actors that names.json does not name.
FALLBACK_NAMES = [
    (r"^Obj_Tree", "Tree"),
    (r"^Kibako", "Wooden Box"),
    (r"^Obj_LiftRock", "Liftable Rock"),
    (r"^BrokenSnowBall", "Snowball"),
    (r"Pot_.*_Act_", "Pot"),
]


# ---------------------------------------------------------------- fetching

def _cache_path(key):
    safe = re.sub(r"[^A-Za-z0-9._-]+", "_", key)
    if len(safe) > 150:
        import hashlib
        safe = safe[:100] + "_" + hashlib.sha1(key.encode()).hexdigest()
    return os.path.join(CACHE, safe)


_last_radar = [0.0]


def fetch(url, key=None, polite=False):
    """GET url, caching the body under tools/.cache/<key>."""
    path = _cache_path(key or url)
    if os.path.exists(path):
        with open(path, "rb") as f:
            return f.read()
    if polite:  # one request at a time, spaced out, for the volunteer-run radar server
        wait = 0.3 - (time.time() - _last_radar[0])
        if wait > 0:
            time.sleep(wait)
    req = urllib.request.Request(url, headers={"User-Agent": "botw-hotspots-builder"})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                body = r.read()
            break
        except Exception as e:  # noqa: BLE001
            if attempt == 3:
                raise
            print(f"  retry {url}: {e}", file=sys.stderr)
            time.sleep(2 * (attempt + 1))
    _last_radar[0] = time.time()
    os.makedirs(CACHE, exist_ok=True)
    with open(path + ".tmp", "wb") as f:
        f.write(body)
    os.replace(path + ".tmp", path)
    return body


def fetch_json(url, key=None, polite=False):
    return json.loads(fetch(url, key, polite))


def radar_objs(query):
    url = f"{RADAR}/objs/MainField?" + urllib.parse.urlencode({"q": query, "withMapNames": 1})
    return fetch_json(url, key="radar_objs_" + query, polite=True)


def botw_data():
    """{links: actor -> DropTableUser, tags: actor -> [tag], tables: table name -> YAML text}.

    Streams the repo tarball once and keeps only what we need."""
    path = _cache_path("botw_actorlink_droptable_v2.json")
    if os.path.exists(path):
        with open(path) as f:
            return json.load(f)
    print("Downloading leoetlino/botw tarball (one request, ~100 MB, streamed)...", file=sys.stderr)
    req = urllib.request.Request(BOTW_TARBALL, headers={"User-Agent": "botw-hotspots-builder"})
    links, tags, tables = {}, {}, {}
    with urllib.request.urlopen(req, timeout=600) as r, tarfile.open(fileobj=r, mode="r|gz") as t:
        for m in t:
            p = m.name.split("/", 1)[-1]
            if p.startswith("Actor/ActorLink/") and p.endswith(".yml"):
                text = t.extractfile(m).read().decode()
                mm = re.search(r"DropTableUser: (?:!str\w* )?(\S+)", text)
                actor = p[len("Actor/ActorLink/"):-4]
                if mm:
                    links[actor] = mm.group(1)
                mm = re.search(r"Tags: !obj \{(.*?)\}", text, re.S)
                if mm:
                    tags[actor] = re.findall(r"Tag\d+: (?:!str\w* )?(\w+)", mm.group(1))
            elif p.startswith("Actor/DropTable/") and p.endswith(".drop.yml"):
                tables[p[len("Actor/DropTable/"):-9]] = t.extractfile(m).read().decode()
    if not links or not tables:
        sys.exit("botw tarball did not contain ActorLink/DropTable data")
    data = {"links": links, "tags": tags, "tables": tables}
    os.makedirs(CACHE, exist_ok=True)
    with open(path, "w") as f:
        json.dump(data, f)
    return data


# ---------------------------------------------------------------- inputs

def load_materials(all_categories=False):
    src = open(os.path.join(ROOT, "data.js"), encoding="utf-8").read()
    body = re.search(r"const CATEGORY = \{(.*?)\};", src, re.S).group(1)
    pairs = re.findall(r'"([^"]+)"\s*:\s*"([^"]+)"', body)
    return [(m, c) for m, c in pairs
            if (all_categories or c in CATEGORIES) and c != "Rupees" and not m.startswith("Rupees")]


def parse_drop_file(text):
    """Return {table name: {"rolls": avg rolls, "items": {actor: p/100}}}."""
    tables, cur = {}, None
    for line in text.splitlines():
        m = re.match(r"^    (\w+): !obj", line)
        if m:
            cur = m.group(1)
            tables[cur] = {}
            continue
        m = re.match(r"^      (\w+): (?:!str\w* )?(.*)$", line)
        if m and cur:
            tables[cur][m.group(1)] = m.group(2).strip()
    tables.pop("Header", None)
    out = {}
    for name, t in tables.items():
        items = collections.defaultdict(float)
        for i in range(1, int(t.get("ColumnNum", 0)) + 1):
            items[t[f"ItemName{i:02d}"]] += float(t[f"ItemProbability{i:02d}"]) / 100.0
        rolls = (float(t.get("RepeatNumMin", 0)) + float(t.get("RepeatNumMax", 0))) / 2
        out[name] = {"rolls": rolls, "items": dict(items)}
    return out


def table_family(tables, base):
    """Tables rolled together for a placement whose DropTable is `base`."""
    rx = re.compile(re.escape(base) + r"\d*$")
    return [t for n, t in tables.items() if rx.match(n)]


# ---------------------------------------------------------------- clustering

def find_spots(sources):
    """sources: list of (x, z, weight, display_name, location, map_name, is_boss, scales)."""
    total = sum(s[2] for s in sources)
    if not sources or total <= 0:
        return [], []
    # Spatial hash of sources for radius queries.
    B = 500
    buckets = collections.defaultdict(list)
    for s in sources:
        buckets[(int(math.floor(s[0] / B)), int(math.floor(s[1] / B)))].append(s)

    def near(x, z, r):
        out = []
        for bx in range(int(math.floor((x - r) / B)), int(math.floor((x + r) / B)) + 1):
            for bz in range(int(math.floor((z - r) / B)), int(math.floor((z + r) / B)) + 1):
                for s in buckets.get((bx, bz), ()):
                    if (s[0] - x) ** 2 + (s[1] - z) ** 2 <= r * r:
                        out.append(s)
        return out

    # Score every cell that has a source within KERNEL (disk kernel = expected yield in radius).
    cells = set()
    k = int(math.ceil(KERNEL / CELL))
    for s in sources:
        cx, cz = int(round(s[0] / CELL)), int(round(s[1] / CELL))
        for dx in range(-k, k + 1):
            for dz in range(-k, k + 1):
                cells.add((cx + dx, cz + dz))
    scored = []
    for cx, cz in cells:
        x, z = cx * CELL, cz * CELL
        ss = near(x, z, KERNEL)
        if ss:
            scored.append((sum(s[2] for s in ss), x, z))
    scored.sort(reverse=True)

    # Greedy peak picking with non-maximum suppression.
    peaks = []
    for score, x, z in scored:
        if len(peaks) >= MAX_SPOTS * 3:
            break
        if all((x - px) ** 2 + (z - pz) ** 2 >= MIN_SEP ** 2 for _, px, pz in peaks):
            peaks.append((score, x, z))
    if not peaks:
        return [], []
    best = peaks[0][0]

    spots, points = [], []
    for score, x, z in peaks:
        if len(spots) >= MAX_SPOTS or score < REL_MIN * best:
            break
        ss = near(x, z, KERNEL)
        if score < ABS_MIN_YIELD and len(ss) < ABS_MIN_SOURCES and not any(s[6] for s in ss):
            continue
        # Re-centre on the weighted centroid, then fit the radius to the cluster:
        # the distance that holds 90% of the weight within R_MAX of the centre.
        w = sum(s[2] for s in ss)
        cx = sum(s[0] * s[2] for s in ss) / w
        cz = sum(s[1] * s[2] for s in ss) / w
        pool = sorted(((math.hypot(s[0] - cx, s[1] - cz), s) for s in near(cx, cz, R_MAX)),
                      key=lambda t: t[0])
        pool_w = sum(s[2] for _, s in pool)
        acc, r = 0.0, R_MIN
        for d, s in pool:
            acc += s[2]
            r = max(r, d)
            if acc >= 0.9 * pool_w:
                break
        r = min(R_MAX, max(R_MIN, r + 25))
        inside = [s for d, s in pool if d <= r]
        yield_ = sum(s[2] for s in inside)
        by_name = collections.Counter()
        for s in inside:
            by_name[s[3]] += 1
        locs = collections.Counter(s[4] for s in inside if s[4])
        spots.append({
            "x": cx, "z": cz, "r": r, "yield": yield_,
            "scaling_yield": sum(s[2] for s in inside if s[7]),
            "sources": by_name.most_common(),
            "location": locs.most_common(1)[0][0] if locs else None,
            "map_name": collections.Counter(s[5] for s in inside).most_common(1)[0][0],
        })
        points.extend((s[0], s[1]) for s in inside)
    return spots, points


# ---------------------------------------------------------------- dragons

def dragon_route(hash_id):
    rails = fetch_json(f"{RADAR}/rail/{hash_id}", key=f"radar_rail_{hash_id}", polite=True)
    rails = [r for r in rails if re.search(r"_MainRoute(_|$)", r.get("UniqueName", ""))]
    segs = {r["HashId"]: [(p["Translate"][0], p["Translate"][2]) for p in r["RailPoints"]] for r in rails}
    closed = {r["HashId"]: r.get("IsClosed", False) for r in rails}
    # A rail's points may carry Junctions {HashId, Index} to another rail; link segment ends.
    nxt = {}
    for r in rails:
        pts = r["RailPoints"]
        for i, p in enumerate(pts):
            for j in p.get("Junctions", []):
                other = j["HashId"]
                if other not in segs:
                    continue
                if i == 0 and j["Index"] == len(segs[other]) - 1:
                    nxt[other] = r["HashId"]      # other's end -> this rail's start
                elif i == len(pts) - 1 and j["Index"] == 0:
                    nxt[r["HashId"]] = other
    # Walk chains from rails that nothing points into (or anywhere, for loops).
    has_prev = set(nxt.values())
    starts = [h for h in segs if h not in has_prev] or [next(iter(segs))]
    routes, seen = [], set()
    for h in starts + list(segs):
        if h in seen:
            continue
        line = []
        while h is not None and h not in seen:
            seen.add(h)
            pts = segs[h] + ([segs[h][0]] if closed[h] else [])
            line.extend(pts if not line or pts[0] != line[-1] else pts[1:])
            h = nxt.get(h)
        if h is not None and line and line[0] != line[-1]:
            line.append(segs[h][0])        # chain closes on itself
        routes.append(line)
    return routes


# ---------------------------------------------------------------- main

def main():
    materials = load_materials()
    names = fetch_json(RADAR_RAW + "names.json", key="names.json")
    markers = fetch_json(RADAR_RAW + "text/StaticMsg/LocationMarker.json", key="LocationMarker.json")
    botw = botw_data()
    links = botw["links"]
    actor_tags = botw["tags"]
    drop_files = {n: parse_drop_file(t) for n, t in botw["tables"].items()}

    def display(actor):
        if actor in names:
            return names[actor]
        for rx, name in FALLBACK_NAMES:
            if re.search(rx, actor):
                return name
        return actor

    scope = {m for m, _ in materials}
    actors_of = collections.defaultdict(set)   # material -> actors whose display name is it
    for a, n in names.items():
        if n in scope:
            actors_of[n].add(a)

    def excluded(actor):
        return (actor.startswith(EXCLUDED_ACTOR_PREFIXES)
                or bool(EXCLUDED_TAGS & set(actor_tags.get(actor, []))))

    # Candidate actors: anything that is a material, or whose drop file can yield one.
    candidates = set()
    for m in scope:
        candidates |= actors_of[m]
    for actor, table in links.items():
        f = drop_files.get(table)
        if not f or excluded(actor):
            continue
        if any(display(it) in scope for t in f.values() for it in t["items"]):
            candidates.add(actor)
    candidates = sorted(a for a in candidates if not excluded(a))

    # Expected yield per (actor, drop-table base): {material: expected count}.
    yield_cache = {}

    def expected(actor, base):
        key = (actor, base)
        if key not in yield_cache:
            out = collections.defaultdict(float)
            f = drop_files.get(links.get(actor, ""))
            if f:
                for t in table_family(f, base):
                    for it, p in t["items"].items():
                        if display(it) in scope:
                            out[display(it)] += t["rolls"] * p
            yield_cache[key] = out
        return yield_cache[key]

    # Fetch placements, one query per candidate actor (sequential, cached).
    print(f"Querying radar for {len(candidates)} actors...", file=sys.stderr)
    placements = []
    for i, actor in enumerate(candidates):
        objs = radar_objs(f'actor:"{actor}"')
        placements.extend(o for o in objs if o["name"] == actor)
        if (i + 1) % 25 == 0:
            print(f"  {i + 1}/{len(candidates)}", file=sys.stderr)
    seen_ids = set()
    placements = [o for o in placements if not (o["objid"] in seen_ids or seen_ids.add(o["objid"]))]
    placements = [o for o in placements if not o.get("hard_mode")]   # Master Mode only

    # Location markers for labels.
    tags = [o for o in radar_objs('actor:"LocationTag"') if o.get("messageid") in markers]

    def label(spot):
        if spot["location"]:   # radar only sets this inside Hyrule Castle
            return "Hyrule Castle: " + spot["location"]
        best = min(tags, key=lambda o: (o["pos"][0] - spot["x"]) ** 2 + (o["pos"][2] - spot["z"]) ** 2,
                   default=None)
        if best and math.hypot(best["pos"][0] - spot["x"], best["pos"][2] - spot["z"]) <= NEAR_LABEL:
            name = markers[best["messageid"]]
            inside = math.hypot(best["pos"][0] - spot["x"], best["pos"][2] - spot["z"]) <= spot["r"]
            return name if inside else "near " + name
        return spot["map_name"]

    def yields(o):
        actor = o["name"]
        own = display(actor)
        drop = o.get("drop")
        if drop and drop[0] == 1:          # fixed DropActor: drops exactly that item
            got = {display(drop[1]): 1.0} if display(drop[1]) in scope else {}
        else:
            base = drop[1] if drop and drop[0] == 2 else "Normal"
            got = dict(expected(actor, base))
        if own in scope:
            got[own] = 1.0                 # the placed item itself (don't also count its table)
        return got

    # Placements stacked at the exact same spot are alternatives, not extra copies: e.g. the
    # Coliseum Ruins has Lynel, Blue-Maned, White-Maned and Silver Lynel placed at one point.
    # Count each stack once, averaging its expected drops.
    stacks = collections.defaultdict(list)
    for o in placements:
        kind = "Enemy" if o["name"].startswith("Enemy_") else o["name"]
        stacks[(round(o["pos"][0]), round(o["pos"][1]), round(o["pos"][2]), kind)].append(o)

    sources = collections.defaultdict(list)
    actor_stats = collections.defaultdict(collections.Counter)
    for stack in stacks.values():
        total = collections.defaultdict(float)
        for o in stack:
            for m, w in yields(o).items():
                total[m] += w / len(stack)
        labels = list(dict.fromkeys(display(o["name"]) for o in stack))
        own = " / ".join(labels)
        o = stack[0]
        boss = o["name"].startswith(BOSS_PREFIXES)
        x, z = o["pos"][0], o["pos"][2]
        for m, w in total.items():
            if w < MIN_WEIGHT:
                continue
            sources[m].append((x, z, w, own, o.get("location"), o.get("map_name"), boss,
                               bool(re.match(SCALING_ENEMIES, o["name"]))))
            actor_stats[m][own] += 1

    result, report = {}, []
    for m, cat in materials:
        src = sources.get(m, [])
        if cat == "Dragon parts":
            dragon = next(d for d in DRAGON_RAILS if m.startswith(d) or f"of {d}'s" in m)
            routes = dragon_route(DRAGON_RAILS[dragon])
            entry = {"dragon": dragon, "shoot": next(w for k, w in DRAGON_SHOOT if k in m),
                     "route": [[round(x), round(z)] for x, z in routes[0]]}
            if len(routes) > 1:
                entry["alt_routes"] = [[[round(x), round(z)] for x, z in r] for r in routes[1:]]
            if len(routes) > 1:
                entry["note"] = f"{dragon} has {len(routes)} separate routes; the dashed line is the other one."
            result[m] = entry
            report.append((m, len(src), 0, f"dragon route ({dragon})"))
            continue
        spots, _ = find_spots(src)
        pts = sorted({(int(round(x / POINT_SNAP) * POINT_SNAP), int(round(z / POINT_SNAP) * POINT_SNAP))
                      for x, z, *_ in src})
        if not spots:
            if m in NONE_REASONS:
                reason = NONE_REASONS[m]
            elif not src:
                reason = "No fixed placements or respawning drop sources found in the game data."
            else:
                reason = (f"{len(src)} sources found, but none cluster densely enough to be worth a trip "
                          f"(best spot < {ABS_MIN_YIELD:g} expected items).")
            result[m] = {"none": reason}
            if pts:
                result[m]["points"] = [list(p) for p in pts]
            report.append((m, len(src), 0, "none"))
            continue
        out_spots = []
        for s in spots:
            out_spots.append({
                "x": round(s["x"]), "z": round(s["z"]), "r": int(round(s["r"] / 10) * 10),
                "yield": round(s["yield"], 1), "place": label(s),
                "sources": [[n, c] for n, c in s["sources"]],
            })
        entry = {"spots": out_spots, "points": [list(p) for p in pts]}
        notes = []
        if sum(s["scaling_yield"] for s in spots) > 0.5 * sum(s["yield"] for s in spots):
            notes.append("Enemy drops: yields assume the enemy variants placed in the game data. Enemies "
                         "rank up to stronger variants as you progress, so the drop mix can shift.")
        if m == "Acorn":
            notes.append("Mostly from trees: their drop tables give about 0.2 acorns per tree "
                         "(20% chance), so expect a few per grove, not one per tree.")
        if cat == "Plants":
            notes.append("Counts plants placed in the map data; any the game spawns dynamically "
                         "are not included.")
        if notes:
            entry["note"] = " ".join(notes)
        result[m] = entry
        report.append((m, len(src), len(out_spots), out_spots[0]["place"]))

    # ---- shops, NPCs and places
    all_materials = load_materials(all_categories=True)
    npcs = [o for o in radar_objs("actor:Npc") if o["name"].startswith("Npc_") and not o.get("hard_mode")]
    fairies = [o for o in npcs if o["name"].startswith("Npc_DressFairy_")]
    places = base_places(tags, markers, fairies, display)
    base = list(places)

    shop_data = fetch_json(RADAR_RAW.replace("content/", "") + "shop_data.json", key="shop_data.json")
    merchants = fetch_json(RADAR_RAW.replace("content/", "") + "merchants.json", key="merchants.json")
    walking = {m["UnitConfigName"] for m in merchants if m.get("LinksToRail")}
    shop_names = shop_data["names"]
    placed = collections.defaultdict(list)
    for o in npcs:
        placed[o["name"]].append(o)

    def placements_of(key):       # shop key -> NPC placements (Kilton's key has an "_A" suffix)
        return placed.get(key) or placed.get(key.rsplit("_", 1)[0], [])

    shop_keys = sorted(set(k for k in shop_data["data"] if not k.startswith(NOT_SHOPS)) | set(shop_names))
    mat_names = {m for m, _ in all_materials}
    shops_for = collections.defaultdict(list)
    for key in shop_keys:
        objs = placements_of(key)
        npc = display(objs[0]["name"]) if objs else display(key)
        shop_name = shop_names.get(key)
        stock = shop_stock(shop_data["data"].get(key, {}), names)
        for o in objs:
            x, z = o["pos"][0], o["pos"][2]
            places.append({"n": shop_name or f"{npc} (shop)", "t": "shop", "x": round(x), "z": round(z),
                           "area": nearest_place(base, x, z)})
            for item, (price, tables) in stock.items():
                if item not in mat_names:
                    continue
                e = {"shop": shop_name or npc, "npc": npc, "place": nearest_place(base, x, z),
                     "x": round(x), "z": round(z),
                     "price": None if key in NON_RUPEE_SHOPS else price}
                if "Normal" not in tables:
                    e["stock"] = "/".join(tables)     # e.g. "Rain": only in that stock table
                if key in walking:
                    e["walks"] = True                  # wandering merchant: x,z is where it starts
                shops_for[item].append(e)
    shop_keys_without_stock = [shop_names[k] for k in shop_names if k not in shop_data["data"]]

    npc_count = set()
    for o in npcs:
        name = names.get(o["name"])
        if not name or name in GENERIC_NPC_NAMES or o["name"].startswith("Npc_DressFairy_"):
            continue
        npc_count.add(name)
        places.append({"n": name, "t": "npc", "x": round(o["pos"][0]), "z": round(o["pos"][2]),
                       "area": nearest_place(base, o["pos"][0], o["pos"][2])})

    for m, cat in all_materials:
        if shops_for.get(m):
            result.setdefault(m, {})["shops"] = shops_for[m]

    write_output(result)
    write_places(places)
    print_report(report, actor_stats)
    print(f"\nplaces: {dict(collections.Counter(p['t'] for p in places))}; "
          f"named NPCs kept: {len(npc_count)}")
    print("materials with shops:", {m: len(v) for m, v in shops_for.items()})
    print("named shops with no stock data:", shop_keys_without_stock)


# ---------------------------------------------------------------- places and shops

def base_places(tags, markers, fairies, display):
    """Named LocationTags (one per name) plus the Great Fairy fountains."""
    by_name = collections.defaultdict(list)
    for o in tags:
        by_name[markers[o["messageid"]]].append(o)
    places = []
    for name, objs in by_name.items():
        if name == "Great Fairy Fountain":
            continue                      # replaced by the named fountains below
        # Several tags can share a name (Hateno Village has 6 trigger areas, none marked as
        # the main one): use the medoid, the tag closest to the group's centre.
        cx = sum(o["pos"][0] for o in objs) / len(objs)
        cz = sum(o["pos"][2] for o in objs) / len(objs)
        o = min(objs, key=lambda o: (o["pos"][0] - cx) ** 2 + (o["pos"][2] - cz) ** 2)
        mid = o["messageid"]
        if mid.startswith("Dungeon"):
            t = "shrine"
        elif name.endswith(" Tower") and name != "Castle Town Watchtower":
            t = "tower"
        elif name.endswith(" Stable"):
            t = "stable"
        elif name in TOWNS:
            t = "town"
        else:
            t = "place"
        places.append({"n": name, "t": t, "x": round(o["pos"][0]), "z": round(o["pos"][2])})
    fountains = by_name.get("Great Fairy Fountain", [])
    for f in fairies:
        x, z = f["pos"][0], f["pos"][2]
        if fountains:   # place the marker on the fountain's own tag when one is close
            o = min(fountains, key=lambda o: (o["pos"][0] - x) ** 2 + (o["pos"][2] - z) ** 2)
            if math.hypot(o["pos"][0] - x, o["pos"][2] - z) < 200:
                x, z = o["pos"][0], o["pos"][2]
        places.append({"n": f"Great Fairy Fountain ({display(f['name'])})", "t": "fairy",
                       "x": round(x), "z": round(z)})
    return places


def nearest_place(places, x, z):
    """Nearest named place, preferring a town or stable within 400 units (NPCs live there)."""
    d2 = lambda p: (p["x"] - x) ** 2 + (p["z"] - z) ** 2  # noqa: E731
    hubs = [p for p in places if p["t"] in ("town", "stable") and d2(p) <= 400 ** 2]
    return min(hubs or places, key=d2)["n"]


def shop_stock(shop, names):
    """{item display name: (price, [non-Normal table names it appears in])} for one shop."""
    stock = {}
    for table, t in shop.items():
        if table == "Header" or table in SKIP_SHOP_TABLES:
            continue
        for i in range(1, t.get("ColumnNum", 0) + 1):
            item = names.get(t[f"ItemName{i:03d}"], t[f"ItemName{i:03d}"])
            price = t.get(f"ItemPrice{i:03d}")
            prev = stock.get(item)
            tables = (prev[1] if prev else []) + [table]
            stock[item] = (prev[0] if prev and table != "Normal" else price, tables)
    return stock


def write_output(result):
    today = datetime.date.today().isoformat()
    lines = [
        f"// Generated by tools/build_hotspots.py on {today} from radar.zeldamods.org + leoetlino/botw. "
        "Do not edit by hand.",
        "// Coordinates are BotW world units (x east, z south). yield = expected items from one sweep of "
        "the sources inside r.",
        "const HOTSPOTS = {",
    ]
    items = list(result.items())
    for i, (m, entry) in enumerate(items):
        comma = "," if i < len(items) - 1 else ""
        lines.append(f"  {json.dumps(m)}: {json.dumps(entry, separators=(',', ':'), ensure_ascii=False)}{comma}")
    lines.append("};")
    with open(OUT, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print(f"Wrote {OUT} ({os.path.getsize(OUT) // 1024} KB)", file=sys.stderr)


def write_places(places):
    today = datetime.date.today().isoformat()
    order = ["town", "stable", "tower", "shrine", "fairy", "place", "shop", "npc"]
    places = sorted(places, key=lambda p: (order.index(p["t"]), p["n"], p["x"], p["z"]))
    lines = [f"// Generated by tools/build_hotspots.py on {today} from radar.zeldamods.org. "
             "Do not edit by hand.",
             "const PLACES = ["]
    lines += ["  " + json.dumps(p, separators=(",", ":"), ensure_ascii=False) + "," for p in places]
    lines[-1] = lines[-1].rstrip(",")
    lines.append("];")
    with open(OUT_PLACES, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print(f"Wrote {OUT_PLACES} ({os.path.getsize(OUT_PLACES) // 1024} KB)", file=sys.stderr)

def print_report(report, actor_stats):
    w = max(len(r[0]) for r in report)
    print(f"{'Material':<{w}}  sources  spots  top spot")
    for m, n, k, top in report:
        print(f"{m:<{w}}  {n:>7}  {k:>5}  {top}")
    if "-v" in sys.argv:
        for m, c in actor_stats.items():
            print(m, c.most_common(8))


if __name__ == "__main__":
    main()
