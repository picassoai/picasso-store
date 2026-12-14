#!/usr/bin/env python3
# coding: utf-8
"""Generate the crawlable static pages, sitemap.xml and robots.txt.

Every "page" on this site is really one HTML file plus a query string, so the
source a crawler sees before it runs any JavaScript carries a generic title and
no product links at all. These generated files give the pages that matter a real
title, description and body in the source; app.js then renders the full
interactive page over the top from window.ROUTE.

Run from the site root after changing data.js:

    python tools/build-static.py
"""

import io
import itertools
import json
import os
import re
import subprocess
import sys

SITE = "https://picassointelligence.com"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Pages that depend on cart or session state have nothing to index and would
# only burn crawl budget.
# The policy pages still ship placeholder copy, so they are unlinked and kept
# out of the index until real terms replace them.
NOINDEX = [
    "cart.html", "checkout.html", "summary.html", "compare.html", "search.html",
    "thank-you.html", "404.html", "track.html",
    # The policy pages stay crawlable: shipping and returns terms are a trust
    # signal for a commerce site, and Merchant Center expects to reach them.
]

STATIC_PAGES = [
    "index.html", "select.html", "contact.html",
    # Hand-written, but indexable and worth listing: buyers do read the terms
    # before a first order from a supplier they have not used.
    "shipping-policy.html", "refund-policy.html",
    "terms-of-service.html", "privacy-policy.html",
    # "what does the 9 in AK80-9 mean" is a real search, and nobody - CubeMars
    # included - answers it in English.
    "part-numbers.html",
]

# Served, but kept out of the sitemap on purpose: the cart, the checkout, the
# order pages. They still need the Google tag - thank-you.html is where a
# purchase is counted, and gtag() is undefined on a page that never loaded it -
# so they take the tag alone, without the header and footer they render for
# themselves. The redirect stubs stay out: a page that bounces on load would
# only report a visit nobody made.
TAGGED_PAGES = [
    "cart.html", "checkout.html", "thank-you.html", "track.html",
    "product.html", "collection.html", "compare.html", "search.html",
    "summary.html", "404.html",
    # Superseded and discontinued parts. Noindex, but a reader lands here and
    # clicks through to the replacement, so an untagged one would drop the
    # click id and leave the sale that follows unattributed.
    "ak40-10-kv170-with-driver.html", "ak45-10-kv75-with-driver.html",
    "ak45-36-kv80-with-driver.html",
]


def json_dump(obj):
    return json.dumps(obj, indent=2, ensure_ascii=False, sort_keys=True) + "\n"


def read(path):
    return io.open(os.path.join(ROOT, path), encoding="utf-8").read()


def write(path, text):
    full = os.path.join(ROOT, path)
    io.open(full, "w", encoding="utf-8", newline="\n").write(text)
    return path


def esc(s):
    return (str(s).replace("&", "&amp;").replace("<", "&lt;")
            .replace(">", "&gt;").replace('"', "&quot;"))


def lead_num(v):
    """Spec values sometimes carry a trailing stray label from the source PDF
    ("9 Km (N.m/sqrtW) 0.15"). Only the leading number is the value."""
    m = re.match(r"\s*(-?\d+(?:\.\d+)?)", str(v or ""))
    return m.group(1) if m else ""


def last_commit_date():
    try:
        out = subprocess.check_output(
            ["git", "log", "-1", "--format=%cs"], cwd=ROOT, stderr=subprocess.DEVNULL)
        return out.decode().strip()
    except Exception:
        return ""


# ---------------------------------------------------------------- parse data.js

def parse_products(src):
    out = []
    pat = re.compile(
        r'\{\s*id:\s*"([a-z0-9\-]+)",\s*name:\s*"([^"]+)",\s*brand:\s*"([^"]*)",'
        r'\s*series:\s*"([^"]*)",\s*collection:\s*"([^"]*)".*?price:\s*([0-9.]+)'
        r'(.*?)(?=\n  \{ id:|\n\];)', re.S)
    for m in pat.finditer(src):
        pid, name, brand, series, coll, price, tail = m.groups()
        head = tail[:400]
        # Read specs from inside the specs block only. Taking every quoted pair
        # in the tail would sweep in variantLabel, blurb and the image names as
        # though a reader had asked for them.
        sp = re.search(r'specs: \{(.*?)\}, images', tail, re.S)
        specs = dict(re.findall(r'"([^"]+)"\s*:\s*"([^"]*)"', sp.group(1))) if sp else {}
        imgs = re.search(r'images: \[([^\]]*)\]', tail)
        blurb = re.search(r'blurb: "((?:[^"\\]|\\.)*)"', tail)
        # Dimensioned drawings, wiring diagrams and cogging-torque plots, which
        # the manufacturer publishes and we did not carry. Read as pairs so a
        # caption cannot drift away from the file it belongs to.
        dls = re.search(r'downloads: \[(.*?)\]', tail, re.S)
        downloads = re.findall(
            r'\{\s*f:\s*"([^"]+)",\s*t:\s*"([^"]+)",\s*s:\s*"([^"]+)"\s*\}',
            dls.group(1)) if dls else []
        tch = re.search(r'tech: \[(.*?)\]', tail, re.S)
        tech = re.findall(r'\{\s*f:\s*"([^"]+)",\s*t:\s*"([^"]+)"\s*\}',
                          tch.group(1)) if tch else []
        vid = re.search(r'video: \{\s*v:\s*"([^"]*)",\s*p:\s*"([^"]*)"\s*\}', tail)

        def field(key):
            m2 = re.search(r'%s: "((?:[^"\\]|\\.)*)"' % key, head)
            return m2.group(1).replace('\\"', '"') if m2 else ""

        grp = re.search(r'variantGroup: "([^"]+)"', head)
        out.append({
            "id": pid, "name": name, "brand": brand, "series": series,
            "collection": coll, "price": float(price), "specs": specs,
            "group": grp.group(1) if grp else None,
            "blurb": blurb.group(1).replace('\\"', '"') if blurb else "",
            "images": re.findall(r'"([^"]+)"', imgs.group(1)) if imgs else [],
            "tech": tech,
            "downloads": downloads,
            "video": {"v": vid.group(1), "p": vid.group(2)} if vid else None,
            "variantLabel": field("variantLabel"),
            "variantAxis": field("variantAxis"),
            "variantGroupName": field("variantGroupName"),
            "fit": field("fit"),
            # A date when the next batch is expected, or "". Absence means
            # nothing is claimed either way: this site has never said "in
            # stock" about anything, because the goods are built to a
            # schedule in China and the claim would not hold. Saying a part
            # is NOT on the shelf is a different kind of statement, and the
            # one a buyer needs - Atlas paid for four AKE80-8 and found out
            # afterwards, from an email.
            "fittedAlternative": field("fittedAlternative"),
            "variantFigure": field("variantFigure"),
        })
    # The cheapest of a group is the one listings link to; the others keep their
    # page so old links still resolve, but point their canonical at it and stay
    # out of the sitemap so Google indexes one page per motor.
    lead = {}
    for pr in out:
        g = pr["group"]
        if g and (g not in lead or pr["price"] < lead[g]["price"]):
            lead[g] = pr
    for pr in out:
        pr["lead"] = lead[pr["group"]]["id"] if pr["group"] else pr["id"]

    # A variant earns its own place in the index when it is a different thing
    # to buy. With the specifications in the source, the encoder, hall sensor,
    # driver-board and grade variants come out 79-84% alike - different enough
    # that the right one should be findable, and someone searching for the
    # encoder version should not land on the one without.
    #
    # The clockwise and counter-clockwise thrusters are not that. Same price,
    # same specification table to the last row, same photographs: one product
    # mirrored, 99.5% identical however much true copy is added, because there
    # is nothing further that honestly differs. That is what a canonical is
    # for, so those still point at one page.
    for pr in out:
        twin = pr["group"] and pr["lead"] != pr["id"]
        if twin:
            boss = next(q for q in out if q["id"] == pr["lead"])
            same = pr["price"] == boss["price"] and pr["specs"] == boss["specs"]
        pr["canonical"] = pr["lead"] if (twin and same) else pr["id"]
    return out


