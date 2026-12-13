# Tenset Bridge: сайт-витрина с заявкой — план реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Одностраничный статический сайт Tenset Bridge с секциями о компании, услугами, условиями, инструкцией и формой заявки.

**Architecture:** Статические `index.html`, `css/styles.css` и JS-модули без сборки. Валидация формы — чистая функция в `js/validate.mjs` (тестируется Node). Отправка — `fetch` на `FORM_ENDPOINT` из `js/form.js`. Публикация на GitHub Pages.

**Tech Stack:** HTML5, CSS3, vanilla JS (ES modules), Node.js built-in test runner (`node --test`), Python 3 стандартная библиотека для проверки структуры страницы.

**Spec:** `docs/superpowers/specs/2026-12-13-tenset-bridge-site-design.md`

## Global Constraints

- Язык страницы: `lang="ru"`, весь видимый текст на русском.
- Никаких внешних зависимостей, кроме шрифта и карты, если они будут добавлены позже.
- Все тексты, которых нет у заказчика, помечаются классом `placeholder` и видимым текстом `[заглушка: ...]`.
- Адрес `FORM_ENDPOINT` пустой по умолчанию; без него форма не отправляет данные.
- Коммиты и push — только по явной просьбе; до этого все изменения остаются локально.

## Review Focus

- Пустые или пробельные поля формы (имя, телефон, откуда, куда) — должны давать ошибку, а не отправляться.
- Телефон в неверном формате (буквы, слишком короткий номер) — ошибка, а не отправка.
- Нет `FORM_ENDPOINT` — пользователь видит понятное сообщение, введённые данные не теряются.
- Ошибка сети при отправке — сообщение пользователю, кнопка снова активна.
- Узкий экран (телефон) — меню, кнопки и форма не выходят за экран.

## Task 1: Каркас страницы и проверка структуры

**Files:**
- Create: `index.html`
- Create: `css/styles.css`
- Create: `js/main.js`
- Create: `tests/test_site.py`

**Interfaces:**
- Consumes: ничего.
- Produces: `index.html` с секциями `#hero`, `#about`, `#services`, `#conditions`, `#how`, `#request`, `#contacts`, каждая с `<h2>` (кроме `#hero`, там `<h1>`). Подключены `css/styles.css` и `js/main.js` (`type="module"`).

- [ ] **Step 1: Write the failing test**

`tests/test_site.py`:

```python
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `python3 tests/test_site.py`
Expected: FAIL (файла `index.html` ещё нет, `FileNotFoundError`).

- [ ] **Step 3: Create the skeleton**

`index.html`: `<!DOCTYPE html>`, `<html lang="ru">`, `<meta charset="utf-8">`, `<meta name="viewport" content="width=device-width, initial-scale=1">`, `<title>Tenset Bridge — автоперевозки и ЖД по Казахстану</title>`, `<link rel="stylesheet" href="css/styles.css">`. В `<body>` — семь `<section id="...">` в порядке из теста, каждая с заголовком (`#hero` — `<h1>`), внутри только заголовок и `<p class="placeholder">[заглушка: текст]</p>`. В конце `<script type="module" src="js/main.js"></script>`.

`css/styles.css` и `js/main.js` — пустые файлы с комментарием.

- [ ] **Step 4: Run test to verify it passes**

Run: `python3 tests/test_site.py`
Expected: три строки `PASS`, код выхода 0.

- [ ] **Step 5: Commit**

```bash
git add index.html css/styles.css js/main.js tests/test_site.py docs/superpowers/specs docs/superpowers/plans
git commit -m "Scaffold one-page site with section structure"
```

## Task 2: Первый экран, о компании, услуги

**Files:**
- Modify: `index.html` (секции `#hero`, `#about`, `#services`)
- Modify: `css/styles.css`
- Test: `tests/test_site.py`

**Interfaces:**
- Consumes: структура секций из Task 1.
- Produces: в `#hero` — ссылки `<a href="#request" class="btn btn-primary">Оставить заявку</a>` и `<a href="tel:+70000000000" class="btn">Позвонить</a>` (номер заглушки). В `#services` — два `<article class="card">` с заголовками «Автомобильные перевозки» и «ЖД-перевозки».

- [ ] **Step 1: Write the failing test**

