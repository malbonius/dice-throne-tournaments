"""Mobile list deletion smoke test; requires Playwright and Chromium."""
from playwright.sync_api import sync_playwright, expect
import os, pathlib, subprocess, time
root=pathlib.Path(__file__).resolve().parents[1]
server=subprocess.Popen(['python','-m','http.server','8773','--bind','localhost'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(.5)
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox'])
  page=browser.new_page(viewport={'width':360,'height':800},is_mobile=True,has_touch=True)
  page.set_default_timeout(5000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
  page.goto('http://localhost:8773',timeout=8000)
  for i in range(3):
   page.get_by_role('button',name='+ New tournament').click();page.get_by_label('Tournament name').fill('Test '+str(i));page.get_by_role('button',name='Save & close').click()
  page.get_by_role('button',name='Delete Test 0',exact=True).click();expect(page.get_by_role('heading',name='Test 0',exact=True)).to_have_count(0)
  page.get_by_role('button',name='Select multiple').click();page.locator('[data-delete-tournament]').nth(0).check();page.locator('[data-delete-tournament]').nth(1).check();page.get_by_role('button',name='Delete selected').click();expect(page.get_by_text('Your first tournament')).to_be_visible()
  page.get_by_role('button',name='Matches',exact=True).click()
  for i in range(3):
   page.get_by_role('button',name='+ New match').click();page.get_by_role('button',name='Randomise both').click();page.get_by_role('button',name='Create match',exact=True).click();page.get_by_role('button',name='← Matches',exact=True).click()
  page.locator('[data-match-action=quick-delete-match]').first.click();expect(page.locator('[data-match-action=quick-delete-match]')).to_have_count(2)
  page.get_by_role('button',name='Select multiple').click();page.locator('[data-delete-match]').nth(0).check();page.locator('[data-delete-match]').nth(1).check();page.get_by_role('button',name='Delete selected').click();expect(page.get_by_text('No matching records.',exact=False)).to_be_visible()
  page.reload();expect(page.get_by_text('Your first tournament')).to_be_visible();page.get_by_role('button',name='Matches',exact=True).click();expect(page.get_by_text('No matching records.',exact=False)).to_be_visible();assert not errors,errors
  browser.close();print('PASS: mobile single/bulk deletes and persistence')
finally: server.terminate()
