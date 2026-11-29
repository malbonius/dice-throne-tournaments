"""Run with Playwright and Chromium on a device with local navigation enabled."""
from playwright.sync_api import sync_playwright, expect
import pathlib, subprocess, time, os
root=pathlib.Path(__file__).resolve().parents[1]
server=subprocess.Popen(['python','-m','http.server','8779','--bind','localhost'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    time.sleep(.5)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox'])
        ctx=browser.new_context(viewport={'width':360,'height':800},is_mobile=True,has_touch=True)
        page=ctx.new_page(); errors=[];page.on('pageerror',lambda e: errors.append(str(e)));page.on('dialog',lambda d:d.accept())
        page.goto('http://localhost:8779',timeout=8000)
        page.get_by_role('button',name='Matches',exact=True).click()
        page.get_by_role('button',name='+ New match').click()
        page.get_by_label('Character 1',exact=True).select_option('barbarian');page.get_by_label('Character 2',exact=True).select_option('monk')
        page.get_by_role('button',name='Create & record result').click();page.get_by_label('Barbarian wins').check();page.locator('[name=health0]').fill('8');page.get_by_role('button',name='Save result').click()
        page.get_by_role('button',name='Statistics',exact=True).click();expect(page.get_by_role('heading',name='Character rankings')).to_be_visible()
        expect(page.get_by_text('1,516',exact=True)).to_be_visible();page.get_by_role('button',name='Barbarian',exact=True).click();expect(page.get_by_role('heading',name='Barbarian')).to_be_visible();expect(page.get_by_text('8.0 (1)',exact=True).first).to_be_visible()
        page.get_by_role('button',name='← Back').click();page.get_by_role('button',name='Match-up matrix').click();page.locator('[data-stats-action=pair][data-id="barbarian|monk"]').click();expect(page.get_by_text('Barbarian vs Monk: 1 wins, 0 losses, 0 draws (100.0% wins)')).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.locator('.stats-filters summary').click();page.get_by_label('Match source').select_option('tournament');expect(page.get_by_text('0 completed matches in selection.',exact=False)).to_be_visible()
        page.get_by_role('button',name='Clear filters').click();page.get_by_role('button',name='Settings',exact=True).click();page.evaluate('navigator.serviceWorker.ready');ctx.set_offline(True);page.reload();page.get_by_role('button',name='Statistics',exact=True).click();expect(page.get_by_text('1,516',exact=True)).to_be_visible();assert not errors,errors
        browser.close();print('PASS: match recording, Elo, character profile, matrix, filtering, mobile width and offline reload')
finally:server.terminate()
