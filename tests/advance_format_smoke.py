"""Mobile browser test for format-aware advancement (Playwright/Chromium)."""
from playwright.sync_api import sync_playwright, expect
import pathlib, subprocess, time, os, json
root=pathlib.Path(__file__).resolve().parents[1]
server=subprocess.Popen(['python','-m','http.server','8780','--bind','localhost'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    time.sleep(.5)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox'])
        page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
        page.goto('http://localhost:8780',timeout=8000)
        expect(page.get_by_text('Your first tournament')).to_be_visible()
        backup=page.evaluate('''async()=>{const {newTournament,group,empty}=await import('./src/domain.js');const {proposeRound,commitRound}=await import('./src/swiss.js');const {blankGame,withGames}=await import('./src/matches.js');const d=empty(),t=newTournament();t.name='Advance format smoke';t.status='active';t.entrantIds=t.entrantIds.slice(0,8);const s=t.stages[0],g=group('A',t.entrantIds);g.roundCount=1;s.groups=[g];commitRound(t,g,proposeRound(g,s.rules,d.matches),d.matches);d.matches=d.matches.map(m=>withGames(m,[{...blankGame(),outcome:m.entrantIds[0],playedAt:new Date().toISOString()}]));d.tournaments.push(t);return d;}''')
        page.get_by_role('button',name='Settings',exact=True).click()
        page.locator('#backup-file').set_input_files({'name':'test.json','mimeType':'application/json','buffer':json.dumps(backup).encode()})
        page.get_by_role('button',name='Tournaments',exact=True).click();page.get_by_role('button',name='View tournament').click()
        page.locator('#qual-mode').select_option('manual');page.locator('#qual-carry').select_option('bonus');expect(page.locator('#qual-bonus')).to_be_visible()
        page.locator('#qual-format').select_option('roundRobin');expect(page.locator('#qual-rounds')).to_have_count(0)
        page.locator('#qual-format').select_option('swiss');expect(page.locator('#qual-rounds')).to_be_visible()
        page.get_by_role('button',name='Preview qualifiers').click()
        for i in range(4): page.locator('[data-qual-choice]').nth(i).check()
        page.locator('#qual-format').select_option('knockout');expect(page.locator('[data-qual-choice]:checked')).to_have_count(4);expect(page.locator('#qual-bonus')).to_have_count(0);expect(page.locator('#qual-rounds')).to_have_count(0)
        page.locator('#qual-carry').select_option('seeding');expect(page.locator('[data-qual-choice]:checked')).to_have_count(4)
        page.get_by_role('button',name='Confirm and configure stage').click();expect(page.locator('#stage-format')).to_have_value('knockout');expect(page.get_by_role('heading',name='Configure bracket')).to_be_visible()
        page.get_by_role('button',name='Next',exact=True).click();expect(page.get_by_role('heading',name='Knockout rules')).to_be_visible();expect(page.locator('[data-points]')).to_have_count(0)
        page.get_by_role('button',name='Next',exact=True).click();page.get_by_role('button',name='Finalise configuration').click();expect(page.get_by_text('Tournament bracket',exact=True)).to_be_visible()
        assert not errors,errors
        browser.close();print('PASS: format selection, qualifier retention, direct knockout creation and bracket')
finally: server.terminate()