def parse_joints(src):
    """Only the humanoid application defines joints today; the shape is generic
    so another application can add a joints array without touching this."""
    apps = []
    for am in re.finditer(r'\{\s*id:\s*"([a-z\-]+)",\s*name:\s*"([^"]+)",\s*art:', src):
        apps.append((am.start(), am.group(1), am.group(2)))
    result = []
    for i, (pos, aid, aname) in enumerate(apps):
        end = apps[i + 1][0] if i + 1 < len(apps) else len(src)
        block = src[pos:end]
        scale = re.search(r'jointScale:\s*"([^"]*)"', block)
        for jm in re.finditer(
                r'id:\s*"([a-z]+)",\s*name:\s*"([^"]+)",\s*group:\s*"([^"]+)",'
                r'\s*note:\s*"((?:[^"\\]|\\.)*)"', block):
            # A joint names its own parts, in a list that follows its note.
            # Without this joint_page shipped an empty [data-grid], so
            # "Knee joint actuators" carried no link to a single actuator -
            # the same omission application_page had, on the seven pages an
            # ad for a humanoid joint lands on. The application's own
            # products list sits after all the joints, so the first match
            # after the note is always this joint's.
            tail = block[jm.end():]
            nxt = tail.find('id: "')
            own = re.search(r'products: \[(.*?)\]',
                            tail[:nxt] if nxt > 0 else tail, re.S)
            result.append({
                "app": aid, "appName": aname,
                "id": jm.group(1), "name": jm.group(2), "group": jm.group(3),
                "note": jm.group(4).replace('\\"', '"'),
                "products": re.findall(r'"([^"]+)"', own.group(1)) if own else [],
                "scale": scale.group(1) if scale else "",
            })
    return result


# ---------------------------------------------------------------- page template

# Filled by main() once the taxonomy is parsed. app.js replaces both mounts
# with the rendered header and footer (it assigns outerHTML, so whatever is
# here is discarded, not duplicated) - but a crawler reads what is here, and
# before this the two mounts were empty divs. Every page shipped zero links,
# which meant a crawl that started at the homepage reached eleven of a hundred
# and eighty pages and no page passed any authority to another.
NAV_HTML = ""
FOOT_HTML = ""

# The Google tag. Ads measures no conversion without it, and Google rejects a
# page carrying two, so it travels behind a marker: page() writes it once into
# a fresh document, and inject_shell() strips any earlier one before writing a
# new one, so a rebuild replaces rather than stacks.
GTAG_HTML = """<!--gtag-->
<script async src="https://www.googletagmanager.com/gtag/js?id=AW-18556985810"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','AW-18556985810');</script>
<!--/gtag-->"""


def nav_markup(cols, apps):
    shop = "".join('<li><a href="%s.html">%s</a></li>' % (slugify(c["name"]), esc(c["name"]))
                   for c in cols)
    use = "".join('<li><a href="actuators-for-%s.html">%s</a></li>'
                  % (slugify(a["name"]), esc(a["name"])) for a in apps)
    return ('<nav id="site-header" aria-label="Main">'
            '<a href="index.html">Picasso Intelligence</a>'
            '<ul>%s</ul><ul>%s</ul>'
            '<ul><li><a href="select.html">Find by spec</a></li>'
            '<li><a href="comparisons.html">Comparisons</a></li>'
            '<li><a href="part-numbers.html">How to read a part number</a></li>'
            '<li><a href="contact.html">Contact</a></li></ul></nav>') % (shop, use)


def foot_markup(cols):
    shop = "".join('<li><a href="%s.html">%s</a></li>' % (slugify(c["name"]), esc(c["name"]))
                   for c in cols)
    return ('<footer id="site-footer">'
            '<ul>%s</ul>'
            '<ul><li><a href="shipping-policy.html">Shipping</a></li>'
            '<li><a href="refund-policy.html">Returns</a></li>'
            '<li><a href="terms-of-service.html">Terms</a></li>'
            '<li><a href="privacy-policy.html">Privacy</a></li>'
            '<li><a href="comparisons.html">Comparisons</a></li>'
            '<li><a href="part-numbers.html">How to read a part number</a></li>'
            '<li><a href="contact.html">Contact</a></li></ul>'
            '<p>Picasso Intelligence LLC, New York.</p></footer>') % shop


def inject_gtag(html):
    """The Google tag, and nothing else, for pages that own their own shell.

    Marker discipline matches the nav: clear what an earlier build wrote
    before writing it again, so no page ends up carrying two tags.
    """
    html = re.sub(r"<!--gtag-->.*?<!--/gtag-->\n?", "", html, flags=re.S)
    return html.replace("</head>", GTAG_HTML + "\n</head>", 1)


def inject_shell(html):
    """Put the same header and footer into the hand-written pages.

    index.html and the policy pages are written by hand, not by page(), and
    they carried the same empty mounts - so the homepage, of all things,
    offered a crawler three links. The markers make this safe to run again:
    a second build replaces what the first one wrote rather than nesting it.
    """
    html = re.sub(r'<!--nav-->.*?<!--/nav-->|<div id="site-header"></div>',
                  lambda m: "<!--nav-->" + NAV_HTML + "<!--/nav-->", html, flags=re.S)
    html = re.sub(r'<!--foot-->.*?<!--/foot-->|<div id="site-footer"></div>',
                  lambda m: "<!--foot-->" + FOOT_HTML + "<!--/foot-->", html, flags=re.S)
    html = inject_gtag(html)
    # index.html is the page an engine reads to learn who the site belongs to,
    # and it is hand-written, so page() never reached it. The marker is
    # written on the first run and replaced on every one after.
    extra = org_ld()
    faq = faq_ld(html)
    if faq:
        extra += '</script>\n<script type="application/ld+json">' + faq
    org = ('<!--org--><script type="application/ld+json">%s</script><!--/org-->'
           % extra)
    if "<!--org-->" in html:
        html = re.sub(r"<!--org-->.*?<!--/org-->", lambda m: org, html, flags=re.S)
    elif "</body>" in html:
        html = html.replace("</body>", org + "\n</body>", 1)
    return html


# ------------------------------------------------- side-by-side comparisons
#
# "AK80-8 vs AK80-9" is a real search and the page that answers it today
# belongs to a forum. What this must not become is a page per pair: a hundred
# and ten products make six thousand pairs, almost all of them between things
# nobody would hold up against each other, and six thousand near-empty pages
# on a hundred and thirty-five page site is exactly the pattern Google's
# helpful-content guidance is aimed at. The pairs are chosen, not enumerated.
#
# A pair qualifies when a buyer would really be deciding between the two:
# within thirty percent of each other on the figures that pick a joint, in
# the same part of the catalogue, one entry per variant group so the encoder
# and no-encoder builds of one motor do not produce four copies of the same
# comparison. The catalogue grouping does work the numbers cannot - a gimbal
# motor and a frameless inrunner can match on torque and diameter by
# coincidence, and one of them is a rotor and a stator with no housing.

INTEGRATED_COLLECTIONS = frozenset(("ak", "ake", "aka", "akh"))

# Each axis, which way wins it, how a winner is described, and the noun to
# use when recommending. Every claim on every comparison page is assembled
# from this table and from the catalogue's own figures.
AXES = (
    # key, better, verb, how the winner reads, unit, what to choose it for,
    # the noun used when the two tie, and which number to read out of a cell
    # that holds a range.
    ("Rated Torque (N·m)", "more", "has", "more continuous torque",
     "N·m", "more continuous torque", "continuous torque", "first"),
    ("Peak Torque (N·m)", "more", "has", "more peak torque",
     "N·m", "more peak torque", "peak torque", "first"),
    # Two windings of one frame differ on nothing else that matters. Without
    # these the GL80 KV60 and KV30 - same torque, same size, same price -
    # compared on output speed alone, which reads as "buy the fast one" and
    # leaves out the reason the slow one exists.
    ("Kt (N·m/A)", "more", "has", "a higher torque constant",
     "N·m/A", "more torque per amp", "torque constant", "first"),
    ("Rated Current (A)", "less", "draws", "less current at its rating",
     "A", "a lower current draw", "current draw", "first"),
    ("Weight (g)", "less", "is", "lighter", "g", "less weight", "weight",
     "first"),
    ("OD (mm)", "less", "is", "narrower", "mm", "a smaller diameter",
     "diameter", "first"),
    ("Height (mm)", "less", "is", "shallower", "mm", "less depth", "depth",
     "first"),
    ("Rated Speed (RPM)", "more", "turns", "faster at the output", "RPM",
     "more output speed", "output speed", "first"),
    # Thrusters publish none of the above, so a shallow-water unit against a
    # deep-water one compared on nothing at all and said so.
    ("Maximum Bollard Thrust (kgf)", "more", "puts out", "more thrust",
     "kgf", "more thrust", "thrust", "first"),
    ("Applicable Water Depth", "more", "is", "rated deeper", "",
     "a greater working depth", "working depth", "last"),
    ("Weight in Air (g)", "less", "is", "lighter in air", "g",
     "less weight in air", "weight in air", "first"),
)
THRUST = "Maximum Bollard Thrust (kgf)"


