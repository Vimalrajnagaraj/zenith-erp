import assert from 'node:assert/strict';

// Read-only navigation, on the existing disposable staging session.
export async function verifyGlobalSearch(page, base, surface) {
  const input = surface === 'qapps' ? '#zq-search-input' : '#z-search-input';
  const results = surface === 'qapps' ? '#zq-search-results' : '#z-search-results';
  const selected = async expected => {
    const state = await page.$eval(results, (list, input) => {
      const rows = [...list.querySelectorAll('a')], active = rows.filter(a => a.classList.contains('sel'));
      const a = active[0], bounds = a?.getBoundingClientRect(), box = list.getBoundingClientRect();
      return { count: rows.length, selected: active.length, index: rows.indexOf(a),
        focus: document.activeElement === document.querySelector(input),
        color: a && getComputedStyle(a).backgroundColor,
        visible: bounds && bounds.top >= box.top && bounds.bottom <= box.bottom };
    }, input);
    assert.equal(state.selected, 1, JSON.stringify(state));
    assert.equal(state.index, expected < 0 ? state.count + expected : expected, JSON.stringify(state));
    assert(state.focus && state.visible, JSON.stringify(state));
    assert(state.color && !['transparent', 'rgba(0, 0, 0, 0)'].includes(state.color), JSON.stringify(state));
  };
  const query = async text => {
    await page.focus(input);
    await page.keyboard.down('Control'); await page.keyboard.press('A'); await page.keyboard.up('Control');
    await page.keyboard.type(text);
    assert.equal(await page.$$eval(results + ' a.sel', rows => rows.length), 0, 'Query change must clear selection');
  };
  for (let cycle = 0; cycle < 20; cycle++) {
    const route = cycle % 2 ? 'sales/FindInvoice' : 'Dashboard';
    await page.goto(`${base}/${surface}/zenith/${route}`, { waitUntil: 'networkidle2' });
    await page.waitForSelector(input, { visible: true });
    await page.mouse.move(1, 1); // Hover must not mask a missing keyboard highlight.
    await page.keyboard.down('Control'); await page.keyboard.press('K'); await page.keyboard.up('Control');
    assert(await page.$eval(input, node => document.activeElement === node), 'Ctrl+K did not focus search');
    await query('in');
    await page.keyboard.press('ArrowDown'); await selected(0);
    await page.keyboard.press('ArrowDown'); await selected(1);
    await page.keyboard.press('ArrowUp'); await selected(0);
    await page.keyboard.press('ArrowUp'); await selected(-1);
    await page.keyboard.press('ArrowDown'); await selected(0);
    await query('invoice');
    await page.keyboard.press('ArrowUp'); await selected(-1);
    const beforeEscape = page.url();
    await page.keyboard.press('Escape');
    assert.equal(page.url(), beforeEscape, 'Escape navigated');
    assert(await page.$eval(results, node => !node.classList.contains('show')), 'Escape did not dismiss');
    await query('__qa_no_module_match__');
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowUp');
    assert.equal(await page.$$eval(results + ' a', rows => rows.length), 0, 'Empty search has links');
    await query('invoice');
    const destinations = await page.$$eval(results + ' a', rows => rows.map(node => node.href));
    const index = destinations.findIndex(href => href !== page.url());
    assert(index >= 0, 'A distinct invoice destination is required for the Enter check');
    for (let step = 0; step <= index; step++) await page.keyboard.press('ArrowDown');
    await selected(index);
    const target = await page.$eval(results + ' a.sel', node => node.href);
    let navigations = 0;
    const onNavigation = frame => { if (frame === page.mainFrame()) navigations++; };
    page.on('framenavigated', onNavigation);
    try {
      await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle2' }), page.keyboard.press('Enter')]);
      await page.waitForFunction(target => location.href === target, {}, target);
      await page.waitForSelector(input, { visible: true });
      assert(navigations <= 1, 'Enter navigated more than once');
    } finally { page.off('framenavigated', onNavigation); }
  }
  await query('invoice');
  const destinations = await page.$$eval(results + ' a', rows => rows.map(node => node.href));
  const index = destinations.findIndex(href => href !== page.url());
  assert(index >= 0, 'A distinct invoice destination is required for the mouse check');
  const target = destinations[index], links = await page.$$(results + ' a');
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle2' }), links[index].click()]);
  assert.equal(page.url(), target, 'Mouse selection did not open its link');
  console.log(`PASS GLOBAL-SEARCH-UI-001 /${surface}: 20 cycles, visible selection, wrap, edits, Escape, empty results, Enter and mouse`);
}