Добавить в `tests/test_site.py`:

```python
def test_hero_has_request_and_call_buttons():
    html, _ = load()
    assert 'href="#request"' in html
    assert 'href="tel:' in html


def test_services_has_road_and_rail_cards():
    html, _ = load()
    assert "Автомобильные перевозки" in html
    assert "ЖД-перевозки" in html
```

И добавить эти функции в конец перед `if __name__`. (Тесты уже видят общий парсер через `load()`.)

- [ ] **Step 2: Run test to verify it fails**

Run: `python3 tests/test_site.py`
Expected: FAIL для `test_hero_has_request_and_call_buttons` и `test_services_has_road_and_rail_cards`.

- [ ] **Step 3: Implement the sections**

Заполнить `#hero`, `#about` (текст-заглушка + блок из трёх цифр-заглушек), `#services` (две карточки с описанием-заглушкой). В `css/styles.css` — базовые стили: шрифт системный, контейнер `max-width: 1100px`, `.btn`, `.btn-primary`, `.card`, `.placeholder` (курсив, жёлтый фон). Сетка карточек: `display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr))`.

- [ ] **Step 4: Run test to verify it passes**

Run: `python3 tests/test_site.py`
Expected: все тесты PASS.

- [ ] **Step 5: Commit**

```bash
git add index.html css/styles.css tests/test_site.py
git commit -m "Add hero, about and services sections"
```

## Task 3: Условия перевозки

**Files:**
- Modify: `index.html` (секция `#conditions`)
- Test: `tests/test_site.py`

**Interfaces:**
- Consumes: секция `#conditions` из Task 1.
- Produces: `<dl class="conditions">` с пятью парами `<dt>`/`<dd>`: «Оплата», «Сроки», «Страхование груза», «Ответственность», «Документы». Каждый `<dd>` содержит `class="placeholder"` и текст `[заглушка: ...]`.

- [ ] **Step 1: Write the failing test**

Добавить в `tests/test_site.py`:

```python
def test_conditions_lists_five_terms_marked_as_placeholders():
    html, _ = load()
    for term in ["Оплата", "Сроки", "Страхование груза", "Ответственность", "Документы"]:
        assert f"<dt>{term}</dt>" in html, term
    assert html.count('<dd class="placeholder">') >= 5
```

- [ ] **Step 2: Run test to verify it fails**

Run: `python3 tests/test_site.py`
Expected: FAIL (`<dt>Оплата</dt>` не найден).

- [ ] **Step 3: Implement the section**

Вставить `<dl class="conditions">` с пятью парами, заглушки в `<dd>`. Не придумывать цифры и правила. В CSS: `.conditions` — грид из двух колонок на широком экране, одной на узком.

- [ ] **Step 4: Run test to verify it passes**

Run: `python3 tests/test_site.py`
Expected: все тесты PASS.

- [ ] **Step 5: Commit**

```bash
git add index.html css/styles.css tests/test_site.py
git commit -m "Add conditions section with placeholder terms"
```

## Task 4: Как оставить заявку и контакты

**Files:**
- Modify: `index.html` (секции `#how`, `#contacts`)
- Modify: `css/styles.css`
- Test: `tests/test_site.py`

**Interfaces:**
- Consumes: секции из Task 1.
- Produces: `#how` — `<ol class="steps">` из трёх `<li>`: «Оставьте заявку», «Мы считаем и согласовываем», «Доставляем и сообщаем». `#contacts` — `<address>` с телефоном (заглушка), email (заглушка), WhatsApp, адресом и часами работы.

- [ ] **Step 1: Write the failing test**

Добавить в `tests/test_site.py`:

```python
def test_how_has_three_steps():
    html, _ = load()
    assert html.count('<ol class="steps">') == 1
    assert html.split('<ol class="steps">')[1].split("</ol>")[0].count("<li>") == 3


def test_contacts_has_phone_and_email_links():
    html, _ = load()
    assert 'href="mailto:' in html
    assert 'href="tel:' in html
```

- [ ] **Step 2: Run test to verify it fails**

Run: `python3 tests/test_site.py`
Expected: FAIL для обоих новых тестов.

- [ ] **Step 3: Implement the sections**

