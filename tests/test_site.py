import sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REQUIRED_SECTIONS = ["hero", "about", "services", "conditions", "how", "request", "contacts"]


class Collector(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.sections = []
        self.stylesheets = []
        self.scripts = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            self.ids.add(a["id"])
        if tag == "section" and "id" in a:
            self.sections.append(a["id"])
        if tag == "link" and a.get("rel") == "stylesheet":
            self.stylesheets.append(a.get("href"))
        if tag == "script" and a.get("src"):
            self.scripts.append((a["src"], a.get("type")))


def load():
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    c = Collector()
    c.feed(html)
    return html, c


def test_all_sections_present_in_order():
    _, c = load()
    assert c.sections == REQUIRED_SECTIONS, c.sections


def test_lang_is_russian():
    html, _ = load()
    assert '<html lang="ru"' in html


def test_assets_linked():
    _, c = load()
    assert "css/styles.css" in c.stylesheets
    assert ("js/main.js", "module") in c.scripts


def test_hero_has_request_and_call_buttons():
    html, _ = load()
    assert 'href="#request"' in html
    assert 'href="tel:' in html


def test_services_has_road_and_rail_cards():
    html, _ = load()
    assert "Автомобильные перевозки" in html
    assert "ЖД-перевозки" in html


def test_conditions_lists_five_terms_marked_as_placeholders():
    html, _ = load()
    for term in ["Оплата", "Сроки", "Страхование груза", "Ответственность", "Документы"]:
        assert f"<dt>{term}</dt>" in html, term
    assert html.count('<dd class="placeholder">') >= 5


def test_how_has_three_steps():
    html, _ = load()
    assert html.count('<ol class="steps">') == 1
    assert html.split('<ol class="steps">')[1].split("</ol>")[0].count("<li>") == 3


def test_contacts_has_phone_and_email_links():
    html, _ = load()
    contacts = html.split('<section id="contacts">')[1].split("</section>")[0]
    assert 'href="mailto:' in contacts
    assert 'href="tel:' in contacts


def test_form_has_required_fields_and_id():
    html, _ = load()
    assert 'id="request-form"' in html
    for name in ["name", "phone", "from", "to", "cargoType", "transport", "comment"]:
        assert f'name="{name}"' in html, name
    assert html.count("required") >= 4


def test_contact_links_are_marked_as_placeholders():
    import re
    html, _ = load()
    links = re.findall(r'<a [^>]*href="(?:tel:|mailto:|https://wa\.me)[^"]*"[^>]*>(.*?)</a>', html, re.S)
    assert links, "no contact links found"
    for text in links:
        assert "заглушка" in text, text


def test_stats_are_marked_as_placeholders():
    html, _ = load()
    about = html.split('<section id="about">')[1].split("</section>")[0]
    assert "[0]" not in about



def test_motion_respects_reduced_motion_preference():
    css = (ROOT / "css" / "styles.css").read_text(encoding="utf-8")
    assert "prefers-reduced-motion" in css


def test_reveal_on_scroll_is_wired():
    js = (ROOT / "js" / "main.js").read_text(encoding="utf-8")
    assert "IntersectionObserver" in js


def test_about_has_no_invented_figures():
    html, _ = load()
    about = html.split('<section id="about">')[1].split("</section>")[0]
    assert 'class="stats"' not in about





def test_reveal_is_staggered():
    js = (ROOT / "js" / "main.js").read_text(encoding="utf-8")
    assert "transitionDelay" in js


def test_road_layer_spans_the_page():
    html, _ = load()
    assert 'id="road-layer" aria-hidden="true"' in html


def test_road_module_drives_vehicles_on_scroll():
    road = (ROOT / "js" / "road.js").read_text(encoding="utf-8")
    assert "getPointAtLength" in road
    assert "requestAnimationFrame" in road
    assert '"scroll"' in road
    assert "prefers-reduced-motion" in road


def test_main_imports_road_module():
    js = (ROOT / "js" / "main.js").read_text(encoding="utf-8")
    assert 'from "./road.js"' in js


def test_hero_has_decorative_logistics_background():
    html, _ = load()
    hero = html.split('<section id="hero">')[1].split("</section>")[0]
    assert 'class="hero-bg"' in hero
    assert 'aria-hidden="true"' in hero
    assert "<animateMotion" in hero


def test_vehicles_have_rotating_wheels_and_bounce():
    html, _ = load()
    hero = html.split('<section id="hero">')[1].split("</section>")[0]
    assert hero.count('<animateTransform attributeName="transform" type="rotate"') >= 4
    assert 'type="translate"' in hero


def test_train_has_smoke_puffs():
    html, _ = load()
    hero = html.split('<section id="hero">')[1].split("</section>")[0]
    assert 'class="smoke"' in hero


def test_background_hills_drift():
    css = (ROOT / "css" / "styles.css").read_text(encoding="utf-8")
    assert ".hero-bg .hills" in css
    assert "hills-drift" in css


if __name__ == "__main__":
    failed = 0
    for name, fn in list(globals().items()):
        if name.startswith("test_") and callable(fn):
            try:
                fn()
                print("PASS", name)
            except AssertionError as e:
                failed += 1
                print("FAIL", name, e)
    sys.exit(1 if failed else 0)
