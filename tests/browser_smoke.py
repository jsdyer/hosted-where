"""Exercise the published app at a project subpath in Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import tempfile
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    screenshots = ROOT / "browser-checks"
    screenshots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT / "dist", Path(temporary) / "example-tool")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=temporary))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch()
                page = browser.new_page(viewport={"width": 1280, "height": 1000})
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.goto(f"http://127.0.0.1:{server.server_port}/example-tool/")
                page.wait_for_selector('#pair article')
                assert 'Dalhousie' in page.locator('#pair').inner_text()
                assert 'University of Manitoba' in page.locator('#first').inner_text()
                page.click('[data-a="gc-forms"]')
                assert page.input_value('#second') == 'gc-notify'
                assert 'Canadian data centres' in page.inner_text('#summary .location')
                page.click('#swap')
                assert page.input_value('#second') == 'gc-forms'
                page.reload()
                page.wait_for_selector('#pair article')
                assert page.input_value('#first') == 'gc-notify'
                page.select_option('#first', 'gc-forms')
                assert page.is_disabled('#swap') and page.locator('#pair article').count() == 1
                page.fill('#search','Manitoba')
                assert page.locator('#rows tr').count()==1
                page.click('#rows .use-second')
                assert page.input_value('#second') == 'umanitoba-m365'
                assert 'Manitoba' in page.inner_text('#summary')
                page.fill('#search','')
                page.wait_for_function("document.querySelector('#history-domain').options.length > 1")
                page.select_option('#history-domain','dal.ca')
                assert 'dated observations' in page.locator('#history-status').inner_text()
                page.route('https://dns.google/resolve?**', lambda route: route.fulfill(json={'Status': 0, 'Answer': []}))
                page.fill('#network-host','dal.ca')
                page.click('#network-go')
                page.wait_for_function("document.querySelector('#network-status').textContent.startsWith('Lookup finished')")
                assert 'No record of this type' in page.locator('#network-results').inner_text()
                page.click('#load')
                assert 'Microsoft Exchange Online Protection' in page.locator('#mxout').inner_text()
                page.fill('#mx','0 .')
                page.click('#interpret')
                assert 'Null MX' in page.locator('#mxout').inner_text()
                page.select_option('#region','NS')
                page.select_option('#scope','unknown')
                assert page.locator('#rows tr').count()>=2
                page.select_option('#first','gc-forms')
                assert 'Canadian data centres' in page.locator('#pair').inner_text()
                with page.expect_download() as dl:page.click('#csv')
                assert dl.value.suggested_filename.endswith('.csv')
                page.screenshot(path=str(screenshots/'desktop.png'))
                page.set_viewport_size({'width':390,'height':844})
                assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
                page.screenshot(path=str(screenshots/'mobile.png'))
                assert not errors, errors
                browser.close()
            print("Browser checks passed: project subpath, filters, source evidence, export and mobile layout")
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
