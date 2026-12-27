/* book.js: Kraka's book in the Saga tab, once Brightholt burns. It holds the last thirty returns, a page with a star on it stays for good, and any page can leave as a picture. */
(() => {
  const LF = globalThis.LF,
    G = LF.game,
    U = LF.ui,
    { $, ico } = U,
    W = LF.home.book,
    bare = t =>
      String(t)
        .replace(/<br>/g, ' ')
        .replace(/<[^>]+>/g, '');
  const day = at => new Date(at).toLocaleDateString('en-US', { day: 'numeric', month: 'long' }),
    stop = n => `${LF.cairn(n || 1).hall.marker} ${U.cairnIn(n || 1)}`;
  /* words on a canvas, broken into lines that fit */
  const wrap = (c, text, w) => {
    const out = [];
    let l = '';
    for (const word of text.split(' ')) {
      const t = l ? l + ' ' + word : word;
      if (l && c.measureText(t).width > w) {
        out.push(l);
        l = word;
      } else l = t;
    }
    if (l) out.push(l);
    return out;
  };
  const load = src =>
    new Promise(ok => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => ok(null);
      i.src = src;
    });
  /* one page as a picture, 1080 by 1350: Kraka by the fire, what she wrote, and who counted */
  async function drawPage(l) {
    const cv = document.createElement('canvas'),
      c = cv.getContext('2d'),
      w = (cv.width = 1080),
      h = (cv.height = 1350),
      art = await load('assets/scenes/kraka.webp');
    await document.fonts?.ready;
    let g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#1b1024');
    g.addColorStop(1, '#45203a');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    const top = 560;
    if (art) {
      const k = Math.max(w / art.width, top / art.height),
        sw = w / k,
        sh = top / k;
      c.drawImage(art, (art.width - sw) * 0.7, (art.height - sh) * 0.06, sw, sh, 0, 0, w, top);
      g = c.createLinearGradient(0, top - 230, 0, top + 2);
      g.addColorStop(0, 'rgba(38,20,44,0)');
      g.addColorStop(1, '#2a1732');
      c.fillStyle = g;
      c.fillRect(0, top - 230, w, 234);
    }
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    c.shadowColor = 'rgba(20,6,24,.8)';
    c.shadowBlur = 16;
    c.fillStyle = '#fff6e4';
    c.font = '900 92px Grenze, serif';
    c.fillText('Longfire', 74, 150);
    c.fillStyle = '#ffd98f';
    c.font = '600 40px Grenze, serif';
    c.fillText(`${LF.cairn(l.n || 1).place.name}, ${stop(l.n)}`, 78, 204);
    c.shadowBlur = 0;
    const text = bare(l.text);
    let size = 56,
      lines;
    const room = h - top - 200;
    do {
      c.font = `500 ${size}px Grenze, serif`;
      lines = wrap(c, text, w - 156);
      size -= 2;
    } while (lines.length * size * 1.24 > room && size > 26);
    const lh = (size + 2) * 1.24;
    let y = top + 40 + Math.max(0, (room - lines.length * lh) / 2) + size;
    c.fillStyle = '#f7ebd7';
    for (const s of lines) {
      c.fillText(s, 78, y);
      y += lh;
    }
    c.fillStyle = '#ebc06e';
    c.fillRect(78, h - 128, w - 156, 2);
    c.font = 'italic 600 38px Grenze, serif';
    c.fillText(W.foot, 78, h - 74);
    c.strokeStyle = 'rgba(235,192,110,.75)';
    c.lineWidth = 4;
    c.strokeRect(24, 24, w - 48, h - 48);
    return cv;
  }
  Object.assign(U, {
    starred: (S, l) => S.stars.some(x => x.at === l.at && x.text === l.text),
    star(S, l) {
      const on = this.starred(S, l);
      if (on) S.stars = S.stars.filter(x => x.at !== l.at || x.text !== l.text);
      else S.stars.unshift({ ...l });
      LF.audio.play(on ? 'tap' : 'level');
      this.kraka(on ? W.unstarred : W.starred, { now: true });
      LF.app.changed();
      this.build();
    },
    /* the pages, as the top of the Saga tab */
    book(S) {
      if (S.doors.book === 1) S.doors.book = 2;
      const only = this.onlyStars,
        list = (this.pages = only ? S.stars : S.log),
        n = this.allPages ? list.length : 8;
      return `<div class="seg wide" role="group" aria-label="Which pages"><button data-pages="" aria-pressed="${!only}">All pages</button><button data-pages="1" aria-pressed="${!!only}">${ico('star')}Starred ${S.stars.length || ''}</button></div>${
        list.length
          ? list
              .slice(0, n)
              .map(
                (l, i) =>
                  `<article class="page ${l.kind || ''}"><p>${l.text}</p><footer><small class="grow">${day(l.at)}, ${stop(l.n)}</small><button data-share="${i}" aria-label="Make a picture of this page">${ico('share')}</button><button data-star="${i}" aria-pressed="${this.starred(S, l)}" aria-label="Star this page">${ico('star')}</button></footer></article>`,
              )
              .join('')
          : `<p class="dim" style="margin:10px 0">${only ? W.empty : 'Nothing yet. She’s sharpening a quill.'}</p>`
      }${list.length > n ? `<button class="btn dark" id="allpages" style="width:100%;margin-top:8px">All ${list.length} pages</button>` : ''}`;
    },
    bookHands(p, S) {
      for (const b of p.querySelectorAll('[data-pages]'))
        b.onclick = () => {
          LF.audio.play('tap');
          this.onlyStars = !!b.dataset.pages;
          this.allPages = false;
          this.build(true);
        };
      for (const b of p.querySelectorAll('[data-star]')) b.onclick = () => this.star(S, this.pages[+b.dataset.star]);
      for (const b of p.querySelectorAll('[data-share]'))
        b.onclick = () => this.sharePage(this.pages[+b.dataset.share]);
      const a = $('#allpages');
      if (a)
        a.onclick = () => {
          this.allPages = true;
          this.build();
        };
    },
    async sharePage(l) {
      LF.audio.play('tap');
      const cv = await drawPage(l),
        d = this.sheet(
          `<button class="close" aria-label="Close">×</button><div class="pad shown"><h2>A page from the book</h2><img alt="${bare(l.text).replace(/"/g, '')}"><p class="dim small">${W.share}</p><div class="row" style="margin-top:10px"></div></div>`,
        ),
        name = 'longfire-page.png',
        url = cv.toDataURL('image/png');
      d.querySelector('img').src = url;
      LF.services.track('page_picture');
      const row = d.querySelector('.row'),
        save = this.el(`<a class="btn dark grow" download="${name}" href="${url}">Save the picture</a>`),
        blob = await new Promise(ok => cv.toBlob(ok, 'image/png'));
      if (await LF.services.canShare(blob, name)) {
        const b = this.el('<button class="btn grow">Share</button>');
        b.onclick = () => LF.services.share(blob, name);
        row.append(b);
      }
      row.append(save);
    },
  });
})();
