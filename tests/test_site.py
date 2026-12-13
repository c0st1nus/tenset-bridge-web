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