Заполнить `#how` и `#contacts` по описанию. Email и телефон — заглушки (`mailto:info@example.com`, `tel:+70000000000`), текст рядом помечен `placeholder`. В CSS: `.steps` — нумерованный список с крупными цифрами, `address` сбрасывает курсив.

- [ ] **Step 4: Run test to verify it passes**

Run: `python3 tests/test_site.py`
Expected: все тесты PASS.

- [ ] **Step 5: Commit**

```bash
git add index.html css/styles.css tests/test_site.py
git commit -m "Add how-to-apply steps and contacts"
```

## Task 5: Валидация формы заявки (чистая логика)

**Files:**
- Create: `js/validate.mjs`
- Create: `tests/validate.test.mjs`

**Interfaces:**
- Consumes: ничего.
- Produces: `export function validateRequest(data) -> { ok: boolean, errors: Record<string, string> }`, где `data` — `{ name, phone, from, to, cargoType, transport, comment }` (все строки). Обязательные: `name`, `phone`, `from`, `to`. `phone` после удаления пробелов, скобок, дефисов и ведущего `+` должен состоять из 10–15 цифр; иначе ошибка `phone`. Пустые или пробельные обязательные поля дают ошибку для соответствующего ключа. `transport` допускает только `"road"` или `"rail"` (пустая строка допустима как «не выбрано»; неверное значение — ошибка `transport`). `cargoType` и `comment` не валидируются.

- [ ] **Step 1: Write the failing test**

`tests/validate.test.mjs`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { validateRequest } from "../js/validate.mjs";

const good = {
  name: "Анна", phone: "+7 (701) 123-45-67",
  from: "Алматы", to: "Астана",
  cargoType: "", transport: "road", comment: "",
};

test("valid request passes", () => {
  assert.deepEqual(validateRequest(good), { ok: true, errors: {} });
});

test("required fields must not be blank", () => {
  const r = validateRequest({ ...good, name: "   ", from: "" });
  assert.equal(r.ok, false);
  assert.ok(r.errors.name);
  assert.ok(r.errors.from);
});

test("phone with letters or too few digits is rejected", () => {
  assert.ok(validateRequest({ ...good, phone: "abc" }).errors.phone);
  assert.ok(validateRequest({ ...good, phone: "123" }).errors.phone);
});