def andjoin(items):
    items = [i for i in items if i]
    if len(items) < 2:
        return items[0] if items else ""
    return ", ".join(items[:-1]) + " and " + items[-1]


def fmt_price(v):
    return ("%.2f" % v).rstrip("0").rstrip(".")


def cmp_num(p, key, which="first"):
    """A number out of the cell, for ranking only.

    lead_num wants the number at the start of the value and the thrust column
    is written ">=7 kgf", so this searches instead. Depth is written as a
    range - "0-350 m" - where the figure that decides anything is the end of
    it, so `which` says which end to read."""
    ns = re.findall(r"-?\d+(?:\.\d+)?", str(p["specs"].get(key) or ""))
    if not ns:
        return None
    return float(ns[-1] if which == "last" else ns[0])


def comparable(a, b, keys, tol=0.30):
    for k in keys:
        x, y = cmp_num(a, k), cmp_num(b, k)
        if not x or not y or max(x, y) / min(x, y) > 1 + tol:
            return False
    return True


def compare_family(p):
    return ("Integrated actuators" if p["collection"] in INTEGRATED_COLLECTIONS
            else {"frameless": "Frameless motors",
                  "gimbal": "Gimbal motors",
                  "underwater": "Underwater thrusters",
                  "directdrive": "Direct drive motors"}.get(
                      p["collection"], p["collection"].title()))


def compare_pairs(products):
    reps = [p for p in products
            if p["price"] and p["id"] == (p["lead"] or p["id"])]
    motors = [p for p in reps
              if cmp_num(p, "Rated Torque (N·m)") and cmp_num(p, "OD (mm)")]
    thrusters = [p for p in reps if cmp_num(p, THRUST)]
    out = [(a, b) for a, b in itertools.combinations(motors, 2)
           if compare_family(a) == compare_family(b)
           and comparable(a, b, ("Rated Torque (N·m)", "OD (mm)"))]
    out += [(a, b) for a, b in itertools.combinations(thrusters, 2)
            if comparable(a, b, (THRUST,))]

    # The rungs of a range, which the rule above cannot reach.
    #
    # Thirty per cent answers "which of these two similar parts", and that is
    # not the question a range asks. The AKE ladder steps 5 -> 12 -> 55 N.m:
    # consecutive models are 2.4 and 4.6 times apart, so every neighbouring
    # pair fell outside the tolerance and the series a customer was actively
    # choosing between had no comparison page at all. Verterra bought the 5
    # and the 55, then wrote back asking about the middle one - "which rung"
    # is a real question and a different one.
    #
    # Only neighbours: AKE60-8 against AKE90-8 is not a decision anybody is
    # making, and pairing every rung with every other rung is how this turns
    # back into enumeration.
    seen = {frozenset((a["id"], b["id"])) for a, b in out}
    ladders = {}
    for p in motors + thrusters:
        rung = cmp_num(p, "Rated Torque (N·m)") or cmp_num(p, THRUST)
        if rung and p["series"]:
            ladders.setdefault(p["series"], []).append((rung, p))
    for rungs in ladders.values():
        rungs.sort(key=lambda t: (t[0], t[1]["id"]))
        for (_x, a), (_y, b) in zip(rungs, rungs[1:]):
            key = frozenset((a["id"], b["id"]))
            if key not in seen:
                seen.add(key)
                out.append((a, b))
    return out


def compare_slug(a, b):
    return "%s-vs-%s" % (a["id"], b["id"])


def verdict(a, b):
    """What each one wins on, and what they tie on.

    When two parts differ on nothing this compares, the page says that.
    Manufacturing a distinction would be the easiest thing here to generate
    and the only claim on the page that was not true."""
    wins = {a["id"]: [], b["id"]: []}
    tied = []
    for key, direction, verb, phrase, unit, recommend, noun, which in AXES:
        x, y = cmp_num(a, key, which), cmp_num(b, key, which)
        if x is None or y is None:
            continue
        if abs(x - y) < 1e-9:
            tied.append(noun)
            continue
        hi = x > y
        better = (a if hi else b) if direction == "more" else (b if hi else a)
        other = b if better is a else a
        wins[better["id"]].append(
            (verb, phrase, recommend,
             ("%s %s" % (better["specs"][key], unit)).strip(),
             ("%s %s" % (other["specs"][key], unit)).strip()))
    return wins, tied


def compare_body(a, b):
    wins, tied = verdict(a, b)

    def side(p):
        got = wins[p["id"]]
        if not got:
            return ""
        # One verb per clause: "has more continuous torque and has more peak
        # torque" was what writing the verb into every item produced.
        clauses, verb, held = [], None, []
        for v, ph, _rec, mine, theirs in got:
            if v != verb and held:
                clauses.append("%s %s" % (verb, andjoin(held)))
                held = []
            verb = v
            held.append("%s (%s against %s)" % (ph, mine, theirs))
        if held:
            clauses.append("%s %s" % (verb, andjoin(held)))
        # Clauses joined with a comma, not another "and": "has more torque
        # and a higher torque constant and draws less current" is three ands
        # in one sentence. With three clauses only the last takes the "and",
        # or the ladder pages read "A, and B, and C".
        joined = clauses[0] if len(clauses) == 1 else (
            ", ".join(clauses[:-1]) + ", and " + clauses[-1])
        return "The %s %s." % (esc(p["name"]), joined)

    lead = " ".join(x for x in (side(a), side(b)) if x) or (
        "The %s and the %s publish the same figures on every point compared "
        "here." % (esc(a["name"]), esc(b["name"])))
    if tied:
        lead += " They match on %s." % andjoin(tied)

    # Price against the figure the part is actually bought for. A reader
    # comparing two actuators is dividing one by the other whether or not the
    # page does it for them.
    money = ["The %s is US$%s and the %s is US$%s."
             % (esc(a["name"]), fmt_price(a["price"]),
                esc(b["name"]), fmt_price(b["price"]))]
    per = []
    for p in (a, b):
        t = cmp_num(p, "Rated Torque (N·m)")
        k = cmp_num(p, THRUST)
        if t:
            per.append("US$%.2f per rated N·m for the %s"
                       % (p["price"] / t, esc(p["name"])))
        elif k:
            per.append("US$%.2f per kgf of thrust for the %s"
                       % (p["price"] / k, esc(p["name"])))
    if len(per) == 2:
        money.append("That is %s." % andjoin(per))

    def pick(p):
        got = wins[p["id"]]
        if not got:
            return ""
        return ('<li>Choose the <a href="%s.html">%s</a> for %s.</li>'
                % (p["id"], esc(p["name"]),
                   andjoin([rec for _v, _ph, rec, _m, _t in got])))

    picks = "".join(x for x in (pick(a), pick(b)) if x)

    keys = list(a["specs"])
    keys += [k for k in b["specs"] if k not in a["specs"]]
    rows = "".join(
        "<tr%s><th>%s</th><td>%s</td><td>%s</td></tr>"
        % (' class="differs"' if a["specs"].get(k) != b["specs"].get(k) else "",
           esc(k), esc(a["specs"].get(k, "—")),
           esc(b["specs"].get(k, "—")))
        for k in keys)

    return """<section class="page-head compact">
  <div class="wrap">
    <nav class="crumbs"><a href="index.html">Store</a><span>/</span><a href="comparisons.html">Comparisons</a><span>/</span>%s vs %s</nav>
    <h1>%s vs %s</h1>
  </div>
</section>

<div class="wrap-narrow prose">
  <p>%s</p>
  <p>%s</p>
  %s
  <h2>Every published specification</h2>
  <table class="spec-table compare-table">
    <thead><tr><th></th><th><a href="%s.html">%s</a></th><th><a href="%s.html">%s</a></th></tr></thead>
    <tbody>%s</tbody>
  </table>
  <p>Rows the two disagree on are marked; the figures are the manufacturer's. To put
    any other two parts side by side, <a href="compare.html">build your own
    comparison</a>.</p>
</div>""" % (esc(a["name"]), esc(b["name"]), esc(a["name"]), esc(b["name"]),
             lead, " ".join(money),
             ("<h2>Which to buy</h2><ul>%s</ul>" % picks) if picks else "",
             a["id"], esc(a["name"]), b["id"], esc(b["name"]), rows)


def compare_page(a, b):
    slug = compare_slug(a, b)
    return slug, page(
        "%s vs %s | Picasso Intelligence" % (a["name"], b["name"]),
        "%s or %s: torque, size, weight and price side by side, with every "
        "published specification." % (a["name"], b["name"]),
        "%s/%s.html" % (SITE, slug), "null", compare_body(a, b), "comparisons",
        [("Store", "index.html"), ("Comparisons", "comparisons.html"),
         ("%s vs %s" % (a["name"], b["name"]), None)])


