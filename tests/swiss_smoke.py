"""Run on a normal local browser with Playwright and Chromium installed."""
from playwright.sync_api import sync_playwright, expect
import pathlib, subprocess, time, os, json
root = pathlib.Path(__file__).resolve().parents[1]
server = subprocess.Popen(['python','-m','http.server','8768','--bind','localhost'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
try:
    time.sleep(.5)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox'])
        ctx=browser.new_context(viewport={'width':360,'height':800},is_mobile=True,has_touch=True,accept_downloads=True)
        page=ctx.new_page(); errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('dialog',lambda d:d.accept())
        page.goto('http://localhost:8768')
        expect(page.get_by_text('Your first tournament')).to_be_visible()
        old=page.evaluate('''async()=>{const {newTournament,group}=await import('./src/domain.js');const {newMatch}=await import('./src/matches.js');const t=newTournament();t.name='Swiss smoke';t.status='active';t.entrantIds=t.entrantIds.slice(0,5);const g=group('Five characters',t.entrantIds);g.roundCount=2;t.stages[0].groups=[g];t.stages[0].rules.byeAllocation='manual';return {schemaVersion:2,appVersion:'0.2.0',tournaments:[t],matches:[newMatch({entrantIds:t.entrantIds.slice(0,2)})]};}''')
        page.get_by_role('button',name='Settings',exact=True).click()
        page.locator('#backup-file').set_input_files({'name':'old.json','mimeType':'application/json','buffer':json.dumps(old).encode()})
        page.get_by_role('button',name='Tournaments',exact=True).click()
        page.get_by_role('button',name='View tournament').click()
        page.get_by_role('button',name='View group').click()
        page.locator('#manual-bye').select_option(old['tournaments'][0]['entrantIds'][0])
        page.get_by_role('button',name='Generate pairings').click()
        expect(page.get_by_text('Preview – not yet saved')).to_be_visible()
        page.get_by_role('button',name='Confirm pairings').click()
        expect(page.get_by_role('button',name='Open match')).to_have_count(2)
        assert page.get_by_role('button',name='Generate pairings').count()==0
        for i in range(2):
            page.get_by_role('button',name='Open match').first.click()
            page.get_by_role('button',name='Record result').click()
            page.locator('[name=outcome]').first.check()
            page.get_by_role('button',name='Save result').click()
            page.get_by_role('button',name='← Back',exact=True).click()
        expect(page.get_by_role('button',name='Generate pairings')).to_be_visible()
        assert old['tournaments'][0]['entrantIds'][0] not in page.locator('#manual-bye option').evaluate_all('(options)=>options.map(o=>o.value)')
        page.locator('#manual-bye').select_option(old['tournaments'][0]['entrantIds'][1])
        page.get_by_role('button',name='Generate pairings').click()
        page.get_by_role('button',name='Confirm pairings').click()
        page.locator('.fixture-history > summary').click()
        page.get_by_role('button',name='View result').first.click()
        expect(page.get_by_text('Result locked:',exact=False)).to_be_visible()
        assert page.get_by_role('button',name='Undo last game').count()==0
        page.get_by_role('button',name='← Back',exact=True).click()
        page.get_by_role('button',name='Discard untouched round').click()
        expect(page.get_by_role('button',name='Generate pairings')).to_be_visible()
        page.get_by_role('button',name='Matches',exact=True).click()
        expect(page.get_by_role('button',name='View match')).to_have_count(1)
        page.locator('[name=matchSource]').select_option('all')
        expect(page.get_by_role('button',name='View match')).to_have_count(3)
        page.evaluate('navigator.serviceWorker.ready')
        ctx.set_offline(True);page.reload()
        expect(page.get_by_role('heading',name='Swiss smoke')).to_be_visible()
        page.get_by_role('button',name='View tournament').click();page.get_by_role('button',name='View group').click()
        expect(page.get_by_role('button',name='View result')).to_have_count(2)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not errors,errors
        browser.close();print('PASS: migration, manual bye, Swiss preview/confirm, shared results, lock, discard, unified list, offline and mobile')
finally:
    server.terminate()
