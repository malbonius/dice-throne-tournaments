"""Mobile browser acceptance test for 0.4.0; requires Playwright and Chromium."""
from playwright.sync_api import sync_playwright, expect
import pathlib, subprocess, time, os, json
root=pathlib.Path(__file__).resolve().parents[1]
server=subprocess.Popen(['python','-m','http.server','8774','--bind','localhost'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    time.sleep(.5)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox'])
        ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
        page=ctx.new_page(); errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
        page.goto('http://localhost:8774',timeout=8000)
        expect(page.get_by_text('Your first tournament')).to_be_visible()
        backup=page.evaluate('''async()=>{const {newTournament,group,empty}=await import('./src/domain.js');const {proposeRound,commitRound}=await import('./src/swiss.js');const {blankGame,withGames}=await import('./src/matches.js');const d=empty(),t=newTournament();t.name='Stage smoke';t.status='active';t.entrantIds=t.entrantIds.slice(0,8);const s=t.stages[0];s.groups=[group('A',t.entrantIds.slice(0,4)),group('B',t.entrantIds.slice(4))];s.rules.tiebreakers=[];for(const g of s.groups){g.roundCount=1;commitRound(t,g,proposeRound(g,s.rules,d.matches),d.matches);}d.matches=d.matches.map(m=>withGames(m,[{...blankGame(),outcome:m.entrantIds[0],playedAt:new Date().toISOString()}]));d.tournaments.push(t);return {...d,schemaVersion:5,appVersion:'0.3.2'};}''')
        page.get_by_role('button',name='Settings',exact=True).click()
        page.locator('#backup-file').set_input_files({'name':'test.json','mimeType':'application/json','buffer':json.dumps(backup).encode()})
        page.get_by_role('button',name='Tournaments',exact=True).click()
        page.get_by_role('button',name='View tournament').click()
        page.locator('[data-qual-count]').nth(0).fill('1');page.locator('[data-qual-count]').nth(1).fill('1')
        page.get_by_role('button',name='Preview qualifiers').click()
        expect(page.get_by_text('choose 1 of 2 tied characters',exact=False)).to_have_count(2)
        page.locator('[data-qual-choice]').nth(0).check();page.locator('[data-qual-choice]').nth(2).check()
        page.get_by_role('button',name='Confirm and configure stage').click()
        expect(page.get_by_text('2 qualified characters.',exact=False)).to_be_visible()
        page.get_by_role('button',name='Next',exact=True).click();page.get_by_role('button',name='Next',exact=True).click();page.get_by_role('button',name='Finalise configuration').click()
        expect(page.get_by_text('2. Championship',exact=True)).to_be_visible()
        page.get_by_role('button',name='View group').click();page.get_by_role('button',name='Generate pairings').click();page.get_by_role('button',name='Confirm pairings').click()
        page.get_by_role('button',name='Open match').click();page.get_by_role('button',name='Record result').click();page.locator('[name=outcome]').first.check();page.get_by_role('button',name='Save result').click();page.get_by_role('button',name='← Back',exact=True).click()
        page.get_by_role('button',name='← Groups').click();page.locator('[data-action=stage-open]').first.click();page.get_by_role('button',name='Final standings').first.click();page.get_by_role('button',name='View result').first.click()
        expect(page.get_by_text('Result locked:',exact=False)).to_be_visible();page.get_by_role('button',name='← Back',exact=True).click()
        page.evaluate('navigator.serviceWorker.ready');ctx.set_offline(True);page.reload();page.get_by_role('button',name='View tournament').click();expect(page.get_by_text('2. Championship',exact=True)).to_be_visible();assert not errors,errors
        browser.close();print('PASS: stage advancement, tie selection, stage setup, fixtures, old result lock, offline reload')
finally: server.terminate()