test("transport must be road, rail or empty", () => {
  assert.ok(validateRequest({ ...good, transport: "sea" }).errors.transport);
  assert.equal(validateRequest({ ...good, transport: "" }).ok, true);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/validate.test.mjs`
Expected: FAIL (`Cannot find module '../js/validate.mjs'`).

- [ ] **Step 3: Implement `validateRequest`**

В `js/validate.mjs`: `export function validateRequest(data)`. Обрезать строки через `trim()`, для телефона удалить `[\s()\-]`, затем убрать ведущий `+`, проверить `/^\d{10,15}$/`. Собрать `errors` и вернуть `{ ok: Object.keys(errors).length === 0, errors }`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/validate.test.mjs`
Expected: 4 теста PASS.

- [ ] **Step 5: Commit**

```bash
git add js/validate.mjs tests/validate.test.mjs
git commit -m "Add request form validation with tests"
```

## Task 6: Форма заявки в разметке и отправка

**Files:**
- Modify: `index.html` (секция `#request`)
- Create: `js/form.js`
- Modify: `js/main.js`
- Modify: `css/styles.css`
- Test: `tests/test_site.py`

**Interfaces:**
- Consumes: `validateRequest` из Task 5 (`js/validate.mjs`).
- Produces: `<form id="request-form">` с полями `name`, `phone`, `from`, `to` (required), `cargoType` (select), `transport` (select: `""`, `"road"`, `"rail"`), `comment` (textarea). Для каждого поля — `<span class="error" data-error="<name>">`. В `js/form.js`: `export const FORM_ENDPOINT = "";` и `export async function submitRequest(data)` — если `FORM_ENDPOINT` пуст, вернуть `{ ok: false, reason: "no-endpoint" }` без сетевых запросов; иначе `fetch(FORM_ENDPOINT, { method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(data) })` и вернуть `{ ok: res.ok }`; сетевую ошибку ловить и возвращать `{ ok: false, reason: "network" }`.

- [ ] **Step 1: Write the failing test**

Добавить в `tests/test_site.py`:

```python
def test_form_has_required_fields_and_id():
    html, _ = load()
    assert 'id="request-form"' in html
    for name in ["name", "phone", "from", "to", "cargoType", "transport", "comment"]:
        assert f'name="{name}"' in html, name
    assert html.count("required") >= 4
```

- [ ] **Step 2: Run test to verify it fails**

Run: `python3 tests/test_site.py`
Expected: FAIL (`id="request-form"` не найден).

- [ ] **Step 3: Implement markup, submit logic, and wiring**

Разметка формы по контракту из Interfaces. В `js/main.js`: `import "./form.js";` и инициализация обработчика `submit`: собрать данные из `FormData`, вызвать `validateRequest`, показать ошибки в `data-error`, при успехе вызвать `submitRequest`. Сообщения: при `no-endpoint` — «Заявка временно не принимается, позвоните нам»; при `network` — «Не удалось отправить, попробуйте ещё раз»; при успехе — «Спасибо, мы свяжемся с вами». Данные формы при ошибке не очищаются. Кнопка `disabled` на время отправки.

- [ ] **Step 4: Run test to verify it passes**

Run: `python3 tests/test_site.py && node --test tests/validate.test.mjs`
Expected: все тесты PASS.

- [ ] **Step 5: Commit**

```bash
git add index.html js/form.js js/main.js css/styles.css tests/test_site.py
git commit -m "Add request form with validation and submit handling"
```

## Task 7: Адаптивность и ручная проверка

**Files:**
- Modify: `css/styles.css`

**Interfaces:**
- Consumes: все секции из Task 2–6.
- Produces: `@media (max-width: 640px)` — одна колонка во всех гридах, кнопки на всю ширину, форма в одну колонку.

- [ ] **Step 1: Write the failing test**

Автоматического теста не будет: это визуальная проверка. Перед правками открыть `index.html` в браузере и отметить, что на ширине 375px что-то выходит за экран.

- [ ] **Step 2: Run check to verify the problem**

Run: открыть `index.html` в Chromium (Playwright, `chromium.launch()`), ширина вьюпорта 375px, скриншот с `deviceScaleFactor: 2`, проверить `document.documentElement.scrollWidth > 375`.
Expected: если scrollWidth больше 375 — есть проблема, которую нужно исправить.

- [ ] **Step 3: Implement the media query**

Добавить `@media (max-width: 640px)` с правилами из Produces.

- [ ] **Step 4: Run check to verify it passes**

Run: тот же скрипт Playwright.
Expected: `scrollWidth <= 375`, скриншоты без обрезанного текста.

- [ ] **Step 5: Commit**

```bash
git add css/styles.css
git commit -m "Make layout responsive for narrow screens"
```

## Task 8: Публикация на GitHub Pages (по команде)

**Files:**
- Create: `README.md` (как заменить заглушки и подключить `FORM_ENDPOINT`)

**Interfaces:**
- Consumes: все предыдущие задачи.
- Produces: опубликованный сайт на GitHub Pages из ветки, которую укажет владелец репозитория.

- [ ] **Step 1: Write the failing test**

Проверка: в `index.html` и `js/` не осталось `[заглушка` только после того, как компания предоставит данные. Пока эта проверка должна выдавать список заглушек:

Run: `grep -rn "заглушка" index.html`
Expected: список найденных заглушек (это нормально до получения данных).

- [ ] **Step 2: Run check**

Run: `python3 tests/test_site.py && node --test tests/validate.test.mjs`
Expected: все тесты PASS.

- [ ] **Step 3: Write README**

`README.md`: как открыть локально, где лежат тексты-заглушки, как задать `FORM_ENDPOINT`, как включить GitHub Pages.

- [ ] **Step 4: Verify**

Run: `python3 tests/test_site.py && node --test tests/validate.test.mjs`
Expected: все тесты PASS.

- [ ] **Step 5: Commit and push (только по просьбе владельца)**

```bash
git add README.md
git commit -m "Add README with setup and publishing notes"
git push -u origin claude/optimistic-galileo-px4x0a
```

Публикацию на GitHub Pages не включать, пока заказчик не подтвердил, что все заглушки заменены.
