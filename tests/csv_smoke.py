"""Check actual browser CSV downloads and offline cached module loading."""
from playwright.sync_api import sync_playwright, expect
import pathlib, subprocess, time, os, csv
root=pathlib.Path(__file__).resolve().parents[1]
server=subprocess.Popen(['python','-m','http.server','8785','--bind','localhost'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    time.sleep(.5)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox'])
        context=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,accept_downloads=True)
        page=context.new_page()
        page.goto('http://localhost:8785',timeout=8000)
        page.get_by_role('button',name='Settings',exact=True).click()
        expect(page.get_by_text('Version 0.7.3',exact=False)).to_be_visible()
        for kind in ['matches','games','standings','byes','statistics','matchups']:
            page.locator('#csv-type').select_option(kind)
            with page.expect_download() as info:
                page.get_by_role('button',name='Download CSV').click()
            download=info.value
            assert download.suggested_filename.startswith('dt-'+kind)
            with open(download.path(),encoding='utf-8-sig',newline='') as f:
                records=list(csv.reader(f))
            assert len(records)>=1
            assert all(len(r)==len(records[0]) for r in records)
            if kind=='statistics': assert len(records)==46
        page.get_by_role('button',name='Statistics',exact=True).click()
        page.locator('[data-stats-field="set"]').select_option('s1')
        with page.expect_download() as info:
            page.get_by_role('button',name='Export rankings CSV').click()
        with open(info.value.path(),encoding='utf-8-sig',newline='') as f: assert len(list(csv.reader(f)))==9
        page.evaluate('navigator.serviceWorker.ready')
        context.set_offline(True)
        page.reload()
        page.get_by_role('button',name='Settings',exact=True).click()
        with page.expect_download(): page.get_by_role('button',name='Download CSV').click()
        browser.close()
finally:
    server.terminate();server.wait()
