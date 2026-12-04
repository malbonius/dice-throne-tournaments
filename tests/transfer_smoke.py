"""Mobile browser transfer, download, conflict confirmation and offline reload."""
from playwright.sync_api import sync_playwright, expect
import pathlib, subprocess, time, os, json
root=pathlib.Path(__file__).resolve().parents[1]
server=subprocess.Popen(['python','-m','http.server','8786','--bind','localhost'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    time.sleep(.5)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox'])
        context=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,accept_downloads=True)
        page=context.new_page(); page.goto('http://localhost:8786',timeout=8000)
        page.evaluate("""async () => {const {load,save}=await import('./src/storage.js');const {newTournament}=await import('./src/domain.js');const d=await load();for(const name of ['Transfer test','Unrelated test']){const t=newTournament();t.name=name;d.tournaments.push(t);}await save(d);} """)
        page.reload();page.get_by_role('button',name='Settings',exact=True).click(); page.locator('[data-settings-group="transfer"] > summary').click()
        version=json.loads((root/'package.json').read_text())['version']
        expect(page.get_by_text('Version '+version,exact=False)).to_be_visible()
        export=page.get_by_role('button',name='Export tournament JSON');expect(export).to_be_disabled()
        page.locator('[data-tournament-picker=transfer] summary').click();page.locator('[data-tournament-picker=transfer] [data-picker-search]').fill('Transfer test');page.locator('[data-tournament-picker=transfer] [data-picker-choice]').click();expect(export).to_be_enabled()
        with page.expect_download() as info: export.click()
        file=json.loads(pathlib.Path(info.value.path()).read_text()); assert file['tournament']['name']=='Transfer test';assert file['kind']=='dice-throne-tournament'
        def upload(obj): page.locator('#tournament-file').set_input_files({'name':'test.json','mimeType':'application/json','buffer':json.dumps(obj).encode()})
        messages=[]
        def accept(dialog): messages.append(dialog.message);dialog.accept()
        page.on('dialog',accept);upload(file)
        page.wait_for_timeout(250);assert any('already stored' in m for m in messages)
        file['tournament']['name']='Replacement test';upload(file);page.wait_for_timeout(300);assert any('Replace the entire local tournament' in m for m in messages);expect(page.locator('[data-tournament-picker=transfer] summary')).to_contain_text('Replacement test')
        assert page.evaluate("""async () => (await (await import('./src/storage.js')).load()).tournaments.map(t=>t.name).sort()""")==['Replacement test','Unrelated test']
        page.evaluate("navigator.serviceWorker.ready");context.set_offline(True);page.reload();page.get_by_role('button',name='Settings',exact=True).click(); page.locator('[data-settings-group="transfer"] > summary').click();expect(page.get_by_role('button',name='Import tournament JSON')).to_be_visible();browser.close()
finally:
    server.terminate();server.wait()
