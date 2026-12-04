"""Check actual browser CSV downloads and offline cached module loading."""
from playwright.sync_api import sync_playwright, expect
import pathlib, subprocess, time, os, csv, json
root=pathlib.Path(__file__).resolve().parents[1]
server=subprocess.Popen(['python','-m','http.server','8785','--bind','localhost'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    time.sleep(.5)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox'])
        context=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,accept_downloads=True)
        page=context.new_page()
        page.goto('http://localhost:8785',timeout=8000)
        page.get_by_role('button',name='Settings',exact=True).click(); page.locator('[data-settings-group="transfer"] > summary').click()
        version=json.loads((root/'package.json').read_text())['version']
        expect(page.get_by_text('Version '+version,exact=False)).to_be_visible()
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
        # Seed numerous valid draft tournaments using the normal storage API.
        page.evaluate("""async () => {const {load,save}=await import('./src/storage.js');const {newTournament}=await import('./src/domain.js');const d=await load();for(let i=0;i<24;i++){const t=newTournament();t.name='Picker Event '+i;t.updatedAt=new Date(Date.UTC(2026,0,i+1)).toISOString();d.tournaments.push(t);}await save(d);} """)
        page.reload()
        page.get_by_role('button',name='Settings',exact=True).click(); page.locator('[data-settings-group="transfer"] > summary').click()
        page.locator('#csv-type').select_option('standings')
        page.locator('#csv-scope').select_option('tournament')
        expect(page.get_by_role('button',name='Download CSV')).to_be_disabled()
        page.locator('[data-tournament-picker=csv] summary').click()
        expect(page.locator('[data-picker-choice]')).to_have_count(8)
        page.get_by_role('button',name='Next',exact=True).click()
        expect(page.get_by_text('9–16 of 24 tournaments')).to_be_visible()
        page.locator('[data-picker-search]').fill('Picker Event 0')
        expect(page.locator('[data-picker-choice]')).to_have_count(1)
        page.locator('[data-picker-choice]').click()
        expect(page.locator('#csv-type')).to_have_value('standings')
        with page.expect_download() as info:
            page.get_by_role('button',name='Download CSV').click()
        with open(info.value.path(),encoding='utf-8-sig',newline='') as f:
            rows=list(csv.DictReader(f));assert rows and all(r['Tournament']=='Picker Event 0' for r in rows)
        page.get_by_role('button',name='Statistics',exact=True).click()
        page.locator('.stats-filters summary').click()
        page.locator('[data-tournament-picker=statistics] summary').click()
        page.locator('[data-picker-search]').fill('Picker Event 0')
        page.locator('[data-picker-choice]').filter(has_text='Picker Event 0').click()
        expect(page.locator('[data-stats-field=scope]')).to_have_value('tournament')
        expect(page.locator('[data-tournament-picker=statistics] summary')).to_contain_text('Picker Event 0')
        page.get_by_role('button',name='Clear filters').click()
        page.locator('[data-stats-field="set"]').select_option('s1')
        with page.expect_download() as info:
            page.get_by_role('button',name='Export rankings CSV').click()
        with open(info.value.path(),encoding='utf-8-sig',newline='') as f: assert len(list(csv.reader(f)))==9
        page.evaluate('navigator.serviceWorker.ready')
        context.set_offline(True)
        page.reload()
        page.get_by_role('button',name='Settings',exact=True).click(); page.locator('[data-settings-group="transfer"] > summary').click()
        with page.expect_download(): page.get_by_role('button',name='Download CSV').click()
        browser.close()
finally:
    server.terminate();server.wait()
