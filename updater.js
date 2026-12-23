// Updates only the game page (about 1 MB), never the shell. Progress lives elsewhere and is not touched.
// A page is used only if it is signed with the author's key and is newer than the one inside the app.
const fs = require('fs'), path = require('path'), crypto = require('crypto');

module.exports = ({ dir, builtIn, feed, key, fetch }) => {
  const at = (n) => path.join(dir, n);
  const read = (n) => { try { return fs.readFileSync(at(n)); } catch { return null; } };
  const drop = (n) => { try { fs.unlinkSync(at(n)); } catch { /* already gone */ } };
  const pub = crypto.createPublicKey({ key: Buffer.from(key, 'base64'), format: 'der', type: 'spki' });
  const signed = (v, sig, page) => {
    try { return crypto.verify('sha256', Buffer.concat([Buffer.from(v + '\n'), page]), pub, Buffer.from(sig, 'base64')); } catch { return false; }
  };
  const info = (buf) => {
    try { const d = JSON.parse(buf); return Number.isSafeInteger(d.version) && typeof d.sig === 'string' ? d : null; } catch { return null; }
  };
  const tries = () => { const [v, n] = String(read('tries') || '').split(':').map(Number); return { v, n: n || 0 }; };

  return {
    // The page to show now: the downloaded one, or null for the one inside the app.
    page() {
      const d = info(read('latest.json')), page = read('index.html');
      if (!d || !page || d.version <= builtIn || !signed(d.version, d.sig, page)) return null;
      const t = tries(), n = t.v === d.version ? t.n : 0;
      if (n >= 2) return null; // it failed to start twice: stay on the built-in page until a newer one
      fs.writeFileSync(at('tries'), d.version + ':' + (n + 1));
      return { version: d.version, page };
    },
    started() { drop('tries'); },
    // Looks for a newer page; it is used from the next launch.
    async check() {
      if (!feed) return 'off';
      const get = async (n, max) => {
        const r = await fetch(feed + n, { cache: 'no-store' });
        if (!r.ok) throw new Error(n + ' ' + r.status);
        const b = Buffer.from(await r.arrayBuffer());
        if (b.length > max) throw new Error(n + ' is too large');
        return b;
      };
      const raw = await get('latest.json', 4096), d = info(raw), have = info(read('latest.json'));
      if (!d || d.version <= Math.max(builtIn, have ? have.version : 0)) return 'none';
      const page = await get('index.html', 20e6);
      if (!signed(d.version, d.sig, page)) return 'bad signature';
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(at('new'), page);
      drop('latest.json'); // a half-finished swap leaves no valid pair, so the built-in page is used
      fs.renameSync(at('new'), at('index.html'));
      fs.writeFileSync(at('latest.json'), raw);
      return 'ready ' + d.version;
    },
  };
};
