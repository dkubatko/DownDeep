// The real save file, off the browser: the simulations buy, learn and unlock through the very code the game uses.
const box = new Map(); globalThis.localStorage ??= { getItem: k => box.has(k) ? box.get(k) : null, setItem: (k, v) => box.set(k, String(v)), removeItem: k => box.delete(k) };
globalThis.location ??= { hash: '', origin: 'x', pathname: '/', search: '', replace() {} }; globalThis.history ??= { replaceState() {} }; globalThis.document ??= { documentElement: { dataset: {} } };
export default await import('../public/js/save.js');
