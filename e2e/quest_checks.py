"""
Browser checks for New Year, New Quest. Runs against a built site with the feature on:

    FEATURE_QUEST=on npm run build:pages
    mkdir -p /tmp/aq && cp -r out /tmp/aq/askqueen && (cd /tmp/aq && python3 -m http.server 4180 &)
    python3 e2e/quest_checks.py
"""
import os, re, struct
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright, expect

BASE = os.environ.get("BASE", "http://localhost:4180/askqueen")
OUT = os.environ.get("OUT", "e2e-output"); os.makedirs(OUT, exist_ok=True)
CHROME = os.environ.get("CHROME")
results = []
def ok(n, c, d=""):
    results.append(bool(c)); print(("PASS " if c else "FAIL ") + n + (f" — {d}" if d else ""))

def png_size(path):
    with open(path, "rb") as f:
        head = f.read(24)
    return struct.unpack(">II", head[16:24])

def fill(pg, day, month, nick="", style=None, budget=None):
    pg.goto(f"{BASE}/quest/")
    pg.get_by_label("Day").fill(day)
    if month: pg.get_by_label("Month").select_option(month)
    if nick: pg.get_by_label(re.compile("Nickname")).fill(nick)
    if style: pg.get_by_text(style, exact=True).click()
    if budget: pg.get_by_text(budget, exact=True).click()
    pg.get_by_role("button", name=re.compile("Reveal my 2027 quest")).click()

def result_title(pg):
    h = pg.locator("#quest-result-heading")
    h.wait_for(timeout=10000)
    return h.inner_text()