def comparisons_index(pairs):
    by = {}
    for a, b in pairs:
        by.setdefault(compare_family(a), []).append((a, b))
    lists = []
    for fam in sorted(by):
        lists.append("<h2>%s</h2><ul>%s</ul>" % (esc(fam), "".join(
            '<li><a href="%s.html">%s vs %s</a></li>'
            % (compare_slug(a, b), esc(a["name"]), esc(b["name"]))
            for a, b in sorted(by[fam], key=lambda ab: ab[0]["name"]))))
    body = """<section class="page-head">
  <div class="wrap">
    <nav class="crumbs"><a href="index.html">Store</a><span>/</span>Comparisons</nav>
    <h1>Comparisons</h1>
  </div>
</section>

<div class="wrap-narrow prose">
  <p>The pairs people actually decide between: two parts within thirty per
    cent of each other on the figures that pick a joint, from the same part of
    the catalogue. Each page puts every published specification side by side,
    works out the price per newton-metre, and says which to buy and why.</p>
  <p>For any other two parts, <a href="compare.html">build your own
    comparison</a>, or <a href="select.html">sort the whole catalogue</a> on
    the column that matters to you.</p>
  %s
</div>""" % "".join(lists)
    return page(
        "Compare actuators and motors side by side | Picasso Intelligence",
        "Side-by-side comparisons of the actuators, motors and "
        "thrusters buyers decide between, with every published specification "
        "and the price per newton-metre.",
        "%s/comparisons.html" % SITE, "null", body, "comparisons",
        [("Store", "index.html"), ("Comparisons", None)])


def llms_txt(products, cols, apps, pairs=()):
    """A plain-text map of the catalogue at /llms.txt.

    The convention is a proposal, not a standard: no major crawler is known to
    fetch this file, and it may never be read. It costs one generated file and
    no change to any page, which is the only reason it is worth doing at all -
    nothing here is relied on, and nothing is said here that the pages do not
    already say.

    Generated from data.js so it cannot go stale behind a price change, and
    every line carries the figure a question would be asked about: a part
    number, a price, and the sentence that distinguishes that model.
    """
    by_coll = {}
    for p in products:
        by_coll.setdefault(p["collection"], []).append(p)
    names = {c["id"]: c["name"] for c in cols}

    out = ["# Picasso Intelligence",
           "",
           "> Robotic actuators, frameless and gimbal motors and underwater "
           "thrusters, sold and supported from the United States.",
           "",
           "Prices are in US dollars and are what the site charges. Import "
           "duty on orders to the United States is paid by us, so there is no "
           "carrier invoice after delivery. Shipping within the United States "
           "is " + freight_sentence() + ". Orders above $5,000 and all orders "
           "outside the United States are quoted individually.",
           ""]

    for cid, items in sorted(by_coll.items(),
                             key=lambda kv: names.get(kv[0], kv[0])):
        out.append("## %s" % names.get(cid, cid))
        out.append("")
        for p in sorted(items, key=lambda q: q["price"]):
            why = p["fit"] or p["blurb"]
            why = re.sub(r"\s+", " ", why).strip()
            if len(why) > 300:
                why = why[:300].rsplit(" ", 1)[0] + "..."
            out.append("- [%s](%s/%s.html): US$%s. %s"
                       % (p["name"], SITE, p["id"],
                          ("%.2f" % p["price"]).rstrip("0").rstrip("."), why))
        out.append("")

    if pairs:
        out += ["## Comparisons", ""]
        for a, b in pairs:
            out.append("- [%s vs %s](%s/%s.html): every published "
                       "specification side by side, with the price per "
                       "newton-metre."
                       % (a["name"], b["name"], SITE, compare_slug(a, b)))
        out.append("")

    out += ["## Choosing a part", ""]
    for a in apps:
        out.append("- [Actuators for %s](%s/actuators-for-%s.html): %s"
                   % (a["name"], SITE, slugify(a["name"]),
                      re.sub(r"\s+", " ", a["blurb"]).strip()))
    out += ["- [How to read a part number](%s/part-numbers.html): "
            "what the digits mean in AK, AKE, AKH, RI, RO, GL, SW, DW and TW "
            "names, and which of them the manufacturer does not publish." % SITE,
            "- [Find by specification](%s/select.html): every part on one "
            "table, sortable by torque, diameter, weight or price." % SITE,
            "",
            "## Terms", "",
            "- [Shipping and import duty](%s/shipping-policy.html)" % SITE,
            "- [Returns](%s/refund-policy.html)" % SITE,
            "- [Contact](%s/contact.html): info@picassointelligence.com" % SITE,
            ""]
    return "\n".join(out)


def faq_ld(html):
    """FAQPage structured data, read off the page's own visible question and
    answer pairs - or "" when the page has none.

    A div.faq holds h3 questions each followed by one p answer. Deriving the
    markup from that rather than keeping a second copy of the text in Python
    means the two cannot disagree, which is the failure this is written to
    avoid: Google's own guidance is that FAQ markup must match what the reader
    sees, and a hand-maintained duplicate drifts the first time a sentence is
    reworded.

    Worth being plain about what this buys. Google withdrew FAQ rich results
    for ordinary sites in 2023 and shows them now only for government and
    health pages, so this will not put a dropdown in the search result. It is
    here because the answer engines read JSON-LD, and a question with an
    answer attached is the form they quote.
    """
    m = re.search(r'<div class="faq">(.*?)</div>', html, re.S)
    if not m:
        return ""
    pairs = re.findall(r"<h3>(.*?)</h3>\s*<p>(.*?)</p>", m.group(1), re.S)
    if not pairs:
        return ""

    def flat(s):
        # The answers carry links and em dashes; strip the tags and collapse
        # the source's line breaks so the stored text reads as one paragraph.
        return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", s)).strip()

    return json.dumps({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
            {"@type": "Question", "name": flat(q),
             "acceptedAnswer": {"@type": "Answer", "text": flat(a)}}
            for q, a in pairs
        ],
    }, ensure_ascii=False)


ORG_ID = SITE + "/#org"

# The freight bands are read from the one table in data.js that the cart and the
# worker also read, not copied here. They were copied here once, as two
# constants, and app.js still carries the note about the shipping page promising
# a flat $10 two revisions after the bands had moved - a number repeated in a
# second place goes stale silently, and nothing fails to say so. Google has no
# field for a free-shipping threshold, so the rate is resolved per product below.
def _us_freight_bands():
    src = read("assets/js/data.js")
    i = src.index("shippingZones: [") + len("shippingZones: ")
    depth, j = 0, i
    while True:
        if src[j] == "[":
            depth += 1
        elif src[j] == "]":
            depth -= 1
            if depth == 0:
                break
        j += 1
    for z in json.loads(src[i:j + 1]):
        if z["code"] == "US":
            return z["rates"]
    raise AssertionError("data.js has no US freight zone")


US_FREIGHT = _us_freight_bands()


def ship_cost(subtotal):
    """The first band the subtotal has not outgrown - the same strict < that
    worker/checkout.js and app.js apply, so $200 exactly ships free in all
    three rather than in two of them."""
    for r in US_FREIGHT:
        if r["upTo"] is None or subtotal < r["upTo"]:
            return float(r["cost"])
    return float(US_FREIGHT[-1]["cost"])


def free_from():
    """The subtotal at which freight stops being charged. app.js works the same
    number out in freeFrom(); both read the band table rather than a sentence
    typed next to it."""
    for n, r in enumerate(US_FREIGHT):
        if not r["cost"]:
            return US_FREIGHT[n - 1]["upTo"] if n else 0
    return None


def _special_handling():
    """The fee rule out of data.js, brace-matched the way the zones are:
    a second copy here is how the shipping page came to promise a rate the
    cart had stopped charging."""
    src = read("assets/js/data.js")
    i = src.index("specialHandling: ") + len("specialHandling: ")
    depth, j = 0, i
    while True:
        if src[j] == "{":
            depth += 1
        elif src[j] == "}":
            depth -= 1
            if depth == 0:
                break
        j += 1
    rule = json.loads(src[i:j + 1])
    assert rule["fee"] > 0, "specialHandling has no fee"
    assert rule["series"], "specialHandling matches no series"
    return rule


SPECIAL_HANDLING = _special_handling()

# "RI or RO", named from the rule and not from the product being rendered:
# the fee is triggered by either line, so an RO page that named only RO
# would be describing a narrower condition than the one being charged.
HANDLING_SERIES = " or ".join(s.replace(" Series", "")
                              for s in SPECIAL_HANDLING["series"])


