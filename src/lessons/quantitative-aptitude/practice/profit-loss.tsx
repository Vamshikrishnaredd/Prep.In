"use client";

import { LevelDrill } from "@/components/viz/level-drill";
import { gcd, near, num, opts, pct, pick, ri, rs, shuffle, textOpts, type Template } from "@/lib/practice";

/** "12.5% profit", "4% loss" or "No profit, no loss". */
function result(p: number): string {
  if (Math.abs(p) < 1e-9) return "No profit, no loss";
  return p > 0 ? `${pct(p)} profit` : `${pct(-p)} loss`;
}

/** The same, for an amount in rupees. */
function money(v: number): string {
  if (Math.abs(v) < 1e-9) return "No profit, no loss";
  return v > 0 ? `Profit of ${rs(v)}` : `Loss of ${rs(-v)}`;
}

/** "a" or "an" before a number as it is read out: "an 8% profit", "a 10% loss". */
const an = (p: number) => (/^(8|11(?!\d)|18(?!\d))/.test(num(Math.abs(p))) ? "an" : "a");

/** True when a percent is a whole number of quarters, so it prints exactly. */
const tidy = (p: number) => near(p * 4, Math.round(p * 4));

export const bank: Template[] = [
  /* ---------------------------------------------------------------- Easy */
  {
    id: "profit-percent",
    level: 1,
    skill: "Profit percent",
    make: (rng) => {
      const p = pick(rng, [5, 10, 12, 15, 20, 25, 30, 40]);
      const cp = 100 * ri(rng, 2, 25);
      const sp = (cp * (100 + p)) / 100;
      const item = pick(rng, ["chair", "fan", "watch", "school bag", "mixer", "table"]);
      return {
        prompt: `A shopkeeper buys a ${item} for ${rs(cp)} and sells it for ${rs(sp)}. What is the profit percent?`,
        ...opts(rng, p, [((sp - cp) / sp) * 100, sp - cp, p + 5, p - 5, p + 10, p * 2], pct),
        solution: `Profit = ${num(sp)} − ${num(cp)} = ${rs(sp - cp)}.\nProfit % = ${num(sp - cp)} ÷ ${num(cp)} × 100 = ${num(p)}%.`,
        shortcut: `Always divide by the cost price, never by the selling price.`,
        check: near(cp + (cp * p) / 100, sp),
      };
    },
  },
  {
    id: "selling-price",
    level: 1,
    skill: "Selling price from cost and gain",
    make: (rng) => {
      const p = pick(rng, [5, 8, 10, 12, 15, 20, 25, 30]);
      const cp = 100 * ri(rng, 3, 40);
      const gain = rng() < 0.6;
      const sp = (cp * (gain ? 100 + p : 100 - p)) / 100;
      const other = (cp * (gain ? 100 - p : 100 + p)) / 100;
      return {
        prompt: `An article costs ${rs(cp)}. It is sold at a ${gain ? "profit" : "loss"} of ${p}%. What is the selling price?`,
        ...opts(rng, sp, [other, gain ? cp + p : cp - p, (cp * p) / 100, sp + 50, sp - 50, sp + 100], rs),
        solution: `${num(p)}% of ${rs(cp)} = ${rs((cp * p) / 100)}.\n${gain ? "Add" : "Subtract"} it: ${num(cp)} ${gain ? "+" : "−"} ${num((cp * p) / 100)} = ${rs(sp)}.`,
        shortcut: `Multiply once: ${num(cp)} × ${num(gain ? 1 + p / 100 : 1 - p / 100)} = ${num(sp)}.`,
        check: near((Math.abs(sp - cp) / cp) * 100, p) && sp > cp === gain,
      };
    },
  },
  {
    id: "cost-from-loss",
    level: 1,
    skill: "Cost price from a loss",
    make: (rng) => {
      const l = pick(rng, [5, 10, 15, 20, 25, 40]);
      const cp = 100 * ri(rng, 3, 30);
      const sp = (cp * (100 - l)) / 100;
      return {
        prompt: `By selling a bicycle for ${rs(sp)}, a dealer loses ${l}%. What did the bicycle cost the dealer?`,
        ...opts(rng, cp, [(sp * (100 + l)) / 100, sp + l, sp + (cp * l) / 100 / 2, cp + 100, cp - 100, cp + 200], rs),
        solution: `A loss of ${num(l)}% means the selling price is ${num(100 - l)}% of the cost.\nCost = ${num(sp)} × 100 ÷ ${num(100 - l)} = ${rs(cp)}.`,
        shortcut: `Do not add ${num(l)}% to the selling price: the ${num(l)}% is on the cost.`,
        check: near(cp - (cp * l) / 100, sp),
      };
    },
  },
  {
    id: "single-discount",
    level: 1,
    skill: "Price after a discount",
    make: (rng) => {
      const d = pick(rng, [5, 10, 12, 15, 20, 25, 30, 40]);
      const mp = 100 * ri(rng, 4, 45);
      const sp = (mp * (100 - d)) / 100;
      const item = pick(rng, ["shirt", "kurta", "pair of shoes", "suitcase", "jacket"]);
      return {
        prompt: `A ${item} marked ${rs(mp)} is sold at a discount of ${d}%. How much does the buyer pay?`,
        ...opts(rng, sp, [(mp * d) / 100, mp - d, (mp * (100 + d)) / 100, sp + 50, sp - 50, sp + 100], rs),
        solution: `Discount = ${num(d)}% of ${num(mp)} = ${rs((mp * d) / 100)}.\nPrice paid = ${num(mp)} − ${num((mp * d) / 100)} = ${rs(sp)}.`,
        shortcut: `Price paid = ${num(100 - d)}% of the marked price.`,
        check: near(((mp - sp) / mp) * 100, d),
      };
    },
  },
  {
    id: "loss-percent",
    level: 1,
    skill: "Loss percent",
    make: (rng) => {
      const l = pick(rng, [5, 8, 10, 12, 15, 20, 25]);
      const cp = 100 * ri(rng, 3, 30);
      const sp = (cp * (100 - l)) / 100;
      return {
        prompt: `A radio bought for ${rs(cp)} is sold for ${rs(sp)}. What is the loss percent?`,
        ...opts(rng, l, [((cp - sp) / sp) * 100, cp - sp, l + 5, l - 5, l + 10, 100 - l], pct),
        solution: `Loss = ${num(cp)} − ${num(sp)} = ${rs(cp - sp)}.\nLoss % = ${num(cp - sp)} ÷ ${num(cp)} × 100 = ${num(l)}%.`,
        shortcut: `The base is the cost price, ${rs(cp)}.`,
        check: near(cp * (1 - l / 100), sp),
      };
    },
  },
  {
    id: "discount-percent",
    level: 1,
    skill: "Discount percent",
    make: (rng) => {
      const d = pick(rng, [5, 10, 12, 15, 20, 25, 30, 35]);
      const mp = 100 * ri(rng, 4, 40);
      const sp = (mp * (100 - d)) / 100;
      return {
        prompt: `The marked price of a cooker is ${rs(mp)} and it is sold for ${rs(sp)}. What is the discount percent?`,
        ...opts(rng, d, [((mp - sp) / sp) * 100, mp - sp, d + 5, d - 5, d + 10, 100 - d], pct),
        solution: `Discount = ${num(mp)} − ${num(sp)} = ${rs(mp - sp)}.\nDiscount % = ${num(mp - sp)} ÷ ${num(mp)} × 100 = ${num(d)}%.`,
        shortcut: `Discount is always measured on the marked price.`,
        check: near(mp * (1 - d / 100), sp),
      };
    },
  },

  /* -------------------------------------------------------------- Medium */
  {
    id: "articles-equal",
    level: 2,
    skill: "Cost of x equals selling price of y",
    make: (rng) => {
      const [x, y] = pick(rng, [[12, 10], [10, 8], [15, 12], [25, 20], [18, 15], [11, 10], [21, 20], [6, 5], [5, 4], [16, 10], [8, 10], [15, 20], [9, 10], [16, 20], [4, 5], [12, 16], [20, 25], [18, 20]] as const);
      const item = pick(rng, ["pens", "bulbs", "notebooks", "oranges", "toys"]);
      const p = ((x - y) / y) * 100;
      const onX = ((x - y) / x) * 100;
      return {
        prompt: `The cost price of ${x} ${item} is equal to the selling price of ${y} ${item}. What is the profit or loss percent?`,
        ...textOpts(rng, result(p), [result(tidy(onX) ? onX : p + 5), result(-p), result(Math.abs(x - y) * (p > 0 ? 1 : -1)), result(p + (p > 0 ? 5 : -5)), result(p * 2), result(p / 2)].filter((s) => !/\.\d{3}/.test(s))),
        solution: `Let each ${item.slice(0, -1)} cost ₹1. Then ${num(y)} of them sell for ₹${num(x)}.\nThose ${num(y)} cost ₹${num(y)}, so the ${p > 0 ? "profit" : "loss"} is ₹${Math.abs(x - y)}.\n${Math.abs(x - y)} ÷ ${num(y)} × 100 = ${pct(Math.abs(p))}, so it is ${an(p)} ${result(p)}.`,
        shortcut: `(number bought for the cost − number sold) ÷ (number sold) × 100.`,
        check: near(y * (1 + p / 100), x),
      };
    },
  },
  {
    id: "two-discounts",
    level: 2,
    skill: "Two discounts as one",
    make: (rng) => {
      const a = pick(rng, [10, 15, 20, 25, 30, 40]);
      const b = pick(rng, [5, 10, 15, 20]);
      const single = a + b - (a * b) / 100;
      return {
        prompt: `A store gives two discounts, one after the other: ${a}% and then ${b}%. Which single discount is the same as these two?`,
        ...opts(rng, single, [a + b, a + b + (a * b) / 100, (a + b) / 2, (a * b) / 100, single - 5, single + 2], pct),
        solution: `Take the price as ₹100. After ${num(a)}% off it is ₹${num(100 - a)}.\n${num(b)}% of ${num(100 - a)} = ${num(((100 - a) * b) / 100)}.\nFinal price = ${num(100 - a)} − ${num(((100 - a) * b) / 100)} = ${num(100 - single)}, so the discount is ${pct(single)}.`,
        shortcut: `a + b − ab ÷ 100.`,
        check: near(100 * (1 - a / 100) * (1 - b / 100), 100 - single),
      };
    },
  },
  {
    id: "markup-discount",
    level: 2,
    skill: "Mark up, then discount",
    make: (rng) => {
      for (;;) {
        const m = pick(rng, [20, 25, 30, 40, 50, 60, 80]);
        const d = pick(rng, [10, 15, 20, 25, 30, 40]);
        const net = m - d - (m * d) / 100;
        if (!tidy(net) || net === 0) continue;
        return {
          prompt: `A trader marks goods ${m}% above the cost price and then gives a ${d}% discount. What is the profit or loss percent?`,
          ...textOpts(rng, result(net), [result(m - d), result(-net), result(m - d + (m * d) / 100), result(net + 5), result(net - 5), result(net + 10), result(net - 10)].filter((s) => !/\.\d{3}/.test(s))),
          solution: `Let the cost be ₹100. Marked price = ₹${num(100 + m)}.\nDiscount = ${num(d)}% of ${num(100 + m)} = ${num(((100 + m) * d) / 100)}.\nSelling price = ${num(100 + m)} − ${num(((100 + m) * d) / 100)} = ${num(100 + net)}, so it is ${an(net)} ${result(net)}.`,
          shortcut: `Net % = m − d − md ÷ 100.`,
          check: near((100 + m) * (1 - d / 100), 100 + net),
        };
      }
    },
  },
  {
    id: "same-price-two",
    level: 2,
    skill: "Two articles at the same price",
    make: (rng) => {
      const [x, unitS, cpUp, cpDown] = pick(rng, [[10, 99, 90, 110], [20, 24, 20, 30], [25, 15, 12, 20]] as const);
      const k = x === 10 ? ri(rng, 5, 40) : x === 20 ? 5 * ri(rng, 4, 50) : 10 * ri(rng, 4, 40);
      const S = unitS * k;
      const c1 = cpUp * k;
      const c2 = cpDown * k;
      const v = 2 * S - c1 - c2;
      const loss = -v;
      const item = pick(rng, ["chairs", "phones", "cycles", "watches"]);
      return {
        prompt: `A man sells two ${item} for ${rs(S)} each. On one he gains ${x}% and on the other he loses ${x}%. What is his overall profit or loss?`,
        ...textOpts(rng, money(v), ["No profit, no loss", money(loss), money((-2 * S * x * x) / 10000), money(-2 * loss), money((2 * S * x * x) / 10000), money(-loss - k)].filter((s) => !/\.\d{3}/.test(s))),
        solution: `Cost of the first = ${num(S)} × 100 ÷ ${num(100 + x)} = ${rs(c1)}.\nCost of the second = ${num(S)} × 100 ÷ ${num(100 - x)} = ${rs(c2)}.\nTotal cost = ${num(c1)} + ${num(c2)} = ${rs(c1 + c2)}, total sale = 2 × ${num(S)} = ${rs(2 * S)}.\nSo it is a ${money(v).toLowerCase()}.`,
        shortcut: `Same selling price, same gain and loss percent: always a loss of x² ÷ 100 percent on the total cost.`,
        check: near(((c1 + c2 - 2 * S) / (c1 + c2)) * 100, (x * x) / 100) && v < 0,
      };
    },
  },
  {
    id: "false-weight",
    level: 2,
    skill: "False weight",
    make: (rng) => {
      const g = pick(rng, [800, 625, 640, 750, 900, 950, 875, 960]);
      const item = pick(rng, ["rice", "sugar", "dal", "wheat", "salt"]);
      const exact = ((1000 - g) / g) * 100;
      const p = Math.round(exact * 100) / 100;
      const eq = near(exact, p) ? "=" : "≈";
      return {
        prompt: `A dealer claims to sell ${item} at cost price, but gives only ${g} g for every 1 kg. What is the profit percent?`,
        ...opts(rng, p, [(1000 - g) / 10, ((1000 - g) / (2000 - g)) * 100, p + 5, p - 2, p * 2, p + 10].map((v) => Math.round(v * 100) / 100), pct),
        solution: `He is paid for 1,000 g but gives ${num(g)} g.\nGain = 1,000 − ${num(g)} = ${num(1000 - g)} g on goods that cost him ${num(g)} g.\nProfit % = ${num(1000 - g)} ÷ ${num(g)} × 100 ${eq} ${pct(p)}.`,
        shortcut: `Divide the short weight by what he actually gave, not by 1,000.`,
        check: near((g * (100 + p)) / 100, 1000, 1e-4),
      };
    },
  },
  {
    id: "rate-buy-sell",
    level: 2,
    skill: "Bought at one rate, sold at another",
    make: (rng) => {
      for (;;) {
        const a = ri(rng, 3, 12);
        const b = ri(rng, 3, 12);
        const c = ri(rng, 3, 12);
        const d = ri(rng, 3, 12);
        if (a === c || gcd(a, b) !== 1 || gcd(c, d) !== 1) continue;
        const p = ((d * a) / (c * b) - 1) * 100;
        if (!tidy(p) || p === 0 || Math.abs(p) > 80) continue;
        const item = pick(rng, ["lemons", "bananas", "toffees", "pencils", "eggs"]);
        const onSp = (p / (100 + p)) * 100;
        return {
          prompt: `A vendor buys ${item} at ${a} for ₹${b} and sells them at ${c} for ₹${d}. What is the profit or loss percent?`,
          ...textOpts(rng, result(p), [result(tidy(onSp) ? onSp : p + 4), result(-p), result(((d - b) / b) * 100), result(p + 5), result(p - 5), result(p * 2), result(p / 2)].filter((s) => !/\.\d{3}/.test(s))),
          solution: `Take ${num(a * c)} ${item}.\nCost = ${num(a * c)} ÷ ${num(a)} × ${num(b)} = ₹${num(c * b)}.\nSale = ${num(a * c)} ÷ ${num(c)} × ${num(d)} = ₹${num(a * d)}.\n${p > 0 ? "Profit" : "Loss"} % = ${Math.abs(a * d - c * b)} ÷ ${num(c * b)} × 100 = ${pct(Math.abs(p))}, so it is ${an(p)} ${result(p)}.`,
          shortcut: `Cross-multiply: cost ${num(c)} × ${num(b)} against sale ${num(a)} × ${num(d)}, for ${num(a)} × ${num(c)} pieces.`,
          check: near((b / a) * (1 + p / 100), d / c),
        };
      }
    },
  },
  {
    id: "marked-for-profit",
    level: 2,
    skill: "Marked price for a wanted profit",
    make: (rng) => {
      for (;;) {
        const d = pick(rng, [10, 20, 25, 40]);
        const g = pick(rng, [8, 12, 17, 20, 26, 35, 44, 50]);
        const cp = 50 * ri(rng, 6, 60);
        const mp = (cp * (100 + g)) / (100 - d);
        if (!Number.isInteger(mp)) continue;
        return {
          prompt: `An article costs ${rs(cp)}. What price should be marked on it so that after a ${d}% discount there is still ${an(g)} ${g}% profit?`,
          ...opts(rng, mp, [(cp * (100 + g + d)) / 100, (cp * (100 + g)) / 100, (cp * (100 + g) * (100 + d)) / 10000, mp + 50, mp - 50, mp + 100], rs),
          solution: `Selling price = ${num(cp)} × ${num(100 + g)} ÷ 100 = ${rs((cp * (100 + g)) / 100)}.\nThis is ${num(100 - d)}% of the marked price.\nMarked price = ${num((cp * (100 + g)) / 100)} × 100 ÷ ${num(100 - d)} = ${rs(mp)}.`,
          shortcut: `Marked price = cost × (100 + profit) ÷ (100 − discount).`,
          check: near(((mp * (100 - d)) / 100 - cp) / cp, g / 100),
        };
      }
    },
  },

  /* ---------------------------------------------------------------- Hard */
  {
    id: "extra-rupees",
    level: 3,
    skill: "A few rupees more turn loss into gain",
    make: (rng) => {
      const l = pick(rng, [4, 5, 6, 8, 10, 12, 15]);
      const g = pick(rng, [4, 5, 6, 8, 10, 12, 15]);
      const cp = 100 * ri(rng, 3, 40);
      const x = (cp * (l + g)) / 100;
      return {
        prompt: `A shopkeeper sells a toy at ${an(l)} ${l}% loss. If it had been sold for ${rs(x)} more, there would have been ${an(g)} ${g}% profit. What is the cost price?`,
        ...opts(rng, cp, [(x * 100) / Math.max(1, Math.abs(g - l)), (x * 100) / g, (x * 100) / l, cp + 100, cp - 100, cp + 200], rs),
        solution: `Loss price is ${num(100 - l)}% of the cost and profit price is ${num(100 + g)}% of the cost.\nThe gap is ${num(l)} + ${num(g)} = ${num(l + g)}% of the cost, and it equals ${rs(x)}.\nCost = ${num(x)} × 100 ÷ ${num(l + g)} = ${rs(cp)}.`,
        shortcut: `Going from loss to gain, ADD the two percents.`,
        check: near(cp * (1 - l / 100) + x, cp * (1 + g / 100)),
      };
    },
  },
  {
    id: "free-items",
    level: 3,
    skill: "Mark-up with free items",
    make: (rng) => {
      for (;;) {
        const [x, y] = pick(rng, [[3, 1], [4, 1], [2, 1], [5, 1], [6, 2], [7, 3], [9, 1], [8, 2], [3, 2]] as const);
        const m = pick(rng, [20, 25, 30, 40, 50, 60, 75, 80, 100]);
        const net = ((100 + m) * x) / (x + y) - 100;
        if (!tidy(net) || Math.abs(net) < 1e-9) continue;
        const disc = (y / (x + y)) * 100;
        return {
          prompt: `A shop marks every soap ${m}% above cost and offers "buy ${x}, get ${y} free". What is the shop's profit or loss percent?`,
          ...textOpts(rng, result(net), [result(m - (y / x) * 100), result(m - disc), result(-net), result(net + 5), result(net - 5), result(m), result(net + 10)].filter((s) => !/\.\d{3}/.test(s))),
          solution: `Let one soap cost ₹100 and be marked ₹${num(100 + m)}.\nThe shop gives ${num(x + y)} soaps, which cost ₹${num(100 * (x + y))}, and is paid for ${num(x)}: ${num(x)} × ${num(100 + m)} = ${num(x * (100 + m))}.\n${net > 0 ? "Profit" : "Loss"} % = ${Math.abs(x * (100 + m) - 100 * (x + y))} ÷ ${num(100 * (x + y))} × 100 = ${pct(Math.abs(net))}, so it is ${an(net)} ${result(net)}.`,
          shortcut: `The free items are a discount of ${num(y)} ÷ ${num(x + y)}. Then use net % = m − d − md ÷ 100.`,
          check: near((100 * (x + y) * (100 + net)) / 100, x * (100 + m)),
        };
      }
    },
  },
  {
    id: "cheat-both-ways",
    level: 3,
    skill: "Cheating while buying and selling",
    make: (rng) => {
      for (;;) {
        const b = pick(rng, [5, 8, 10, 12, 14, 15, 17, 20, 25]);
        const s = pick(rng, [4, 5, 8, 10, 12, 20, 25, 36, 37.5]);
        const p = ((100 + b) / (100 - s) - 1) * 100;
        if (!tidy(p)) continue;
        const got = 1000 + 10 * b;
        const give = 1000 - 10 * s;
        return {
          prompt: `While buying, a trader uses a false weight and gets ${num(got)} g for the price of 1 kg. While selling, the trader gives only ${num(give)} g for the price of 1 kg. The price per kg is the same both times. What is the profit percent?`,
          ...opts(rng, p, [b + s, b + s + (b * s) / 100, s, (s / (100 - s)) * 100 + b, p + 5, p - 2.5], pct),
          solution: `Let the price be ₹1 per gram. He pays ₹1,000 and receives ${num(got)} g.\nSelling ${num(give)} g brings ₹1000, so ${num(got)} g brings ${num(got)} × 1,000 ÷ ${num(give)} = ₹${num((got * 1000) / give)}.\nProfit = ${num((got * 1000) / give)} − 1,000 = ₹${num((got * 1000) / give - 1000)}, and on ₹1,000 that is ${pct(p)}.`,
          shortcut: `Multiply the two gains: (${num(got)} ÷ ${num(give)}) − 1.`,
          check: near((give * (100 + p)) / 100, got),
        };
      }
    },
  },
  {
    id: "chain-sale",
    level: 3,
    skill: "Sold along a chain",
    make: (rng) => {
      for (;;) {
        const p = pick(rng, [10, 20, 25, 30, 40, 50]);
        const q = pick(rng, [10, 20, 25, 30, 40]);
        const lossSecond = rng() < 0.4;
        const A = 100 * ri(rng, 4, 40);
        const B = (A * (100 + p)) / 100;
        const C = (B * (lossSecond ? 100 - q : 100 + q)) / 100;
        if (!Number.isInteger(C) || C === A) continue;
        const net = lossSecond ? p - q - (p * q) / 100 : p + q + (p * q) / 100;
        const added = lossSecond ? p - q : p + q;
        const [n1, n2, n3] = shuffle(rng, ["Ravi", "Meena", "Suresh", "Fatima", "Gopal", "Anita"]);
        return {
          prompt: `${n1} sells a cupboard to ${n2} at a ${p}% profit. ${n2} sells it to ${n3} at a ${q}% ${lossSecond ? "loss" : "profit"}. ${n3} pays ${rs(C)}. What did ${n1} pay for the cupboard?`,
          ...opts(rng, A, [Math.round((C * 100) / (100 + added)), Math.round((C * (lossSecond ? 100 + q : 100 - q) * (100 - p)) / 10000), B, A + 100, A - 100, A + 200], rs),
          solution: `${n1}'s cost × ${num(1 + p / 100)} × ${num(lossSecond ? 1 - q / 100 : 1 + q / 100)} = ${rs(C)}.\n${n2} paid ${num(C)} ÷ ${num(lossSecond ? 1 - q / 100 : 1 + q / 100)} = ${rs(B)}.\nSo ${n1} paid ${num(B)} ÷ ${num(1 + p / 100)} = ${rs(A)}.`,
          shortcut: `Undo the chain from the last buyer: divide by each multiplier. Never just add the percents.`,
          check: near(A * (1 + net / 100), C),
        };
      }
    },
  },
  {
    id: "stock-parts",
    level: 3,
    skill: "Parts of a stock at different gains",
    make: (rng) => {
      for (;;) {
        const f1 = pick(rng, [20, 25, 30, 40, 50]);
        const f2 = pick(rng, [20, 25, 30, 40]);
        const p1 = pick(rng, [10, 15, 20, 25, 30]);
        const p2 = pick(rng, [4, 5, 8, 10, 12, 20]);
        const l = pick(rng, [5, 10, 15, 20, 25]);
        const f3 = 100 - f1 - f2;
        const net = (f1 * p1 + f2 * p2 - f3 * l) / 100;
        if (f3 < 10 || !tidy(net) || Math.abs(net) < 1e-9) continue;
        const stock = 100 * ri(rng, 50, 400);
        const part = (f: number) => (stock * f) / 100;
        const sale = (part(f1) * (100 + p1)) / 100 + (part(f2) * (100 + p2)) / 100 + (part(f3) * (100 - l)) / 100;
        return {
          prompt: `A trader has goods worth ${rs(stock)} at cost. He sells ${f1}% of them at a ${p1}% profit, ${f2}% of them at ${an(p2)} ${p2}% profit and the rest at a ${l}% loss. What is his overall profit or loss percent?`,
          ...textOpts(rng, result(net), [result((p1 + p2 - l) / 3), result(p1 + p2 - l), result((f1 * p1 + f2 * p2 + f3 * l) / 100), result(-net), result(net + 2), result(net - 2), result(net + 5)].filter((s) => !/\.\d{3}/.test(s))),
          solution: `The rest is 100 − ${num(f1)} − ${num(f2)} = ${num(f3)}%.\nTake the cost as ₹100: gain = ${num(f1)} × ${num(p1)} ÷ 100 + ${num(f2)} × ${num(p2)} ÷ 100 = ${num((f1 * p1 + f2 * p2) / 100)}.\nLoss on the rest = ${num(f3)} × ${num(l)} ÷ 100 = ${num((f3 * l) / 100)}.\n${num((f1 * p1 + f2 * p2) / 100)} − ${num((f3 * l) / 100)} = ${num(net)}, so it is ${an(net)} ${result(net)}.`,
          shortcut: `Weight each percent by its share of the cost. The answer does not depend on ${rs(stock)}.`,
          check: near((stock * (100 + net)) / 100, sale),
        };
      }
    },
  },
  {
    id: "cheaper-both",
    level: 3,
    skill: "Bought cheaper, sold cheaper",
    make: (rng) => {
      for (;;) {
        const g = pick(rng, [10, 12, 15, 20, 25]);
        const less = pick(rng, [5, 10, 20]);
        const b = g + pick(rng, [5, 10, 15]);
        const gap = 100 + g - ((100 - less) * (100 + b)) / 100;
        const cp = 100 * ri(rng, 3, 30);
        const x = (cp * gap) / 100;
        if (gap <= 0 || !Number.isInteger(x)) continue;
        return {
          prompt: `Kiran sells a stool at a ${g}% profit. If Kiran had bought it for ${less}% less and sold it for ${rs(x)} less, the profit would have been ${b}%. What did Kiran pay for it?`,
          ...opts(rng, cp, [(x * 100) / (b - g), (x * 100) / less, (x * 100) / (gap + less), cp + 100, cp - 100, cp + 200], rs),
          solution: `Let the cost be ₹100. Old sale = ₹${num(100 + g)}.\nNew cost = ₹${num(100 - less)}, new sale = ${num(100 - less)} × ${num(100 + b)} ÷ 100 = ${num(((100 - less) * (100 + b)) / 100)}.\nDifference in sale = ${num(100 + g)} − ${num(((100 - less) * (100 + b)) / 100)} = ${num(gap)}, which stands for ${rs(x)}.\nCost = ${num(x)} × 100 ÷ ${num(gap)} = ${rs(cp)}.`,
          shortcut: `Work with cost = 100 and match the rupee difference at the end.`,
          check: near((cp * (100 + g)) / 100 - x, (cp * (100 - less) * (100 + b)) / 10000),
        };
      }
    },
  },
  {
    id: "tax-after-discount",
    level: 3,
    skill: "Tax added after a discount",
    make: (rng) => {
      for (;;) {
        const d = pick(rng, [10, 20, 25, 30, 40]);
        const t = pick(rng, [5, 12, 18]);
        const mp = 500 * ri(rng, 2, 30);
        const bill = (mp * (100 - d) * (100 + t)) / 10000;
        if (!Number.isInteger(bill)) continue;
        const item = pick(rng, ["television", "fridge", "washing machine", "laptop"]);
        return {
          prompt: `A ${item} is sold at a discount of ${d}%, and then ${t}% tax is added on the reduced price. The buyer pays ${rs(bill)}. What is the marked price?`,
          ...opts(rng, mp, [Math.round((bill * 100) / (100 - d + t)), Math.round((bill * (100 + d) * (100 - t)) / 10000), Math.round((bill * 100) / (100 - d)), mp + 500, mp - 500, mp + 1000], rs),
          solution: `Price before tax = ${num(bill)} × 100 ÷ ${num(100 + t)} = ${rs((bill * 100) / (100 + t))}.\nThis is ${num(100 - d)}% of the marked price.\nMarked price = ${num((bill * 100) / (100 + t))} × 100 ÷ ${num(100 - d)} = ${rs(mp)}.`,
          shortcut: `Bill = marked price × ${num(1 - d / 100)} × ${num(1 + t / 100)}. Divide twice; do not net the percents.`,
          check: near(mp * (1 - d / 100) * (1 + t / 100), bill),
        };
      }
    },
  },
  {
    id: "two-no-change",
    level: 3,
    skill: "Two articles, no overall change",
    make: (rng) => {
      for (;;) {
        const a = pick(rng, [5, 10, 15, 20, 25, 30]);
        const b = pick(rng, [5, 10, 15, 20, 25, 30]);
        const k = 100 * ri(rng, 1, 12);
        if (a === b) continue;
        const g = gcd(a, b);
        const first = (k * b) / g;
        const second = (k * a) / g;
        const N = first + second;
        return {
          prompt: `Two articles were bought for ${rs(N)} in all. The first is sold at a ${a}% profit and the second at a ${b}% loss, and there is no profit or loss on the whole. What did the first article cost?`,
          ...opts(rng, first, [second, N / 2, (N * a) / 100, first + k, first - 100, first + 200], rs),
          solution: `The gain on the first equals the loss on the second.\n${num(a)}% of first = ${num(b)}% of second, so the costs are in the ratio ${num(b / g)} : ${num(a / g)}.\nFirst = ${num(N)} × ${num(b / g)} ÷ ${num((a + b) / g)} = ${rs(first)}.`,
          shortcut: `Costs are in the reverse ratio of the percents.`,
          check: near(first * (1 + a / 100) + (N - first) * (1 - b / 100), N),
        };
      }
    },
  },
];

export function LevelPractice() {
  return <LevelDrill id="quantitative-aptitude/profit-loss" bank={bank} />;
}
