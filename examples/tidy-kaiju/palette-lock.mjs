// Maps the kit's built-in default colours onto this concept's palette so no scene carries a stray hex.
import { Scene } from '../../scripts/lib/kit.mjs';
export function lockPalette(P) {
  if (Scene.prototype.__locked) return;
  const map = { '#3b2a25': P.ink, '#f2c14e': P.gold_shade, '#f6eedd': P.paper };
  const orig = Scene.prototype.toJSON;
  Scene.prototype.toJSON = function () {
    let t = JSON.stringify(orig.call(this));
    for (const [a, b] of Object.entries(map)) t = t.split(a).join(b);
    return JSON.parse(t);
  };
  Scene.prototype.__locked = true;
}
