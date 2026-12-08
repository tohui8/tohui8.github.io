"""
TOHUI STUDIO — 렌더링 검증 스크립트 (선택 사항)

    pip install playwright && python3 -m playwright install chromium
    python3 tools/verify.py

정적 서버를 잠시 띄워 실제 Chromium으로 데스크톱(1440x900)·모바일(390x844)을 열고
콘솔 에러, WebGL 렌더 상태, 가로 스크롤 넘침, 틸트 인터랙션을 확인한 뒤
downloads/ai_studio_preview_desktop.png / _mobile.png 로 저장합니다.
"""

import functools
import http.server
import json
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
WORKSPACE = os.path.dirname(os.path.dirname(SITE))
PORT = 8124
import time
URL = f"http://127.0.0.1:{PORT}/projects/ai-studio/index.html?t={int(time.time())}"
SHOTS = os.path.join(WORKSPACE, "downloads")


def serve():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=WORKSPACE)
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(("127.0.0.1", PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def collect(page, bag):
    page.on("console", lambda m: bag.append((m.type, m.text)) if m.type in ("error", "warning") else None)
    page.on("pageerror", lambda e: bag.append(("pageerror", str(e))))


def run():
    httpd = serve()
    results = {}
    with sync_playwright() as p:
        browser = p.chromium.launch(
            args=["--no-sandbox", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader"]
        )

        # ---------- 데스크톱 ----------
        ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
        page = ctx.new_page()
        msgs = []
        collect(page, msgs)
        page.goto(URL, wait_until="networkidle")
        page.wait_for_function("() => typeof window.__studioStats === 'function'", timeout=20000)
        page.wait_for_timeout(2500)

        stats = page.evaluate("() => window.__studioStats()")
        errors = page.evaluate("() => window.__studioErrors")
        results["desktop_stats"] = stats
        results["desktop_page_errors"] = errors
        results["desktop_console"] = msgs

        overflow = page.evaluate(
            "() => ({ scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth,"
            " docH: document.documentElement.scrollHeight })"
        )
        results["desktop_overflow"] = overflow
        results["title"] = page.title()
        page.screenshot(path=os.path.join(SHOTS, "ai_studio_preview_desktop.png"))
        page.screenshot(path=os.path.join(SHOTS, "ai_studio_full_desktop.png"), full_page=True)

        # 틸트 인터랙션 (카드 모서리 쪽으로 포인터를 옮겨야 기울기가 잡힌다)
        page.evaluate("() => document.getElementById('works').scrollIntoView()")
        page.wait_for_timeout(900)
        box = page.evaluate(
            "() => { const r = document.querySelector('.work').getBoundingClientRect();"
            "return { x: r.x, y: r.y, w: r.width, h: r.height }; }"
        )
        page.mouse.move(box["x"] + box["w"] * 0.78, box["y"] + box["h"] * 0.24, steps=6)
        page.wait_for_timeout(400)
        tilt = page.evaluate(
            "() => { const el = document.querySelector('.work');"
            "return { rx: getComputedStyle(el).getPropertyValue('--rx').trim(),"
            " transform: getComputedStyle(el).transform }; }"
        )
        results["tilt"] = tilt

        # 스크롤 후 3D 반응
        page.mouse.move(900, 400)
        page.evaluate("() => window.scrollTo({ top: document.body.scrollHeight * 0.45, behavior: 'instant' })")
        page.wait_for_timeout(1800)
        results["scrolled_stats"] = page.evaluate("() => window.__studioStats()")
        results["scrolled_bar"] = page.evaluate("() => document.getElementById('progressBar').style.width")
        page.screenshot(path=os.path.join(SHOTS, "ai_studio_preview_desktop_scrolled.png"))

        # 섹션 렌더 확인
        results["sections"] = page.evaluate(
            "() => [...document.querySelectorAll('main section')].map(s => s.id)"
        )
        results["cards"] = page.evaluate(
            "() => [...document.querySelectorAll('.work-card, article.work')].length"
        )
        ctx.close()

        # ---------- 모바일 ----------
        mctx = browser.new_context(
            viewport={"width": 390, "height": 844}, device_scale_factor=3, is_mobile=True, has_touch=True
        )
        mpage = mctx.new_page()
        mmsgs = []
        collect(mpage, mmsgs)
        mpage.goto(URL, wait_until="networkidle")
        mpage.wait_for_function("() => typeof window.__studioStats === 'function'", timeout=20000)
        mpage.wait_for_timeout(2200)
        results["mobile_stats"] = mpage.evaluate("() => window.__studioStats()")
        results["mobile_overflow"] = mpage.evaluate(
            "() => ({ scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth })"
        )
        results["mobile_console"] = mmsgs
        results["mobile_errors"] = mpage.evaluate("() => window.__studioErrors")
        mpage.screenshot(path=os.path.join(SHOTS, "ai_studio_preview_mobile.png"))
        mpage.screenshot(path=os.path.join(SHOTS, "ai_studio_full_mobile.png"), full_page=True)
        mctx.close()

        browser.close()
    httpd.shutdown()

    print(json.dumps(results, ensure_ascii=False, indent=2))
    bad = [m for m in results["desktop_console"] + results["mobile_console"] if m[0] in ("error", "pageerror")]
    print("\nERRORS:", len(bad), bad[:5])
    print("PAGE ERRORS:", results["desktop_page_errors"], results["mobile_errors"])


if __name__ == "__main__":
    run()
