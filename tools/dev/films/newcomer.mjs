/* the first minutes, the way somebody plays who has never seen the game: reads at a human pace, taps what offers itself, levels up when there is silver.
   SECONDS=90 how long, EVERY=3 a picture every so many seconds, FROM=0 the first picture only after so many */
export default async ({ page, say, shot }) => {
  const until = +(say.SECONDS || 90),
    every = +(say.EVERY || 3),
    from = +(say.FROM || 0),
    began = Date.now(),
    now = () => (Date.now() - began) / 1000,
    told = [];
  let next = from,
    read = 0;
  while (now() < until) {
    if (now() >= next) {
      next += every;
      await shot();
      told.push(
        await page.evaluate(
          s =>
            `${s} s  stage ${LF.app.S.stage}, ${LF.tale.on ? 'scene' : LF.app.phase}${LF.sail.phase ? ', map ' + LF.sail.phase : ''}`,
          now().toFixed(0),
        ),
      );
    }
    // one thing at a time, and never faster than a person
    const did = await page.evaluate(read => {
      const $ = q => document.querySelector(q),
        seen = e => e && !e.hidden && !e.disabled && e.offsetParent !== null;
      if (LF.tale.on) {
        if (read < 5) return 'reading';
        $('#tale').click();
        return 'read';
      }
      if (!$('#sheet').hidden) {
        const b = $('#sheet .btn.big') || $('#sheet .btn') || $('#sheet .close') || $('#sheet .burn');
        if (read < 6) return 'reading';
        b.click();
        return 'read';
      }
      if (seen($('#rivergo'))) {
        if (read < 3) return 'reading';
        $('#rivergo').click();
        return 'sailed';
      }
      if (LF.app.placing) {
        if (document.querySelector('.token:not(.sea)') && !Object.keys(LF.app.S.board).length)
          return read < 4 ? 'reading' : 'place';
        if (read >= 4) {
          $('#go').click();
          return 'set out';
        }
        return 'reading';
      }
      const all = $('#strip .every');
      if (seen(all) && Math.random() < 0.3) {
        all.click();
        return 'raised';
      }
      return '';
    }, read);
    if (did === 'place') {
      // she is tapped, and then the square in the middle of the front row
      await page.tap('.token');
      const at = await page.evaluate(() => [LF.road.xAt(0, 2 + 0.38), LF.road.yAt(2 + 0.38)]);
      await page.touchscreen.tap(...at);
    }
    read = did === 'reading' ? read + 1 : 0;
    await page.waitForTimeout(400);
  }
  console.log(told.join('\n'));
};
