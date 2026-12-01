"""Touch allocation and list filtering smoke test."""
from playwright.sync_api import sync_playwright, expect
import pathlib, subprocess, time, os
root=pathlib.Path(__file__).resolve().parents[1]
server=subprocess.Popen(['python','-m','http.server','8781','--bind','localhost'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    time.sleep(.5)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox'])
        page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
        page.goto('http://localhost:8781',timeout=8000)
        page.get_by_role('button',name='+ New tournament').click()
        page.get_by_label('Tournament name').fill('Allocation smoke')
        page.get_by_role('button',name='Next',exact=True).click()
        cards=page.locator('.allocation-groups .group-card')
        expect(cards).to_have_count(7)
        # Select two, move both at once, then swap two back into their seed positions.
        for name in ['Barbarian','Moon Elf']:
            cards.nth(0).get_by_role('button',name=name,exact=True).click()
        cards.nth(1).get_by_role('button',name='Move 2 selected here').click()
        expect(cards.nth(1).get_by_text('10 entrants')).to_be_visible()
        expect(cards.nth(0).get_by_text('6 entrants')).to_be_visible()
        for name in ['Barbarian','Moon Elf']:
            cards.nth(1).get_by_role('button',name=name,exact=True).click()
        page.get_by_role('button',name='Swap',exact=True).click()
        expect(page.get_by_role('button',name='Confirm swap')).to_be_disabled()
        cards.nth(0).get_by_role('button',name='Monk',exact=True).click()
        expect(page.get_by_role('button',name='Confirm swap')).to_be_disabled()
        cards.nth(0).get_by_role('button',name='Paladin',exact=True).click()
        page.get_by_role('button',name='Confirm swap').click()
        for name in ['Barbarian','Moon Elf']:
            expect(cards.nth(0).get_by_role('button',name=name,exact=True)).to_be_visible()
        expect(cards.nth(1).get_by_text('10 entrants')).to_be_visible()
        # Multi-group source moves work; a swap from mixed sources is disabled.
        cards.nth(0).get_by_role('button',name='Moon Elf',exact=True).click()
        cards.nth(1).get_by_role('button',name='Monk',exact=True).click()
        expect(page.get_by_role('button',name='Swap',exact=True)).to_be_disabled()
        page.locator('#allocation-target').select_option('')
        page.get_by_role('button',name='Move',exact=True).click()
        unassigned=page.locator('.allocation-unassigned')
        expect(unassigned.get_by_text('Unassigned (2)')).to_be_visible()
        for name in ['Moon Elf','Monk']:
            unassigned.get_by_role('button',name=name,exact=True).click()
        cards.nth(0).get_by_role('button',name='Move 2 selected here').click()
        expect(page.get_by_text('Unassigned (0)')).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.get_by_role('button',name='← Tournaments').click()
        page.locator('#tournament-filter').select_option('completed')
        expect(page.get_by_text('No tournaments match this filter.')).to_be_visible()
        page.locator('#tournament-filter').select_option('draft')
        expect(page.get_by_role('heading',name='Allocation smoke')).to_be_visible()
        page.reload();page.get_by_role('button',name='Continue setup').click();page.get_by_role('button',name='Next',exact=True).click()
        expect(cards.nth(0).get_by_role('button',name='Moon Elf',exact=True)).to_be_visible()
        assert not errors,errors
        browser.close();print('PASS: allocation moves/swaps, unassigned, filtering and reload')
finally: server.terminate()
