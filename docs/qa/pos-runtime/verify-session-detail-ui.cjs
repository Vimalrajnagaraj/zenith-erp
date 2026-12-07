const path = require('node:path');

module.exports = async ({a, foreign, base, check, q, invoke, out}) => {
 const page = await a.c.newPage();
 const row = id => q(`SELECT * FROM pos_session WHERE session_id='${id}'`)[0];
 const fact = label => page.locator('.pos-session-facts > div').filter({has:page.locator('dt', {hasText:new RegExp(`^${label}$`)})}).locator('dd').innerText();
 const go = async (shell, id) => {
  await page.goto(`${base}/${shell}/zenith/pos/EditSession?sessionId=${id}`, {waitUntil:'networkidle'});
  await page.locator('.pos-session-summary').waitFor();
 };
 const submit = async (transition, form) => {
  await Promise.all([
   page.waitForResponse(r => r.request().method()==='POST' && new URL(r.url()).pathname.endsWith('/'+transition)),
   page.locator('#'+form).locator('[type=submit]').click(),
  ]);
  await page.waitForLoadState('networkidle');
 };
 try {
  for (const shell of ['apps','qapps']) {
   const session = await invoke('open', {terminalId:'POS_QA_A_TERM2',openingCash:'500'});
   await go(shell,session.sessionId);
   check(shell+' session has four summary cards',await page.locator('.pos-session-summary > .pos-session-card').count()===4);
   check(shell+' summary preserves cash and zero counts',await fact('Opening')==='₹500.00' && await fact('Sales')==='₹0.00' && await fact('Transactions')==='0');
   check(shell+' uncounted cash stays unknown',await fact('Closing Cash')==='—' && row(session.sessionId).closing_cash===null);
   const before=row(session.sessionId);
   for (const width of [390,768,1366,1920]) {
    await page.setViewportSize({width,height:1000});
    await page.evaluate(()=>new Promise(requestAnimationFrame));
    const layout=await page.locator('.pos-session-detail').evaluate(root=>{
     const inside=e=>{const r=e.getBoundingClientRect();return r.width>0 && r.left>=0 && r.right<=innerWidth+1;};
     const pairs=[...root.querySelectorAll('.pos-session-facts > div')];
     return {
      cardsFit:[...root.querySelectorAll('.pos-session-summary > .pos-session-card')].every(inside),
      labelsSeparate:pairs.every(e=>e.querySelector('dt').getBoundingClientRect().right+8<=e.querySelector('dd').getBoundingClientRect().left),
      valuesFit:pairs.every(e=>e.querySelector('dd').scrollWidth<=e.querySelector('dd').clientWidth+1),
      tablesFit:[...root.querySelectorAll('.pos-session-table')].every(inside),
      columns:getComputedStyle(root.querySelector('.pos-session-summary')).gridTemplateColumns.split(' ').length,
     };
    });
    check(`${shell} session layout at ${width}px`,layout.cardsFit && layout.labelsSeparate && layout.valuesFit && layout.tablesFit && layout.columns===(width<768?1:width<1400?2:4),layout);
    if(out && (width===390||width===1366))await page.screenshot({path:path.join(out,`session-${shell}-${width}.png`),fullPage:true});
   }
   check(shell+' viewing and resizing never changes session data',JSON.stringify(row(session.sessionId))===JSON.stringify(before));
   await page.setViewportSize({width:1366,height:900});
   await page.locator('.pos-session-action-buttons button:visible').filter({hasText:'New Transaction'}).click();
   await page.locator('#NewTxnForm [name=customerName]').fill('Synthetic session UI customer');
   await submit('createTransaction','NewTxnForm');
   await page.waitForURL(url=>url.pathname.endsWith('/EditTransaction') && url.searchParams.has('transactionId'));
   const transactionId=new URL(page.url()).searchParams.get('transactionId');
   check(shell+' New Transaction retains the session',!!transactionId && q(`SELECT session_id FROM pos_transaction WHERE transaction_id='${transactionId}'`)[0]?.session_id===session.sessionId);
   await invoke('void',{transactionId});
   await go(shell,session.sessionId);
   await page.locator('.pos-session-detail button:visible').filter({hasText:'Add Denomination'}).click();
   const denomination=page.locator('#AddDenomForm');
   if(shell==='apps')await denomination.locator('[name=denomination]').selectOption('100');
   else {await denomination.getByRole('combobox').click();await page.getByRole('option',{name:'₹100',exact:true}).click();}
   await denomination.locator('[name=denominationCount]').fill('2');
   await submit('saveDenomination','AddDenomForm');
   check(shell+' denomination count and amount remain correct',Number(q(`SELECT amount FROM cash_denomination WHERE session_id='${session.sessionId}' AND denomination=100 AND denomination_count=2`)[0]?.amount)===200);
   await page.locator('.pos-session-action-buttons button:visible').filter({hasText:'Close Session'}).click();
   await page.locator('#CloseSessionForm [name=closingCash]').fill('500');
   await submit('closeSession','CloseSessionForm');
   await page.locator('.pos-session-facts dd').filter({hasText:/^Closed$/}).waitFor();
   const closed=row(session.sessionId);
   check(shell+' cash reconciliation stays correct',closed.status_id==='PsClosed' && Number(closed.closing_cash)===500 && Number(closed.expected_cash)===500 && Number(closed.cash_difference)===0);
   check(shell+' closed summary shows a real zero difference',await fact('Status')==='Closed' && await fact('Difference')==='₹0.00');
   check(shell+' closed session hides open-session actions',await page.locator('.pos-session-action-buttons button:visible').filter({hasText:'New Transaction'}).count()===0 && await page.locator('.pos-session-action-buttons button:visible').filter({hasText:'Close Session'}).count()===0);
   const denied=await foreign.c.request.get(`${base}/${shell}/zenith/pos/EditSession?sessionId=${session.sessionId}`);
   check(shell+' foreign session access remains denied',denied.status()===403);
  }
 } finally {await page.close();}
};
