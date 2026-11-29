"""Focused 0.3.0 acceptance smoke test on a local Chromium browser."""
from playwright.sync_api import sync_playwright, expect
import pathlib, subprocess, time, os, json
root = pathlib.Path(__file__).resolve().parents[1]
server = subprocess.Popen(['python','-m','http.server','8769','--bind','localhost'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
try:
    time.sleep(.5)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox'])
        ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,accept_downloads=True)
        page=ctx.new_page(); errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('dialog',lambda d:d.accept())
        page.goto('http://localhost:8769')
        expect(page.get_by_text('Your first tournament')).to_be_visible()
        backup=page.evaluate('''async()=>{const {newTournament,group,empty}=await import('./src/domain.js');const t=newTournament();t.name='Advanced smoke';t.entrantIds=t.entrantIds.slice(0,5);const g=group('Five characters',t.entrantIds);g.roundCount=2;t.stages[0].groups=[g];const d=empty();d.tournaments.push(t);return d;}''')
        page.get_by_role('button',name='Settings',exact=True).click()
        page.locator('#backup-file').set_input_files({'name':'test.json','mimeType':'application/json','buffer':json.dumps(backup).encode()})
        expect(page.get_by_text('Saved locally')).to_be_visible()
        page.get_by_role('button',name='Tournaments',exact=True).click()
        page.get_by_role('button',name='Continue setup').click()
        page.get_by_role('button',name='3. Scoring').click()
        page.locator('#series-format').select_option('3')
        page.locator('#tie-add').select_option('gameDifferential')
        expect(page.get_by_text('4. Game differential')).to_be_visible()
        page.locator('#bye-adjustment').select_option('zero')
        page.get_by_role('button',name='4. Review').click()
        page.get_by_role('button',name='Finalise configuration').click()
        page.get_by_role('button',name='View group').click()
        expect(page.get_by_text('Override bye recipient (optional)')).to_be_visible()
        page.locator('#manual-bye').select_option(backup['tournaments'][0]['entrantIds'][0])
        page.get_by_role('button',name='Generate pairings').click()
        expect(page.get_by_text('Preview – not yet saved')).to_be_visible()
        page.get_by_text('Manually adjust pairings',exact=True).click()
        values=page.locator('#swap-from option').evaluate_all('(o)=>o.map(x=>x.value)')
        page.locator('#swap-from').select_option(values[0]); page.locator('#swap-to').select_option(values[2])
        page.get_by_role('button',name='Swap characters').click()
        page.get_by_role('button',name='Confirm pairings').click()
        expect(page.get_by_text('1 manual pairing swap(s)')).to_be_visible()
        expect(page.get_by_text('Bye manually selected')).to_be_visible()
        expect(page.get_by_role('button',name='Open match')).to_have_count(2)
        assert not errors,errors
        browser.close()
finally:
    server.terminate();server.wait(timeout=5)