def handling_note(p):
    """Said on the product page because the cart is too late to learn it.
    A $250 fee on a $48 motor discovered at checkout reads as a bait; said
    here it is a condition of sale the reader can price before adding."""
    if p["series"] not in SPECIAL_HANDLING["series"]:
        return ""
    return ('<p class="notice"><strong>US$%g %s per order.</strong> '
            'This applies once to an order containing any %s Series motor, '
            'however many you buy.</p>'
            % (SPECIAL_HANDLING["fee"], SPECIAL_HANDLING["label"].lower(),
               HANDLING_SERIES))


def freight_note():
    """What app.js already says under the price, said on the crawled page too.
    Without it a search result shows the single-unit freight out of the
    structured data - $75 on the cheapest products - against a page that
    mentions shipping nowhere at all, so the one reader the rate is meant to
    move never learns that it is charged once per order and goes away at the
    threshold."""
    free = free_from()
    if free is None:
        return ""
    return ('<p class="muted" style="font-size:13px">Import duty on US orders '
            'is on us. Freight is charged once per order, not per item, and '
            '<strong>shipping is free on orders of US$%g or more</strong> '
            '&mdash; <a href="shipping-policy.html">see the rates</a>.</p>'
            % free)


def freight_sentence():
    """The band table as prose, built from the table for the same reason the
    table is not copied: a sentence typed beside the rates is how the shipping
    page came to promise a flat $10 after the bands had moved."""
    bits, low = [], 0
    for r in US_FREIGHT:
        amount = "free" if not r["cost"] else "$%g" % r["cost"]
        if r["upTo"] is None:
            bits.append("%s on orders of $%g or more" % (amount, low))
        elif low:
            bits.append("%s from $%g" % (amount, low))
        else:
            bits.append("%s under $%g" % (amount, r["upTo"]))
        low = r["upTo"] if r["upTo"] is not None else low
    return ", ".join(bits[:-1]) + ", and " + bits[-1] if len(bits) > 1 \
        else bits[0]

# deliveryTime is required by Google, and shipping-policy.html deliberately
# publishes no blanket lead time - so unlike everything else in this file these
# two are not read off a page. Confirmed by Hao on 1 November 2026. These
# appear in search results, so they are a promise to the customer: do not
# widen them without checking what we can actually hit.
HANDLING_DAYS = (1, 3)
TRANSIT_DAYS = (3, 7)


def days_qv(lo, hi):
    return {"@type": "QuantitativeValue",
            "minValue": lo, "maxValue": hi, "unitCode": "DAY"}


def shipping_ld(price):
    """OfferShippingDetails for one product, at the rate shipping-policy.html
    charges for the single unit an offer describes."""
    return {
        "@type": "OfferShippingDetails",
        "shippingRate": {
            "@type": "MonetaryAmount",
            "value": "%.2f" % ship_cost(price),
            "currency": "USD",
        },
        "shippingDestination": {
            "@type": "DefinedRegion",
            "addressCountry": "US",
        },
        "deliveryTime": {
            "@type": "ShippingDeliveryTime",
            "handlingTime": days_qv(*HANDLING_DAYS),
            "transitTime": days_qv(*TRANSIT_DAYS),
        },
    }


def return_ld():
    """MerchantReturnPolicy from refund-policy.html: sales are final.

    The page still replaces a wrong item, transit damage, and a defect inside
    six months, all at our cost. But schema.org offers three categories - a
    finite window, an unlimited one, or none - and has no vocabulary for
    "refused except where we are at fault". Declaring the 14-day unopened
    window we no longer offer would be the worse error of the two, so this
    says not permitted and the exceptions stay on the page, where a reader
    sees what they actually cover."""
    return {
        "@type": "MerchantReturnPolicy",
        "applicableCountry": "US",
        "returnPolicyCategory":
            "https://schema.org/MerchantReturnNotPermitted",
    }


def org_ld():
    """The company as one node, repeated on every page under one @id.

    Every page already carried an Organization, but only as the seller inside
    an Offer - enough to say who is selling a motor, not enough to say who we
    are. An engine asked who sells these parts in the United States had
    to infer it from a footer line. This states it, and the @id lets the
    sellers in the offers point at the same node rather than a hundred
    unconnected ones.

    No sameAs: the only social link in data.js is a "#" placeholder, and a
    sameAs pointing nowhere is worse than none. No telephone either, which is
    a deliberate choice on this site, not an omission.
    """
    return json.dumps({
        "@context": "https://schema.org",
        "@type": "Organization",
        "@id": ORG_ID,
        "name": "Picasso Intelligence LLC",
        "alternateName": "Picasso Intelligence",
        "url": SITE + "/",
        "logo": SITE + "/apple-touch-icon.png",
        "email": "info@picassointelligence.com",
        "description": ("Robotic actuators, frameless and gimbal motors and "
                        "underwater thrusters, sold and supported from the "
                        "United States with import duty paid."),
        "address": {
            "@type": "PostalAddress",
            "streetAddress": "215 W 125th St",
            "addressLocality": "New York",
            "addressRegion": "NY",
            "postalCode": "10027",
            "addressCountry": "US",
        },
        "areaServed": {"@type": "Place", "name": "North America"},
    }, ensure_ascii=False)


def crumb_ld(trail):
    """The trail the page already shows, in the form an index reads.

    The visible crumbs have been on the product pages since the last pass;
    this is the same path said again where a crawler looks for it, so a result
    can be filed under Store > Frameless Motors rather than at the root."""
    return json.dumps({
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            dict({"@type": "ListItem", "position": n + 1, "name": name},
                 **({"item": "%s/%s" % (SITE, href)} if href else {}))
            for n, (name, href) in enumerate(trail)
        ],
    }, ensure_ascii=False)


def page(title, desc, canonical, route, body, page_attr, crumbs=()):
    body = '%s\n<script type="application/ld+json">%s</script>' % (
        body, org_ld())
    if crumbs:
        body += '\n<script type="application/ld+json">%s</script>' % crumb_ld(crumbs)
    return """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta name="theme-color" content="#548490">
<title>%s</title>
<meta name="description" content="%s">
<link rel="canonical" href="%s">
<link rel="stylesheet" href="assets/css/site.css">
%s
</head>
<body data-page="%s">

%s

%s

%s

<!-- Generated by tools/build-static.py - do not edit by hand. -->
<script>window.ROUTE = %s;</script>
<script src="assets/js/data.js"></script>
<script src="assets/js/art.js"></script>
<script src="assets/js/app.js"></script>
</body>
</html>
""" % (esc(title), esc(desc), canonical, GTAG_HTML, page_attr, NAV_HTML, body, FOOT_HTML, route)


def torque_text(v):
    """Under a newton-metre, say it in mN·m: "0.024 N·m" is not how anyone
    writes 24 millinewton-metres, and the site's own tiles already switch."""
    f = float(v)
    return ("%g mN·m" % round(f * 1000, 3)) if f < 1 else ("%g N·m" % f)


def integrated_ids(src):
    """Every collection under the Integrated family. Derived rather than
    listed: the noun below used to test for "integrated" alone, and when the
    series became collections of their own, thirty actuators silently started
    calling themselves accessories."""
    ids = {"integrated"}
    ids.update(re.findall(
        r'id: "([a-z0-9\-]+)", name: "[^"]+", parent: "[^"]+", group: "integrated"',
        src))
    return ids


ALT = 'RI85-PH KV85, the two versions compared: welded, AJD01010029, J1 pads bare, 31.5 mm; and connector, AJD01010032, seven-pin J1 header fitted with a 200 mm harness, 32 mm. The harness pin-out is shown below them, and the three motor phase pads are bare on both.'
CAP = 'The two versions side by side. Open the image to read the pin-out.'


LANDED = 'Our price is delivered duty paid. Import the same part yourself and you clear customs, pay duty and tariffs, and settle a carrier brokerage fee after the goods have shipped. The cheaper listing is only cheaper if it ships.'


def landed_cost_note(p):
    """The same answer app.js gives a reader. It names no rate on purpose -
    see the note on landedCostNote in app.js for why."""
    if p["price"] is None:
        return ""
    return '<p class="notice">' + esc(LANDED) + '</p>'


