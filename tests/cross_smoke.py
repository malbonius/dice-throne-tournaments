"""0.3.1 acceptance smoke test, requiring Playwright and a local Chromium browser."""
from playwright.sync_api import sync_playwright, expect
import pathlib, subprocess, time, os, json
root = pathlib.Path(__file__).resolve().parents[1]
server = subprocess.Popen(['python','-m','http.server','8770','--bind','localhost'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
try:
    time.sleep(.5)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox'])
        ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
        page=ctx.new_page()
        page.on('dialog',lambda d:d.accept())
        page.goto('http://localhost:8770')
        expect(page.get_by_text('Your first tournament')).to_be_visible()
        backup=page.evaluate('''async()=>{const {newTournament,group,empty}=await import('./src/domain.js');const t=newTournament();t.name='Cross smoke';t.entrantIds=t.entrantIds.slice(0,9);t.stages[0].groups=[0,1,2].map(i=>group('Group '+(i+1),t.entrantIds.slice(i*3,i*3+3)));const d=empty();d.tournaments.push(t);return d;}''')
        page.get_by_role('button',name='Settings',exact=True).click()
        page.locator('#backup-file').set_input_files({'name':'test.json','mimeType':'application/json','buffer':json.dumps(backup).encode()})
        expect(page.get_by_text('Saved locally')).to_be_visible()
        page.get_by_role('button',name='Tournaments',exact=True).click()
        page.get_by_role('button',name='Continue setup').click()
        page.get_by_role('button',name='3. Scoring').click()
        page.locator('#cross-group').check()
        expect(page.get_by_text('Saved locally')).to_be_visible()
        page.get_by_role('button',name='4. Review').click()
        page.get_by_role('button',name='Finalise configuration').click()
        page.get_by_role('button',name='Generate coordinated round').click()
        expect(page.get_by_text('Cross-group matches',exact=True)).to_be_visible()
        page.get_by_role('button',name='Confirm all pairings').click()
        expect(page.get_by_text('Finish all outstanding fixtures',exact=False)).to_be_visible()
        page.get_by_role('button',name='Discard untouched coordinated round').click()
        expect(page.get_by_role('button',name='Generate coordinated round')).to_be_visible()
        browser.close()
finally:
    server.terminate();server.wait(timeout=5)
