"""Exercise Home's first frame after a large scroll on a touch screen.

Run against a production preview (npm run build && npm run preview).
    uv run --with playwright python scripts/check_home_scroll.py http://localhost:4173

Like docs_screenshots.py, uses installed Chrome with isolated storage.
"""

import sys

from playwright.sync_api import sync_playwright


def check_home(browser, base, layout):
    page = browser.new_page(
        viewport={"width": 360, "height": 800},
        is_mobile=True,
        has_touch=True,
        device_scale_factor=3,
    )
    page.add_init_script(f"""
        localStorage.setItem("qv.welcome", "true");
        localStorage.setItem("qv.browse.layout", JSON.stringify("{layout}"));
    """)
    page.goto(base)
    page.wait_for_function("document.querySelectorAll('main .grid > button').length === 114")
    page.evaluate("document.fonts.ready")

    # Sample before Chrome can lay out newly exposed content on a later frame.
    # Check a child because the skipped row's empty box itself is still visible.
    for fraction in (1, 0.5, 0):
        result = page.evaluate("""async fraction => {
            await new Promise(requestAnimationFrame);
            const root = document.documentElement;
            const height = root.scrollHeight;
            scrollTo(0, fraction * (height - root.clientHeight));
            await new Promise(requestAnimationFrame);
            const rows = [...document.querySelectorAll("main .grid > button")].filter(el => {
                const r = el.getBoundingClientRect();
                return r.top < innerHeight - 60 && r.bottom > 60;
            });
            return {
                count: rows.length,
                skipped: rows.filter(el => !el.firstElementChild.checkVisibility({
                    contentVisibilityAuto: true
                })).length,
            };
        }""", fraction)
        assert result["count"] and not result["skipped"], (layout, fraction, result)

    page.get_by_role("searchbox").fill("x" * 120)
    page.wait_for_function("!document.querySelector('main .grid > button')")
    assert page.evaluate(
        "document.documentElement.scrollWidth <= document.documentElement.clientWidth"
    ), layout
    page.close()
    print(f"Home {layout} passed")


if __name__ == "__main__":
    url = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4173"
    with sync_playwright() as pw:
        chrome = pw.chromium.launch(channel="chrome")
        for mode in ("list", "cards"):
            check_home(chrome, url, mode)
        chrome.close()