def variant_figure(p):
    """The picture that settles which version this is.

    Both variants of a model are photographed as the same bare ring, because
    the only thing that differs is a 1.25 mm header on the hall PCB, and no
    catalogue photograph taken from the outside shows it. So the two pages
    carried identical images, and a customer mid-order sent us a photograph of
    a motor and asked which one it was - which is the question the page is
    supposed to answer.

    Named per product rather than derived, because it has to be drawn by hand
    for each model and only the RI85 pair has one so far."""
    f = p.get("variantFigure")
    if not f:
        return ""
    return ('<figure class="variant-figure">'
            '<a href="assets/img/%s" target="_blank" rel="noopener">'
            '<img src="assets/img/%s" alt="%s" loading="lazy" '
            'width="1500" height="1082"></a>'
            '<figcaption>%s</figcaption></figure>'
            % (esc(f), esc(f), esc(ALT), esc(CAP)))


def video_block(p):
    """The manufacturer's product film.

    preload="none" with a poster, so the page costs one still image and the
    video is only fetched when somebody presses play. Without it a product
    page would pull close to a megabyte on load to show a clip most readers
    never start. playsinline keeps it in the page on iOS instead of throwing
    it into the system player, which loses the page behind it."""
    v = p.get("video")
    if not v or not v.get("v"):
        return ""
    poster = (' poster="assets/img/video-poster/%s"' % esc(v["p"])) if v.get("p") else ""
    return ('<div class="pdp-video"><video controls preload="none" playsinline%s>'
            '<source src="assets/video/%s" type="video/mp4">'
            'Your browser cannot play this video.</video>'
            '<p class="note">Manufacturer’s film of the %s.</p></div>'
            % (poster, esc(v["v"]), esc(p["variantGroupName"] or p["name"])))


def download_block(p):
    """The crawler's copy of downloadBlock() in app.js."""
    files = p.get("downloads") or []
    if not files:
        return ""
    items = "".join(
        '<li><a href="assets/downloads/%s" download>%s</a>'
        '<span class="dl-meta">%s \u00b7 %s</span></li>'
        % (esc(f), esc(t), esc(f.rsplit(".", 1)[-1].upper()), esc(size))
        for f, t, size in files)
    return ('<details class="spec-all downloads">'
            '<summary>CAD and documentation</summary>'
            '<ul class="dl-list">%s</ul>'
            '<p class="note">Published by the manufacturer. '
            'No sign-up and no form.</p></details>' % items)


def tech_figures(p):
    """The manufacturer's drawings, which we were sending people elsewhere for.

    A dimensioned drawing is the first thing a mechanical engineer asks for and
    the last thing our pages carried: anyone sizing a bracket had to leave and
    find the manufacturer's own page. The wiring diagram answers the question the
    specification table only hints at, and the cogging-torque plot is the one
    number a direct-drive buyer cannot infer from the others.

    Folded shut, beside the specification table, because the page is already
    long and this is reference material rather than something to scroll past.
    """
    figs = p.get("tech") or []
    if not figs:
        return ""
    items = "".join(
        '<figure><a href="assets/img/tech/%s" target="_blank" rel="noopener">'
        '<img src="assets/img/tech/%s" alt="%s, %s" loading="lazy"></a>'
        '<figcaption>%s</figcaption></figure>'
        % (esc(f), esc(f), esc(p["name"]), esc(t.lower()), esc(t))
        for f, t in figs)
    return ('<details class="spec-all tech-figs"><summary>Drawings and curves</summary>'
            '<div class="tech-grid">%s</div>'
            '<p class="note">Published by the manufacturer. Dimensions are in '
            'millimetres.</p></details>' % items)


def product_page(p, actuators=frozenset(["integrated"]), siblings=(), coll_name=""):
    s = p["specs"]
    torque = lead_num(s.get("Rated Torque (N·m)"))
    peak = lead_num(s.get("Peak Torque (N·m)"))
    od = lead_num(s.get("OD (mm)"))
    weight = lead_num(s.get("Weight (g)"))
    ratio = s.get("Reduction Ratio", "")
    volts = lead_num(s.get("Rated Voltage (V)"))

    bits = []
    if torque:
        bits.append("%s rated" % torque_text(torque))
    if peak:
        bits.append("%s peak" % torque_text(peak))
    if od:
        bits.append("Ф%s mm" % od)
    if weight:
        bits.append("%s g" % weight)
    if ratio:
        bits.append("%s reduction" % ratio)
    if volts:
        bits.append("%s V" % volts)
    summary = ", ".join(bits)

    kind = "actuator" if p["collection"] in actuators else (
        "motor" if p["collection"] in ("frameless", "gimbal", "directdrive")
        else "accessory")

    title = "%s — %s %s | Picasso Intelligence" % (p["name"], torque_text(torque), kind) \
        if torque else "%s — %s | Picasso Intelligence" % (p["name"], p["series"])
    # No brand-authorisation claim anywhere. We import, clear and support;
    # saying so needs no permission, and asserting one only invites the
    # question of who granted it.
    desc = ("%s %s. %s. Full specifications and pricing."
            % (p["name"], kind, summary)) if summary else (
        "%s from the %s. Specifications and pricing."
        % (p["name"], p["series"]))

    # Everything below sits inside [data-pdp], which app.js overwrites with
    # innerHTML - so the rendered page is unchanged and nothing is duplicated,
    # while a crawler that never runs the script still reads the whole product.
    # It used to read three lines: name, one summary sentence, price. Ninety
    # seven characters, which is both too thin to rank and too close to the
    # next variant to tell apart - "SW7 Thruster CW" and "SW7 Thruster CCW"
    # were 98.9% identical, so Google kept one and dropped the other.
    crumbs = ('<nav class="crumbs"><a href="index.html">Store</a> / '
              '<a href="%s.html">%s</a> / <span>%s</span></nav>'
              % (slugify(coll_name), esc(coll_name), esc(p["name"]))) if coll_name else ""

    img = ""
    if p["images"]:
        img = ('<img src="assets/img/products-branded/%s" width="800" height="800" '
               'alt="%s">' % (esc(p["images"][0]), esc(p["name"])))

    rows = "".join("<tr><th>%s</th><td>%s</td></tr>" % (esc(k), esc(v))
                   for k, v in p["specs"].items() if v)
    table = ('<h2>Specifications</h2><table class="spec-table"><tbody>%s</tbody></table>'
             % rows) if rows else ""

    # Say which variant this is, in a sentence rather than only in the name.
    # Without it the CW and CCW thrusters were 99.9% identical once the shared
    # specifications went in - same table, same price, same photographs, three
    # letters apart - and two pages that alike are one page as far as an index
    # is concerned. Everything here follows from the variant label itself,
    # except the pairing note, which is how counter-rotating thrusters are
    # specified on any vehicle and is worth a reader knowing.
    which = ""
    axis, label = p["variantAxis"], p["variantLabel"]
    if axis == "Rotation" and label:
        other = "counter-clockwise" if label.upper() == "CW" else "clockwise"
        which = ("This is the %s unit. Thrusters are specified in counter-rotating "
                 "pairs so the reaction torques cancel, so a vehicle carrying more "
                 "than one needs the %s unit for the opposing position."
                 % ("clockwise" if label.upper() == "CW" else "counter-clockwise",
                    other))
    elif p["specs"].get("Lead Termination"):
        # The same answer app.js renders for a reader, so a crawler and a
        # customer are told the same thing. "This is the welded leads
        # configuration" was true and settled nothing: the two questions people
        # actually ask are whether the connector version can be soldered to
        # instead, and which one is shorter. Both millimetre figures are read
        # off the pair rather than written here - the RI75 versions differ by
        # 2.2 mm where the RI85 versions differ by 0.5 mm.
        mine = p["specs"]["Lead Termination"]
        other = next((q for q in siblings
                      if q["id"] != p["id"]
                      and q["specs"].get("Lead Termination")
                      and q["specs"]["Lead Termination"] != mine), None)
        which = ("The seven sensor nets end in bare pads on the board, so you "
                 "run your own wire in whatever gauge and length the build "
                 "needs." if "weld" in mine.lower() else
                 "The seven sensor nets come out on a fitted header and a "
                 "plug-in harness, so there is nothing to solder on that side. "
                 "If you would rather run your own sensor wire, buy the welded "
                 "version — the header sits on those pads.")
        h, ho = cmp_num(p, "Height (mm)"), cmp_num(other, "Height (mm)") if other else None
        if h is not None and ho is not None and h != ho:
            which += (" It is %s mm %s than the %s version, %s mm against %s mm."
                      % (("%.1f" % abs(ho - h)).rstrip("0").rstrip("."),
                         "shorter" if h < ho else "taller",
                         other["specs"]["Lead Termination"].lower(),
                         p["specs"]["Height (mm)"], other["specs"]["Height (mm)"]))
        which += (" The three motor phase pads are bare on both versions, so "
                  "you solder those yourself either way.")
    elif axis and label:
        which = "This is the %s configuration." % label.lower()

    sibs = [q for q in siblings if q["id"] != p["id"]]
    alt = ""
    if sibs:
        links = "".join('<li><a href="%s.html">%s — US$%.2f</a></li>'
                        % (q["id"], esc(q["name"]), q["price"]) for q in sibs)
        alt = ("<h2>%s</h2><ul>%s</ul>"
               % (esc(p["variantAxis"] or "Other versions"), links))

    fitted = p.get("fittedAlternative")
    if fitted:
        alt += ('<p>Current production version: '
                '<a href="%s.html">%s</a>.</p>' % (esc(fitted), esc(fitted)))

    # No "review" and no "aggregateRating", on purpose. Search Console asks for
    # them (WNC-10030322, 1 November 2026) and will keep asking; the answer does
    # not change until we have real customers willing to be quoted by name.
    # Inventing them would breach the FTC Consumer Reviews and Testimonials Rule,
    # which carries a civil penalty per fake review rather than per site, and
    # Google's own July 2026 review-snippet guideline, whose penalty is a manual
    # action that would take the merchant-listing fields below down with it.
    # Missing them costs us a star rating. It costs us nothing that sells a motor.
    ld = {
        "@context": "https://schema.org",
        "@type": "Product",
        "name": p["name"],
        "sku": p["id"],
        "description": " ".join(x for x in (p["fit"], p["blurb"]) if x) or desc,
        "brand": {"@type": "Brand", "name": p.get("brand") or "CubeMars"},
        "offers": {
            "@type": "Offer",
            "url": "%s/%s.html" % (SITE, p["id"]),
            "priceCurrency": "USD",
            "price": "%.2f" % p["price"],
            "availability": "https://schema.org/InStock",
            "seller": {"@id": ORG_ID},
            "shippingDetails": shipping_ld(p["price"]),
            "hasMerchantReturnPolicy": return_ld(),
        },
    }
    if p["images"]:
        ld["image"] = ["%s/assets/img/products-branded/%s" % (SITE, i) for i in p["images"]]

    body = """<div class="wrap">
  <div class="pdp" data-pdp>
    %s
    <h1>%s</h1>
    %s
    <p>%s%s</p>
    <p><strong>US$%.2f</strong></p>
    %s
    %s
    %s
    %s
  </div>
</div>

<section class="section alt">
  <div class="wrap" data-related></div>
</section>
<script type="application/ld+json">%s</script>""" % (
        crumbs, esc(p["name"]), img + video_block(p),
        esc(p["series"] + ". ") if p["series"] else "",
        esc(summary + "." if summary else ""),
        p["price"],
        ("<p>%s</p>" % esc(p["fit"]) if p["fit"] else "") +
        ("<p>%s</p>" % esc(which) if which else "") +
        landed_cost_note(p) +
        variant_figure(p) +
        ("<p>%s</p>" % esc(p["blurb"]) if p["blurb"] else ""),
        handling_note(p) + freight_note(),
        alt, table + tech_figures(p) + download_block(p),
        json.dumps(ld, ensure_ascii=False))

    trail = [("Store", "index.html")]
    if coll_name:
        trail.append((coll_name, "%s.html" % slugify(coll_name)))
    trail.append((p["name"], None))
    return page(title, desc, "%s/%s.html" % (SITE, p["canonical"]),
                '{ id: "%s" }' % p["id"], body, "product", trail)


