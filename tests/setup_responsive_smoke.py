"""Check the streamlined wizard at mobile, tablet and desktop viewport sizes.
Run: CHROMIUM_PATH=/path/to/chromium python tests/setup_responsive_smoke.py
If Playwright already has a browser installed, omit CHROMIUM_PATH.
"""
from playwright.sync_api import sync_playwright, expect
import pathlib, subprocess, time, os

root = pathlib.Path(__file__).resolve().parents[1]
server = subprocess.Popen(['python', '-m', 'http.server', '8788', '--bind', 'localhost'],
                          cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

def no_overflow(page):
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')

def step(page, number):
    page.locator(f'.setup-stepbar [data-step="{number}"]').click()
    expect(page.locator(f'.setup-stepbar [data-step="{number}"]')).to_have_attribute('aria-current', 'step')
    no_overflow(page)

try:
    time.sleep(.5)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None, args=['--no-sandbox'])
        for width, height in [(360, 800), (390, 844), (768, 1024), (1280, 900)]:
            context = browser.new_context(viewport={'width':width, 'height':height},
                                          is_mobile=width<600, has_touch=width<800)
            page = context.new_page()
            errors = []
            dialogs = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('dialog', lambda d: (dialogs.append(d.message), d.dismiss()))
            page.goto('http://localhost:8788')
            page.get_by_role('button', name='+ New tournament').click()
            page.get_by_label('Tournament name').fill(f'Responsive setup {width}')
            page.get_by_label('Tournament name').press('Tab')
            auto = page.get_by_role('button', name='Automatic entry pool')
            clear = page.get_by_role('button', name='Clear selection')
            assert auto.bounding_box()['y'] + auto.bounding_box()['height'] < clear.bounding_box()['y']
            expect(page.locator('.setup-stepbar button')).to_have_count(4)
            # Verify generator launches, cancels, and returns to the normal wizard.
            auto.click()
            expect(page.get_by_text('1. Establish pool', exact=True)).to_be_visible()
            page.get_by_role('button', name='Back to manual selection').click()
            expect(clear).to_be_visible()
            clear.click()
            first_set = page.locator('.setup-set').first
            first_set.locator('summary').click()
            first_set.get_by_role('button', name='Select set').click()
            expect(first_set).to_have_js_property('open', True)
            expect(first_set.locator('input:checked')).to_have_count(8)
            no_overflow(page)
            step(page, 1)
            page.locator('#group-count').fill('2')
            page.locator('#group-allocation-method').select_option('random')
            expect(page.locator('#group-allocation-help')).to_contain_text('Shuffle')
            apply = page.get_by_role('button', name='Apply group allocation')
            desc = page.locator('#group-allocation-help').bounding_box()
            assert apply.bounding_box()['y'] >= desc['y'] + desc['height']
            apply.click()
            expect(page.locator('.allocation-groups .group-card')).to_have_count(2)
            expect(page.locator('#group-allocation-method')).to_have_value('random')
            no_overflow(page)
            step(page, 2)
            expect(page.get_by_role('button', name='Seed groups by Elo')).to_have_count(0)
            selector = page.locator('#opening-policy')
            expect(selector.locator('option')).to_have_count(5)
            selector.select_option('eloHalves')
            expect(page.locator('#opening-policy-help')).to_contain_text('top-half vs bottom-half')
            selector.select_option('eloAdjacent')
            expect(page.locator('#opening-policy-help')).to_contain_text('next to each other')
            advanced = page.locator('[data-setup-disclosure="advanced-pairings"]')
            advanced.locator('summary').click()
            page.locator('#bye-allocation').select_option('lowestSeed')
            expect(advanced).to_have_js_property('open', True)
            expect(advanced.locator('summary')).to_contain_text('Lowest initial seed')
            step(page, 3)
            expect(page.locator('.setup-review-rules')).to_contain_text('Elo seeded — similar-strength opponents')
            expect(page.locator('.setup-review-rules')).to_contain_text('Lowest initial seed')
            expect(page.get_by_text('Configuration valid.')).to_be_visible()
            page.get_by_role('button', name='Edit rules').click()
            expect(selector).to_have_value('eloAdjacent')
            expect(advanced).to_have_js_property('open', True)
            # Test consolidated knockout allocation and manual seed reordering.
            step(page, 1)
            page.locator('#stage-format').select_option('knockout')
            expect(page.locator('#bracket-allocation-method option')).to_have_count(5)
            page.locator('#bracket-allocation-method').select_option('random')
            page.get_by_role('button', name='Apply seed method').click()
            manual = page.locator('[data-manual-seeds]')
            manual.locator('summary').click()
            before = manual.locator('li').first.inner_text()
            manual.locator('li').nth(1).get_by_role('button', name='Move seed up').click()
            expect(manual).to_have_js_property('open', True)
            assert manual.locator('li').first.inner_text() != before
            no_overflow(page)
            step(page, 2)
            expect(page.locator('#opening-policy')).to_have_count(0)
            step(page, 3)
            expect(page.get_by_text('Configuration valid.')).to_be_visible()
            page.get_by_role('button', name='Finalise configuration').click()
            expect(page.locator('.setup-stepbar')).to_have_count(0)
            assert not errors, errors
            assert not dialogs, dialogs
            context.close()
            print(f'PASS setup responsive: {width}×{height}')
        browser.close()
finally:
    server.terminate()
