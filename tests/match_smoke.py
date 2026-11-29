"""Run on a normal local browser with Playwright and Chromium installed."""
from playwright.sync_api import sync_playwright, expect
import pathlib, subprocess, time, os, json
root = pathlib.Path(__file__).resolve().parents[1]
server = subprocess.Popen(['python','-m','http.server','8767','--bind','localhost'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
try:
    time.sleep(.5)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None, args=['--no-sandbox'])
        ctx = browser.new_context(viewport={'width':360,'height':800}, is_mobile=True, has_touch=True, accept_downloads=True)
        page = ctx.new_page(); errors=[]
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('dialog', lambda d: d.accept())
        page.goto('http://localhost:8767')
        expect(page.get_by_text('Your first tournament')).to_be_visible()
        # Import an actual schema-1 snapshot from the original application shape.
        old = page.evaluate('''async () => { const {newTournament}=await import('./src/domain.js'); const t=newTournament(); t.name='Previous tournament'; t.status='active'; return {schemaVersion:1,appVersion:'0.1.0',tournaments:[t]}; }''')
        page.get_by_role('button',name='Settings',exact=True).click()
        page.locator('#backup-file').set_input_files({'name':'old.json','mimeType':'application/json','buffer':json.dumps(old).encode()})
        page.get_by_role('button',name='Tournaments',exact=True).click()
        expect(page.get_by_role('heading',name='Previous tournament')).to_be_visible()
        page.get_by_role('button',name='Matches',exact=True).click()
        page.get_by_role('button',name='+ New match').click()
        page.get_by_label('Character 1',exact=True).select_option('barbarian')
        page.get_by_label('Character 2',exact=True).select_option('monk')
        page.get_by_label('Format').select_option('3')
        page.get_by_label('First game starting character').select_option('monk')
        page.get_by_role('button',name='Create & record result').click()
        expect(page.get_by_role('heading',name='Record game 1')).to_be_visible()
        page.get_by_label('Barbarian wins').check()
        page.locator('[name=health0]').fill('8')
        page.get_by_role('button',name='Save result').click()
        expect(page.get_by_text('In progress',exact=True)).to_be_visible()
        page.get_by_role('button',name='Record game 2').click()
        page.get_by_label('Barbarian wins').check()
        page.get_by_role('button',name='Save result').click()
        expect(page.get_by_text('Completed',exact=True)).to_be_visible()
        page.get_by_role('button',name='Undo last game').click()
        expect(page.get_by_text('In progress',exact=True)).to_be_visible()
        page.get_by_role('button',name='Record game 2').click()
        page.get_by_label('Monk wins').check()
        page.get_by_role('button',name='Save result').click()
        page.get_by_role('button',name='Record game 3').click()
        page.get_by_label('Monk wins').check()
        page.get_by_role('button',name='Save result').click()
        expect(page.get_by_text('Monk wins',exact=True).first).to_be_visible()
        page.get_by_role('button',name='Settings',exact=True).click()
        with page.expect_download() as dl: page.get_by_role('button',name='Export full backup').click()
        saved=json.loads(pathlib.Path(dl.value.path()).read_text())
        assert saved['schemaVersion']==2 and saved['tournaments']==old['tournaments']
        m=saved['matches'][0]; assert m['status']=='completed' and len(m['games'])==3 and m['games'][0]['health']==[8,None]
        assert m['games'][0]['starterId']=='monk'
        page.evaluate('navigator.serviceWorker.ready')
        ctx.set_offline(True); page.reload()
        expect(page.get_by_role('heading',name='Previous tournament')).to_be_visible()
        page.get_by_role('button',name='Matches',exact=True).click()
        expect(page.get_by_role('heading',name='Barbarian vs Monk')).to_be_visible()
        page.get_by_role('button',name='Rematch').click()
        expect(page.get_by_text('Unplayed',exact=True)).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not errors, errors
        browser.close(); print('PASS: standalone series, undo, schema-1 migration, backup, offline rematch and mobile viewport')
finally:
    server.terminate()