def slugify(name):
    s = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    return s


def browse_body(h1, blurb, listing=()):
    """The catalogue browser, used by the joint, collection and application
    pages alike. app.js fills in whichever parts the route calls for.

    `listing` is written into [data-grid], which app.js overwrites, so the
    rendered page is unchanged - but a crawler now reads the models a category
    holds and can follow them. The AKE Series page used to carry no link to a
    single AKE motor.
    """
    def row(q):
        t = lead_num(q["specs"].get("Rated Torque (N·m)"))
        lead = "%s rated, " % torque_text(t) if t else ""
        return ('<li><a href="%s.html">%s</a> &mdash; %sUS$%.2f</li>'
                % (q["id"], esc(q["name"]), esc(lead), q["price"]))

    rows = "".join(row(q) for q in listing)
    grid = ('<ul class="grid" data-grid>%s</ul>' % rows) if rows else \
        '<div class="grid" data-grid></div>'
    return """<section class="page-head compact">
  <div class="wrap">
    <div class="crumbs"><a href="index.html">Store</a><span>/</span><span data-crumb></span></div>
    <h1 data-col-name>%s</h1>
    <p data-col-blurb>%s</p>
    <p class="joint-scale" data-joint-scale hidden></p>
  </div>
</section>

<div class="wrap">
  <div data-joints></div>
  <div class="filters" data-filters></div>
  <div class="collection-bar">
    <span class="count" data-col-count></span>
    <span class="count range" data-col-range></span>
    <label class="sr" for="sort">Sort by</label>
    <select class="field" id="sort" data-sort style="width:auto">
      <option value="od-asc">Outer diameter</option>
      <option value="torque-asc">Rated torque: low to high</option>
      <option value="torque-desc">Rated torque: high to low</option>
      <option value="weight-asc">Weight: light to heavy</option>
      <option value="price-asc">Price: low to high</option>
      <option value="price-desc">Price: high to low</option>
    </select>
  </div>
</div>

<section class="section grid-section">
  <div class="wrap">
    %s
  </div>
</section>

<div class="wrap">
  <div class="compare-bar" data-compare-bar hidden>
    <span class="count"></span>
    <a class="btn btn-accent" href="compare.html" data-compare-go>Compare side by side</a>
  </div>
</div>""" % (esc(h1), esc(blurb), grid)


def joint_page(j, products=None):
    slug = "%s-%s-joint-actuators" % (j["app"], j["id"])
    title = "%s joint actuators for %s | Picasso Intelligence" % (
        j["name"], j["appName"].lower())
    desc = j["note"][:155].rsplit(" ", 1)[0] + "…"
    by_id = {q["id"]: q for q in (products or [])}
    mine = [by_id[i] for i in j.get("products", ()) if i in by_id]
    mine.sort(key=lambda q: q["price"])
    body = browse_body("%s joint actuators" % j["name"], j["note"], mine)
    return slug, page(title, desc, "%s/%s.html" % (SITE, slug),
                      '{ a: "%s", j: "%s" }' % (j["app"], j["id"]),
                      body, "collection",
                      [("Store", "index.html"),
                       ("%s joint actuators" % j["name"], None)])


def parse_taxonomy(src, block_name, tail):
    """id / name / blurb for COLLECTIONS and APPLICATIONS. Without these pages
    a crawler saw eleven sitemap URLs that all served the same generic
    collection.html, title and all."""
    i = src.index("window.%s" % block_name)
    body = src[i:src.index(chr(10) + "];", i)]
    out = []
    hits = list(re.finditer(r'\{\s*id: "([a-z0-9\-]+)", name: "([^"]+)", %s' % tail, body))
    for n, m in enumerate(hits):
        end = hits[n + 1].start() if n + 1 < len(hits) else len(body)
        chunk = body[m.start():end]
        blurb = re.search(r'blurb: "((?:[^"\\]|\\.)*)"', chunk)
        # An application names its own parts. The four-space indent picks the
        # entry's own list rather than a joint's: joints sit deeper and are
        # views over this same set, so matching loosely would pull a subset in
        # and call it the whole.
        own = re.search(r"\n    products: \[(.*?)\]", chunk, re.S)
        ids = re.findall(r'"([^"]+)"', own.group(1)) if own else []
        # A parent collection holds no products of its own - "integrated"
        # gathers AK, AKE, AKA and AKH - so without this its page listed
        # nothing. app.js has always followed `children` (see inCollection);
        # the generator never read it, so "Integrated Actuators" shipped an
        # empty grid and no link to any of the four series under it.
        kids = re.search(r"\n    children: \[(.*?)\]", chunk, re.S)
        out.append({"id": m.group(1), "name": m.group(2),
                    "products": ids,
                    "children": re.findall(r'"([^"]+)"', kids.group(1)) if kids else [],
                    "blurb": (blurb.group(1).replace('\\"', '"') if blurb else "")})
    return out


def collection_page(c, products=None):
    slug = slugify(c["name"])
    held = set([c["id"]]) | set(c.get("children", ()))
    title = "%s | Picasso Intelligence" % c["name"]
    mine = [q for q in (products or [])
            if q["collection"] in held and q["canonical"] == q["id"]]
    mine.sort(key=lambda q: q["price"])
    return slug, page(title, c["blurb"], "%s/%s.html" % (SITE, slug),
                      '{ c: "%s" }' % c["id"],
                      browse_body(c["name"], c["blurb"], mine), "collection",
                      [("Store", "index.html"), (c["name"], None)])


