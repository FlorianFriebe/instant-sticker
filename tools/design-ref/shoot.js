// Clicks through the browser build along a flow file and saves screenshots. Usage: [PORT=8099] [OUT=dir] [DPR=2] node shoot.js flows/x.json
const { chromium } = require('playwright');
const fs = require('fs');
const plan = JSON.parse(fs.readFileSync(process.argv[2]));
const dpr = Number(process.env.DPR || 1);
fs.mkdirSync(''+(process.env.OUT||'/tmp/shots')+'', { recursive: true });
(async () => {
  const b = await chromium.launch();
  for (const flow of plan) {
    const vp = flow.vp || { width: 390, height: 795 };
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: dpr, hasTouch: false, reducedMotion: process.env.RM || 'reduce' });
    const p = await ctx.newPage();
    p.on('pageerror', e => console.log(flow.name, 'PAGEERR', e.message.slice(0, 200)));
    await p.goto('http://localhost:'+(process.env.PORT||8099)+'/' + (flow.q || ''));
    await p.waitForTimeout(flow.wait || 2500);
    const seen=new Set();
    for (const s of flow.steps || []) {
      try {
        if (s.click) { const l = s.exact === false ? p.getByText(s.click).filter({visible:true}).first() : p.getByText(s.click, { exact: true }).filter({visible:true}).first(); try { await l.click({ timeout: 2000 }); } catch (e) { await p.getByText(s.click, { exact: s.exact !== false }).last().click({ timeout: 2000, force: true }); } }
        if (s.label) { try { await p.getByLabel(s.label, { exact: true }).filter({visible:true}).first().click({ timeout: 2000 }); } catch (e) { await p.getByLabel(s.label, { exact: true }).last().click({ timeout: 2000, force: true }); } }
        if (s.xy) await p.mouse.click(s.xy[0], s.xy[1]);
        if (s.long) { await p.mouse.move(s.long[0], s.long[1]); await p.mouse.down(); await p.waitForTimeout(800); await p.mouse.up(); }
        if (s.drag) { await p.mouse.move(s.drag[0], s.drag[1]); await p.mouse.down(); await p.mouse.move(s.drag[2], s.drag[3], { steps: 12 }); await p.mouse.up(); }
        if (s.wheel) { await p.mouse.move(195, 450); await p.mouse.wheel(0, s.wheel); }
        if (s.type) await p.keyboard.type(s.type);
        if (s.wait) await p.waitForTimeout(s.wait);
        await p.evaluate(()=>{const h=[...document.querySelectorAll('div')].find(d=>getComputedStyle(d).borderBottomLeftRadius==='28px'&&getComputedStyle(d).position==='absolute'&&getComputedStyle(d).backgroundColor==='rgb(255, 97, 23)'); for(const e of document.querySelectorAll('div')){ if(e.scrollTop>0 && getComputedStyle(e).overflowY==='hidden') e.scrollTop=0; if(e.scrollLeft>0 && getComputedStyle(e).overflowX==='hidden' && e!==h?.parentElement) e.scrollLeft=0; } document.scrollingElement.scrollTop=0;
 if(!h) return; const fr=h.parentElement; const sl=fr.scrollLeft; if(sl>0){fr.scrollLeft=0; for(const c of fr.children){const m=(c.getAttribute('style')||'').match(/translateX\((-?[\d.]+)px\)/); if(m&&c!==h){c.style.transform='translateX('+(parseFloat(m[1])-sl)+'px)';}}}});
        if (s.shot) await p.screenshot({ path: (process.env.OUT||'/tmp/shots')+'/'+s.shot+'.png' });
        if (s.dump) { const t = await p.evaluate(() => [...document.querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label')).join(' | ')); const arr=t.split(' | '); const nw=arr.filter(x=>!seen.has(x)); arr.forEach(x=>seen.add(x)); console.log(flow.name,'LABELS', nw.join(' | ')); }
      } catch (e) { console.log(flow.name, 'STEPFAIL', JSON.stringify(s), e.message.split('\n')[0]); }
      await p.waitForTimeout(s.after ?? 700);
    }
    await ctx.close();
  }
  await b.close();
})();