with sync_playwright() as p:
    b = p.chromium.launch(**({"executable_path": CHROME} if CHROME else {}))

    # ---------- Homepage and navigation ----------
    ctx = b.new_context(viewport={"width": 1440, "height": 900}, permissions=["clipboard-read", "clipboard-write"], accept_downloads=True)
    pg = ctx.new_page()
    errors, urls = [], []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.on("request", lambda r: urls.append(r.url))
    pg.goto(f"{BASE}/")
    promo = pg.get_by_role("heading", name=re.compile("New Year, New Quest"))
    ok("Homepage shows the New Year, New Quest card", promo.count() == 1)
    ok("Promo has the brief's copy", "Sabrina has assigned you a side quest. It probably won’t be what you expected." in pg.locator("main").inner_text())
    ok("Nav has the quest entry", pg.get_by_role("navigation").first.get_by_role("link", name="2027 Quest").count() == 1)
    pg.get_by_role("link", name="Reveal my 2027 quest").click()
    pg.wait_for_url(re.compile(r"/quest/$"))
    ok("Promo button opens /quest/", True)
    pg.screenshot(path=f"{OUT}/quest-form-1440.png", full_page=True)

    # ---------- Form errors ----------
    pg.get_by_role("button", name=re.compile("Reveal my 2027 quest")).click()
    alert = pg.get_by_role("alert").first
    ok("Empty birthday is rejected", "Enter your birthday" in alert.inner_text())
    ok("Focus moves to the day field", pg.evaluate("document.activeElement.id") == pg.get_by_label("Day").get_attribute("id"))
    pg.get_by_label("Day").fill("31"); pg.get_by_label("Month").select_option("4")
    pg.get_by_role("button", name=re.compile("Reveal my 2027 quest")).click()
    ok("31 April is rejected", "April only has 30 days" in alert.inner_text())
    ok("Bad field is marked invalid", pg.get_by_label("Day").get_attribute("aria-invalid") == "true")
    pg.get_by_label("Day").fill("12"); pg.get_by_label("Month").select_option("")
    pg.get_by_role("button", name=re.compile("Reveal my 2027 quest")).click()
    ok("Missing month is rejected", "Choose the month" in alert.inner_text())
    ok("Budget defaults to Cheap", pg.get_by_role("radio", name=re.compile("^Cheap")).is_checked())

    # ---------- Reveal and result ----------
    fill(pg, "3", "3", nick="Sam", style="Social butterfly")
    status = pg.get_by_role("status").first
    ok("Reveal shows a loading line", re.search(r"destiny|skill tree|character development", status.inner_text()) is not None, status.inner_text())
    t1 = result_title(pg)
    pg.wait_for_timeout(800)
    page_text = pg.locator("main").inner_text()
    ok("Result greets by nickname", "Sam, for 2027, your side quest will be…" in page_text)
    ok("Result has Sabrina's reasoning, which names the sign", "Sabrina’s reasoning" in page_text and "Pisces" in page_text)
    ok("Result lists sign, category, difficulty and year", all(k in page_text for k in ["Sign", "Category", "Difficulty", "Year"]))
    ok("Heading gets focus after reveal", pg.evaluate("document.activeElement.id") == "quest-result-heading")
    ok("This is labelled as the annual quest", "This is your annual quest" in page_text)
    pg.screenshot(path=f"{OUT}/quest-result-1440.png", full_page=True)

    # Same inputs give the same annual quest
    fill(pg, "3", "3", nick="  sam ", style="Social butterfly")
    ok("Same details give the same annual quest", result_title(pg) == t1)
    fill(pg, "4", "3", nick="Sam", style="Social butterfly")
    ok("A different birthday gives a different quest", result_title(pg) != t1)

    # Rerolls
    fill(pg, "3", "3", nick="Sam", style="Social butterfly")
    result_title(pg)
    seen = [t1]
    for _ in range(8):
        pg.get_by_role("button", name="Get another quest").click()
        pg.wait_for_timeout(150)
        seen.append(result_title(pg))
    ok("Nine quests in a row are all different", len(set(seen)) == 9)
    ok("Reroll shows the quest count", re.search(r"Quest 9 of \d+ for you", pg.locator("main").inner_text()) is not None)
    pg.get_by_role("button", name="Back to my annual quest").click()
    pg.wait_for_timeout(150)
    ok("Back to my annual quest returns the first one", result_title(pg) == t1)

    # Download quest card
    with pg.expect_download() as dl:
        pg.get_by_role("button", name="Download quest card").click()
    path = f"{OUT}/quest-card-story.png"
    dl.value.save_as(path)
    ok("Download quest card gives a 1080×1920 PNG", png_size(path) == (1080, 1920), str(png_size(path)))

    # Share sheet and link
    pg.get_by_role("button", name="Share my quest").click()
    sheet = pg.locator("dialog[open]")
    sheet.wait_for()
    pg.get_by_role("radio", name=re.compile("Square")).click() if pg.get_by_role("radio", name=re.compile("Square")).count() else None
    with pg.expect_download() as dl2:
        sheet.get_by_role("button", name=re.compile("Download")).first.click()
    path2 = f"{OUT}/quest-card-share.png"
    dl2.value.save_as(path2)
    ok("Share sheet downloads a card (story or square)", png_size(path2) in [(1080, 1920), (1080, 1080)], str(png_size(path2)))
    sheet.get_by_role("button", name=re.compile("Copy link")).first.click()
    pg.wait_for_timeout(200)
    link = pg.evaluate("navigator.clipboard.readText()")
    q = parse_qs(urlparse(link).query)
    ok("Share link is a quest link", q.get("t") == ["quest"] and "q" in q and q.get("s") == ["pisces"] and q.get("y") == ["2027"], link)
    ok("Share link has no birthday, nickname or budget", not re.search(r"sam|budget|=3\b|03-03|3-3", link, re.I) and set(q) <= {"t", "q", "s", "y", "p"}, link)
    pg.keyboard.press("Escape")

    # Shared page reopens the exact quest
    pg2 = ctx.new_page()
    pg2.on("pageerror", lambda e: errors.append(str(e)))
    pg2.goto(link)
    h1 = pg2.get_by_role("heading", level=1)
    h1.wait_for()
    shared_text = pg2.locator("main").inner_text()
    ok("Shared link opens the same quest", h1.inner_text() == t1, h1.inner_text())
    ok("Shared page shows Sabrina's reasoning and sign", "Sabrina’s reasoning" in shared_text and "Pisces" in shared_text)
    ok("Shared page never shows the nickname", "Sam" not in shared_text)
    pg2.goto(f"{BASE}/share/?t=quest&q=nope&s=leo&y=2027")
    ok("Tampered quest link shows the vanished page", pg2.get_by_role("heading", name="This reading has vanished").count() == 1)
    pg2.close()

    ok("Nothing was stored in the browser", pg.evaluate("localStorage.length + sessionStorage.length") == 0 and pg.evaluate("document.cookie") == "")
    off_site = [u for u in urls if not u.startswith("http://localhost:4180") and not u.startswith("data:") and not u.startswith("blob:")]
    ok("No requests left the site", not off_site, ", ".join(off_site[:3]))
    ok("No request carried the birthday or nickname", not any(re.search(r"sam|nickname|birthday", u, re.I) for u in urls))
    ok("No page errors", not errors, "; ".join(errors[:2]))
    ctx.close()

    # ---------- Phone widths ----------
    for w in (320, 375, 430):
        c = b.new_context(viewport={"width": w, "height": 800})
        m = c.new_page()
        merr = []
        m.on("pageerror", lambda e: merr.append(str(e)))
        fill(m, "29", "2", budget="Free")
        title = result_title(m)
        m.wait_for_timeout(800)
        overflow = m.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        ok(f"{w}px: no sideways scrolling on the result", overflow <= 0, f"{overflow}px")
        box = m.locator("#quest-result-heading").bounding_box()
        ok(f"{w}px: quest text sits inside the screen", box and box["x"] >= 0 and box["x"] + box["width"] <= w, str(box))
        ok(f"{w}px: 29 February works (Pisces)", "Pisces" in m.locator("main").inner_text())
        m.screenshot(path=f"{OUT}/quest-result-{w}.png", full_page=True)
        m.goto(f"{BASE}/quest/")
        ok(f"{w}px: no sideways scrolling on the form", m.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0)
        if w == 375: m.screenshot(path=f"{OUT}/quest-form-375.png", full_page=True)
        ok(f"{w}px: no page errors", not merr)
        c.close()

    # ---------- Reduced motion ----------
    c = b.new_context(viewport={"width": 375, "height": 800}, reduced_motion="reduce")
    m = c.new_page()
    fill(m, "10", "10")
    m.locator("#quest-result-heading").wait_for(timeout=3000)
    anim = m.evaluate("getComputedStyle(document.querySelector('.quest-reveal')).animationName")
    ok("Reduced motion: result appears quickly with no reveal animation", anim == "none", anim)
    c.close()
    b.close()

print(f"\n{sum(results)}/{len(results)} passed")
raise SystemExit(0 if all(results) else 1)
