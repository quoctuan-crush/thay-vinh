// MT19937 seeded with a single unsigned word. Keep the old integer-seed
// sequence so a recorded experiment is reproducible after the migration.
export class Random {
  private words = new Uint32Array(624);
  private index = 624;
  constructor(seed: number) {
    const a = this.words;
    a[0] = 19650218;
    for (let i = 1; i < 624; i++)
      a[i] = Math.imul(1812433253, a[i - 1] ^ (a[i - 1] >>> 30)) + i;
    let i = 1;
    for (const [count, factor] of [
      [624, 1664525],
      [623, 1566083941],
    ]) {
      for (let j = 0; j < count; j++) {
        a[i] =
          (a[i] ^ Math.imul(a[i - 1] ^ (a[i - 1] >>> 30), factor)) +
          (count === 624 ? seed : -i);
        if (++i === 624) {
          a[0] = a[623];
          i = 1;
        }
      }
    }
    a[0] = 0x80000000;
  }
  private word() {
    const a = this.words;
    if (this.index === 624) {
      for (let i = 0; i < 624; i++) {
        const y = (a[i] & 0x80000000) | (a[(i + 1) % 624] & 0x7fffffff);
        a[i] = a[(i + 397) % 624] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0);
      }
      this.index = 0;
    }
    let y = a[this.index++];
    y ^= y >>> 11;
    y ^= (y << 7) & 0x9d2c5680;
    y ^= (y << 15) & 0xefc60000;
    return (y ^ (y >>> 18)) >>> 0;
  }
  random() {
    return (
      ((this.word() >>> 5) * 67108864 + (this.word() >>> 6)) / 9007199254740992
    );
  }
  below(n: number) {
    if (!Number.isInteger(n) || n <= 0 || n > 2 ** 32)
      throw new RangeError("Invalid random range");
    // Rejection sampling, including the extra high bit at 2^32.
    for (;;) {
      const value = this.word() >>> Math.clz32(n);
      if (n === 2 ** 32 ? !(this.word() >>> 31) : value < n) return value;
    }
  }
  pick<T>(items: T[]) {
    return items[this.below(items.length)];
  }
  shuffle<T>(items: T[]) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = this.below(i + 1);
      [items[i], items[j]] = [items[j], items[i]];
    }
  }
}