def application_page(a, products=None):
    slug = "actuators-for-%s" % slugify(a["name"])
    title = "Actuators for %s | Picasso Intelligence" % a["name"]
    # The collection pages have carried their models in the source since the
    # crawl found eleven pages of nothing; the application pages never did, so
    # "Actuators for Humanoid Robots" shipped an empty grid and not one link
    # to an actuator. These are the pages the ads point at.
    by_id = {q["id"]: q for q in (products or [])}
    mine = [by_id[i] for i in a.get("products", ()) if i in by_id]
    mine.sort(key=lambda q: q["price"])
    return slug, page(title, a["blurb"], "%s/%s.html" % (SITE, slug),
                      '{ a: "%s" }' % a["id"],
                      browse_body("Actuators for %s" % a["name"], a["blurb"],
                                  mine),
                      "collection",
                      [("Store", "index.html"),
                       ("Actuators for %s" % a["name"], None)])


# ---------------------------------------------------------------- main

def main():
    src = read("assets/js/data.js")
    # `src` is reused for the worker bundle further down; keep a name that
    # still means data.js when the zone table is lifted out.
    data_src = src
    products = parse_products(src)
    joints = parse_joints(src)
    lastmod = last_commit_date()
    urls = []
    # Collected before the nav exists, rewritten once it does.
    static_pending = []

    for f in STATIC_PAGES:
        # The homepage is served at both / and /index.html. The sitemap has to
        # name the same one its canonical does, or the two forms compete and
        # Google picks its own.
        urls.append(SITE + "/" if f == "index.html" else "%s/%s" % (SITE, f))
        static_pending.append(f)

    cols = parse_taxonomy(data_src, "COLLECTIONS", "parent:")
    actuators = integrated_ids(data_src)
    apps = parse_taxonomy(data_src, "APPLICATIONS", "art:")

    # Every page from here on carries the same header and footer in its source.
    global NAV_HTML, FOOT_HTML
    NAV_HTML = nav_markup(cols, apps)
    FOOT_HTML = foot_markup(cols)
    for f in static_pending:
        write(f, inject_shell(read(f)))
    for f in TAGGED_PAGES:
        write(f, inject_gtag(read(f)))
    for c in cols:
        slug, html = collection_page(c, products)
        write("%s.html" % slug, html)
        urls.append("%s/%s.html" % (SITE, slug))
    for a in apps:
        slug, html = application_page(a, products)
        write("%s.html" % slug, html)
        urls.append("%s/%s.html" % (SITE, slug))

    # Every variant now has a page of its own worth indexing, so every variant
    # gets a self-canonical and a sitemap entry. The old rule pointed the other
    # 41 at the cheapest of their group and left them out, which was right when
    # the pages were ninety-seven characters and all but identical: Google
    # would have picked one anyway, and saying which beat letting it guess.
    # With the specifications, the description and the images in the source,
    # they are different documents, and someone searching for the encoder
    # version should land on the encoder version.
    by_coll = {c["id"]: c["name"] for c in cols}
    for p in products:
        sibs = [q for q in products
                if p["group"] and q["group"] == p["group"]] if p["group"] else []
        write("%s.html" % p["id"],
              product_page(p, actuators, sibs, by_coll.get(p["collection"], "")))
        # A page whose canonical names another page does not belong in the
        # sitemap: it would ask Google to index a URL we have just told it to
        # fold away.
        if p["canonical"] == p["id"]:
            urls.append("%s/%s.html" % (SITE, p["id"]))

    for j in joints:
        slug, html = joint_page(j, products)
        write("%s.html" % slug, html)
        urls.append("%s/%s.html" % (SITE, slug))

    pairs = compare_pairs(products)
    for a, b in pairs:
        slug, html = compare_page(a, b)
        write("%s.html" % slug, html)
        urls.append("%s/%s.html" % (SITE, slug))
    write("comparisons.html", comparisons_index(pairs))
    urls.append("%s/comparisons.html" % SITE)
    print("comparisons  %d pairs" % len(pairs))

    write("llms.txt", llms_txt(products, cols, apps, pairs))

    entries = []
    for u in urls:
        loc = esc(u)
        if lastmod:
            entries.append("  <url>\n    <loc>%s</loc>\n    <lastmod>%s</lastmod>\n  </url>"
                           % (loc, lastmod))
        else:
            entries.append("  <url>\n    <loc>%s</loc>\n  </url>" % loc)

    # changefreq and priority are ignored by Google, so they are left out.
    write("sitemap.xml",
          '<?xml version="1.0" encoding="UTF-8"?>\n'
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
          + "\n".join(entries) + "\n</urlset>\n")

    # The worker must not trust the browser about money, so it gets its own copy
    # of the prices, generated here so it can never drift from the catalogue.
    prices = {}
    for pr in products:
        prices[pr["id"]] = {
            "name": pr["name"],
            "series": pr["series"],
            "cents": int(round(pr["price"] * 100)),
        }
    write("worker/prices.json", json_dump(prices))

    # Freight zones live in data.js so the cart and the worker read one table.
    # The array is written with quoted keys precisely so it can be lifted out
    # as JSON here; a stray comment or single quote inside it will fail loudly
    # rather than ship a worker that prices freight differently from the cart.
    i = data_src.index("shippingZones: [") + len("shippingZones: ")
    depth, j = 0, i
    while True:
        if data_src[j] == "[":
            depth += 1
        elif data_src[j] == "]":
            depth -= 1
            if depth == 0:
                break
        j += 1
    zones = json.loads(data_src[i:j + 1])
    for z in zones:
        assert z["rates"][-1]["upTo"] is None, "zone %s has no catch-all band" % z["code"]
    self_serve_max = int(re.search(r"selfServeMax:\s*(\d+)", data_src).group(1))
    shipping = {"selfServeMax": self_serve_max, "zones": zones,
                "specialHandling": SPECIAL_HANDLING}
    write("worker/shipping.json", json_dump(shipping))

    # Cloudflare's dashboard editor has no bundler, so also emit a single file
    # with the prices inlined — paste-and-deploy, no build step, which is how
    # the rest of this site works too.
    src = read("worker/checkout.js").replace(
        'import PRICES from "./prices.json";',
        "const PRICES = " + json_dump(prices).rstrip() + ";").replace(
        'import SHIPPING from "./shipping.json";',
        "const SHIPPING = " + json_dump(shipping).rstrip() + ";")
    banner = [
        "/* GENERATED by tools/build-static.py from worker/checkout.js +",
        "   worker/prices.json + worker/shipping.json. Paste THIS file into Cloudflare.",
        "   Edit worker/checkout.js instead and re-run the generator. */",
        "",
    ]
    write("worker/checkout.bundled.js", chr(10).join(banner) + src)

    write("robots.txt",
          "User-agent: *\n"
          + "".join("Disallow: /%s\n" % f for f in NOINDEX)
          + "\nSitemap: %s/sitemap.xml\n" % SITE)

    print("products      %d" % len(products))
    print("joint pages   %d" % len(joints))
    print("taxonomy      %d collections + %d applications" % (len(cols), len(apps)))
    print("sitemap URLs  %d" % len(urls))
    print("worker prices %d" % len(prices))
    print("ship zones    %s" % ", ".join(z["code"] for z in zones))
    print("self-serve to $%s" % format(self_serve_max, ","))
    print("lastmod       %s" % (lastmod or "(omitted)"))
    build_feed()


def build_feed():
    """Regenerate the Merchant Center feed, in the same breath as the site.

    The feed is built from assets/js/data.js like everything else, but it was
    the one artefact nothing re-ran: it sat ten days behind the catalogue,
    five models short, quoting heights the product pages had already
    corrected. Merchant Center fetches it on a schedule and does not care that
    a human forgot, so a stale file advertises a price the cart will not
    honour - the exact mismatch the generator exists to prevent.

    A subprocess rather than an import: build-feed.py loads this module to
    reuse its parsers, so importing it back would run the pair twice.
    """
    feed = os.path.join(ROOT, "tools", "build-feed.py")
    r = subprocess.run([sys.executable, feed], cwd=ROOT,
                       stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    out = r.stdout.decode("utf-8", "replace").strip()
    if r.returncode:
        # Loud, but not fatal: the pages are already written and correct, and
        # refusing to finish the build over the feed would be the wrong trade.
        print("feed          FAILED (exit %d)" % r.returncode)
        print(out)
    else:
        for line in out.splitlines():
            print("feed          %s" % line.strip())


if __name__ == "__main__":
    main()
