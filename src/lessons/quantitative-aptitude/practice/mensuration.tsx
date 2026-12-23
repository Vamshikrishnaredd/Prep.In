"use client";

import { LevelDrill } from "@/components/viz/level-drill";
import { near, num, opts, pick, ri, rs, unit, type Template } from "@/lib/practice";

const PI = 22 / 7;
const TAKE = "Take π = 22/7.";

export const bank: Template[] = [
  /* ---------------------------------------------------------------- Easy */
  {
    id: "rectangle",
    level: 1,
    skill: "Rectangle: area or perimeter",
    make: (rng) => {
      const L = ri(rng, 5, 12);
      const B = ri(rng, 3, L - 1);
      const askArea = rng() < 0.5;
      const area = L * B;
      const per = 2 * (L + B);
      // Count the 1 m floor squares one by one, or walk the four sides.
      let squares = 0;
      for (let i = 0; i < L; i++) for (let j = 0; j < B; j++) squares++;
      return {
        prompt: `A room is ${L} m long and ${B} m wide. What is the ${askArea ? "area" : "perimeter"} of its floor?`,
        ...(askArea
          ? opts(rng, area, [per, L + B, area + L, area - B, 2 * area], unit("m²"))
          : opts(rng, per, [area, L + B, 2 * L + B, per + 4, per - 2], unit("m"))),
        solution: askArea
          ? `Area of a rectangle = length × breadth.\n${L} × ${B} = ${area} m².`
          : `Perimeter is the walk round all four sides = 2 × (length + breadth).\n2 × (${L} + ${B}) = ${per} m.`,
        shortcut: `Area is in square units (m²). Perimeter is a length (m).`,
        check: askArea ? squares === area : L + B + L + B === per,
      };
    },
  },
  {
    id: "circle",
    level: 1,
    skill: "Circle: area or circumference",
    make: (rng) => {
      const r = pick(rng, [3.5, 7, 10.5, 14, 17.5, 21, 28, 35]);
      const askArea = rng() < 0.5;
      const giveD = rng() < 0.4;
      const C = 2 * PI * r;
      const A = PI * r * r;
      return {
        prompt: `The ${giveD ? "diameter" : "radius"} of a circle is ${num(giveD ? 2 * r : r)} cm. What is its ${askArea ? "area" : "circumference"}? ${TAKE}`,
        ...(askArea
          ? opts(rng, A, [C, PI * 4 * r * r, A / 2, 2 * A], unit("cm²"))
          : opts(rng, C, [C / 2, A, 2 * C, C + 2 * r], unit("cm"))),
        solution: `${giveD ? `Radius = ${num(2 * r)} ÷ 2 = ${num(r)} cm.` : `Radius = ${num(r)} cm.`}\n${
          askArea
            ? `Area = π r² = 22/7 × ${num(r)} × ${num(r)} = ${num(A)} cm².`
            : `Circumference = 2 π r = 2 × 22/7 × ${num(r)} = ${num(C)} cm.`
        }`,
        shortcut: `Cancel the 7 first. Use the radius, not the diameter, in π r².`,
        check: askArea ? near((C * r) / 2, A) : near(C / (2 * r), PI),
      };
    },
  },
  {
    id: "triangle",
    level: 1,
    skill: "Triangle: base and height",
    make: (rng) => {
      for (;;) {
        const b = ri(rng, 6, 30);
        const h = ri(rng, 4, 24);
        if ((b * h) % 2 !== 0 || b === h) continue;
        const A = (b * h) / 2;
        return {
          prompt: `A triangle has a base of ${b} cm and a height of ${h} cm. What is its area?`,
          ...opts(rng, A, [b * h, b + h, A + b, A - h, A / 2], unit("cm²")),
          solution: `Area of a triangle = 1/2 × base × height.\n1/2 × ${b} × ${h} = ${A} cm².`,
          shortcut: `Halve the even number first, then multiply.`,
          // The triangle is half of the b by h rectangle around it.
          check: A + A === b * h,
        };
      }
    },
  },
  {
    id: "cube",
    level: 1,
    skill: "Cube: volume or surface area",
    make: (rng) => {
      const a = ri(rng, 3, 15);
      const askV = rng() < 0.5;
      const V = a ** 3;
      const S = 6 * a * a;
      let cubes = 0;
      for (let i = 0; i < a; i++) for (let j = 0; j < a; j++) for (let k = 0; k < a; k++) cubes++;
      return {
        prompt: `The edge of a cube is ${a} cm. What is its ${askV ? "volume" : "total surface area"}?`,
        ...(askV
          ? opts(rng, V, [S, a * a, 3 * a, V + a * a, V - a * a], unit("cm³"))
          : opts(rng, S, [4 * a * a, V, a * a, 12 * a, S + a * a], unit("cm²"))),
        solution: askV
          ? `Volume = edge × edge × edge.\n${a} × ${a} × ${a} = ${num(V)} cm³.`
          : `A cube has 6 square faces.\nTotal surface area = 6 × ${a} × ${a} = ${num(S)} cm².`,
        shortcut: askV ? `Volume has three lengths, so the unit is cm³.` : `4a² is only the four side faces. The total is 6a².`,
        check: askV ? cubes === V : near(Math.sqrt(S / 6), a),
      };
    },
  },
  {
    id: "cuboid",
    level: 1,
    skill: "Cuboid volume",
    make: (rng) => {
      const l = ri(rng, 10, 25);
      const b = ri(rng, 5, 9);
      const h = ri(rng, 2, 4);
      const V = l * b * h;
      let v = 0;
      for (let layer = 0; layer < h; layer++) v += l * b;
      return {
        prompt: `A box is ${l} cm long, ${b} cm wide and ${h} cm high. What is its volume?`,
        ...opts(rng, V, [2 * (l * b + b * h + h * l), l * b, l + b + h, V + l * b, V - l * b], unit("cm³")),
        solution: `Volume of a cuboid = length × breadth × height.\n${l} × ${b} × ${h} = ${num(V)} cm³.`,
        shortcut: `Multiply the two easy numbers first.`,
        check: v === V,
      };
    },
  },
  {
    id: "square-diagonal",
    level: 1,
    skill: "Square area from its diagonal",
    make: (rng) => {
      const d = 2 * ri(rng, 5, 25);
      const A = (d * d) / 2;
      return {
        prompt: `The diagonal of a square garden is ${d} m long. What is the area of the garden?`,
        ...opts(rng, A, [d * d, (d * d) / 4, 2 * d * d, 4 * d, A + d], unit("m²")),
        solution: `For a square, area = diagonal² ÷ 2.\n${d} × ${d} ÷ 2 = ${num(A)} m².`,
        shortcut: `No need to find the side: area = d²/2.`,
        check: near(Math.hypot(Math.sqrt(A), Math.sqrt(A)), d),
      };
    },
  },

  /* -------------------------------------------------------------- Medium */
  {
    id: "garden-path",
    level: 2,
    skill: "Path around or inside a garden",
    make: (rng) => {
      const L = ri(rng, 20, 50);
      const B = ri(rng, 12, L - 3);
      const w = ri(rng, 1, 4);
      const outside = rng() < 0.5;
      const s = outside ? 2 * w : -2 * w;
      const big = outside ? (L + s) * (B + s) : L * B;
      const small = outside ? L * B : (L + s) * (B + s);
      const path = big - small;
      const oneSide = outside ? (L + w) * (B + w) - L * B : L * B - (L - w) * (B - w);
      // Count every 1 m square that lies on the path.
      const [W, H] = outside ? [L + 2 * w, B + 2 * w] : [L, B];
      let count = 0;
      for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if (x < w || x >= W - w || y < w || y >= H - w) count++;
      return {
        prompt: `A garden is ${L} m long and ${B} m wide. A path ${w} m wide runs all round it on the ${outside ? "outside" : "inside"}. What is the area of the path?`,
        ...opts(rng, path, [oneSide, 2 * w * (L + B), outside ? big : small, 2 * w * (L + B) + (outside ? 2 : -2) * w * w, path + 4 * w * w], unit("m²")),
        solution: `The path is on both ends, so each side changes by 2 × ${w} = ${2 * w} m.\n${outside ? "Outer" : "Inner"} rectangle = ${L + s} m by ${B + s} m, area = ${L + s} × ${B + s} = ${num((L + s) * (B + s))} m².\nGarden area = ${L} × ${B} = ${num(L * B)} m².\nPath = ${num(big)} − ${num(small)} = ${num(path)} m².`,
        shortcut: `Path = 2w × (L + B ${outside ? "+" : "−"} 2w).`,
        check: count === path,
      };
    },
  },
  {
    id: "heron",
    level: 2,
    skill: "Triangle area from three sides",
    make: (rng) => {
      const [p, q, r, base] = pick(rng, [
        [13, 14, 15, 84],
        [9, 10, 17, 36],
        [10, 17, 21, 84],
        [11, 13, 20, 66],
        [7, 15, 20, 42],
        [13, 20, 21, 126],
        [17, 25, 26, 204],
        [15, 26, 37, 156],
        [25, 29, 36, 360],
      ] as const);
      const k = ri(rng, 1, 2);
      const [a, b, c] = [p * k, q * k, r * k];
      const A = base * k * k;
      const s = (a + b + c) / 2;
      // Drop a height on side a using coordinates.
      const x = (a * a + c * c - b * b) / (2 * a);
      const h = Math.sqrt(c * c - x * x);
      return {
        prompt: `The sides of a triangular plot are ${a} m, ${b} m and ${c} m. What is its area?`,
        ...opts(rng, A, [(a * b) / 2, a + b + c, 2 * A, (a * c) / 2, A + 6 * k, A - 6 * k], unit("m²")),
        solution: `Half of the perimeter: s = (${a} + ${b} + ${c}) ÷ 2 = ${s} m.\nThe three differences are ${s} − ${a} = ${s - a}, ${s} − ${b} = ${s - b} and ${s} − ${c} = ${s - c}.\nArea² = ${s} × ${s - a} × ${s - b} × ${s - c} = ${num(A * A)}.\nArea = √${num(A * A)} = ${num(A)} m².`,
        shortcut: `Heron: √(s(s−a)(s−b)(s−c)). Pair equal factors under the root instead of multiplying everything.`,
        check: near((a * h) / 2, A),
      };
    },
  },
  {
    id: "cylinder",
    level: 2,
    skill: "Cylinder volume or curved surface",
    make: (rng) => {
      const r = pick(rng, [3.5, 7, 10.5, 14]);
      const h = 2 * ri(rng, 3, 15);
      const giveD = rng() < 0.5;
      const askV = rng() < 0.5;
      const V = PI * r * r * h;
      const S = 2 * PI * r * h;
      return {
        prompt: `A cylinder has ${giveD ? `diameter ${num(2 * r)}` : `radius ${num(r)}`} cm and height ${h} cm. What is its ${askV ? "volume" : "curved surface area"}? ${TAKE}`,
        ...(askV
          ? opts(rng, V, [S, 4 * V, V / 3, 2 * V], unit("cm³"))
          : opts(rng, S, [S / 2, 2 * S, S + 2 * PI * r * r, V], unit("cm²"))),
        solution: `Radius = ${num(r)} cm.\n${
          askV
            ? `Volume = π r² h = 22/7 × ${num(r)} × ${num(r)} × ${h} = ${num(V)} cm³.`
            : `Curved surface area = 2 π r h = 2 × 22/7 × ${num(r)} × ${h} = ${num(S)} cm².`
        }`,
        shortcut: askV ? `Base area × height. Cancel the 7 with the radius first.` : `Curved surface = circumference of the base × height.`,
        // Unroll the side into a rectangle, or stack the circular base.
        check: askV ? near(((2 * PI * r * r) / 2) * h, V) : near((S / h / (2 * r)) * 7, 22),
      };
    },
  },
  {
    id: "fencing-cost",
    level: 2,
    skill: "Cost of fencing from the area",
    make: (rng) => {
      const L = ri(rng, 18, 60);
      const B = ri(rng, 10, L - 2);
      const rate = pick(rng, [12, 15, 18, 20, 25, 30, 35, 40]);
      const A = L * B;
      const cost = 2 * (L + B) * rate;
      return {
        prompt: `A rectangular park has an area of ${num(A)} m² and is ${L} m long. What is the cost of fencing it all round at ${rs(rate)} per metre?`,
        ...opts(rng, cost, [(L + B) * rate, A * rate, (2 * L + B) * rate, 2 * L * rate, cost + 4 * rate], rs),
        solution: `Breadth = ${num(A)} ÷ ${L} = ${B} m.\nFence length = 2 × (${L} + ${B}) = ${2 * (L + B)} m.\nCost = ${2 * (L + B)} × ${rate} = ${rs(cost)}.`,
        shortcut: `Fencing uses the perimeter (₹ per m). Tiles and grass use the area (₹ per m²).`,
        check: near((cost / rate / 2 - L) * L, A),
      };
    },
  },
  {
    id: "rhombus",
    level: 2,
    skill: "Rhombus: side and diagonal",
    make: (rng) => {
      const [p, q, r] = pick(rng, [
        [3, 4, 5],
        [5, 12, 13],
        [8, 15, 17],
        [7, 24, 25],
        [20, 21, 29],
      ] as const);
      const k = p === 3 ? ri(rng, 2, 5) : ri(rng, 1, 2);
      const flip = rng() < 0.5;
      const half = (flip ? q : p) * k;
      const other = (flip ? p : q) * k;
      const side = r * k;
      const d1 = 2 * half;
      const d2 = 2 * other;
      const A = (d1 * d2) / 2;
      // The diagonal cuts the rhombus into two equal triangles: Heron on one of them.
      const s = (side + side + d1) / 2;
      const twice = 2 * Math.sqrt(s * (s - side) * (s - side) * (s - d1));
      return {
        prompt: `A rhombus has a side of ${side} cm and one diagonal of ${d1} cm. What is its area?`,
        ...opts(rng, A, [(side * d1) / 2, side * d1, A / 2, 2 * A, side * side], unit("cm²")),
        solution: `The diagonals cut each other in half at right angles. Half of the given one = ${half} cm.\nHalf of the other = √(${side}² − ${half}²) = ${other} cm, so it is ${d2} cm long.\nArea = 1/2 × ${d1} × ${d2} = ${num(A)} cm².`,
        shortcut: `Spot the triplet ${p}, ${q}, ${r} inside the rhombus.`,
        check: near(twice, A),
      };
    },
  },
  {
    id: "wheel",
    level: 2,
    skill: "Turns of a wheel",
    make: (rng) => {
      const k = ri(rng, 2, 6);
      const r = 7 * k;
      const n = 100 * ri(rng, 2, 25);
      const circ = 2 * PI * r;
      const dist = (44 * k * n) / 100;
      const giveD = rng() < 0.5;
      return {
        prompt: `The ${giveD ? `diameter of a wheel is ${2 * r}` : `radius of a wheel is ${r}`} cm. How many complete turns does it make in going ${num(dist)} m? ${TAKE}`,
        ...opts(rng, n, [2 * n, n / 2, n / 10, n + 100, n - 100]),
        solution: `${giveD ? `Radius = ${2 * r} ÷ 2 = ${r} cm. ` : ""}One turn = 2 × 22/7 × ${r} = ${num(circ)} cm.\nDistance = ${num(dist)} × 100 = ${num(dist * 100)} cm.\nTurns = ${num(dist * 100)} ÷ ${num(circ)} = ${num(n)}.`,
        shortcut: `One turn covers one circumference. Keep both lengths in the same unit.`,
        check: near((n * PI * 2 * r) / 100, dist),
      };
    },
  },
  {
    id: "trapezium",
    level: 2,
    skill: "Trapezium: missing parallel side",
    make: (rng) => {
      const a = ri(rng, 10, 30);
      const b = a + 2 * ri(rng, 1, 10);
      const h = ri(rng, 6, 20);
      const A = ((a + b) * h) / 2;
      return {
        prompt: `A field in the shape of a trapezium has an area of ${num(A)} m². One of its parallel sides is ${a} m and the distance between the parallel sides is ${h} m. How long is the other parallel side?`,
        ...opts(rng, b, [(2 * A) / h, (a + b) / 2, A / h + a, b + 4, b - 2], unit("m")),
        solution: `Area = 1/2 × (sum of parallel sides) × height.\nSum of parallel sides = 2 × ${num(A)} ÷ ${h} = ${a + b} m.\nOther side = ${a + b} − ${a} = ${b} m.`,
        shortcut: `2A ÷ h gives the SUM of the two sides. Do not stop there.`,
        // Rectangle on the shorter side plus a triangle on the extra part.
        check: near(a * h + ((b - a) * h) / 2, A),
      };
    },
  },

  /* ---------------------------------------------------------------- Hard */
  {
    id: "melt-cones",
    level: 3,
    skill: "Sphere melted into cones",
    make: (rng) => {
      for (;;) {
        const R = pick(rng, [6, 9, 12, 15, 18, 21]);
        const r = ri(rng, 2, 6);
        const h = ri(rng, 2, 12);
        const n = (4 * R ** 3) / (r * r * h);
        if (!Number.isInteger(n) || n < 6 || n > 600 || h === r || r >= R) continue;
        return {
          prompt: `A solid metal sphere of radius ${R} cm is melted and made into small solid cones, each of radius ${r} cm and height ${h} cm. How many cones are made?`,
          ...opts(rng, n, [n / 4, n / 3, 3 * n, n / 2, 2 * n]),
          solution: `Volume of metal stays the same, and π cancels.\nSphere = 4/3 × π × ${R}³. One cone = 1/3 × π × ${r}² × ${h}.\nNumber = 4 × ${R}³ ÷ (${r}² × ${h}) = ${num(4 * R ** 3)} ÷ ${r * r * h} = ${num(n)}.`,
          shortcut: `Cancel π and the 3 before multiplying: 4R³ ÷ (r²h).`,
          check: near(n * ((PI * r * r * h) / 3), (4 / 3) * PI * R ** 3),
        };
      }
    },
  },
  {
    id: "pipe-weight",
    level: 3,
    skill: "Weight of a hollow pipe",
    make: (rng) => {
      const [R, r] = pick(rng, [
        [7, 3.5],
        [10.5, 7],
        [14, 10.5],
        [14, 7],
        [17.5, 14],
        [10.5, 3.5],
      ] as const);
      const h = 20 * ri(rng, 3, 15);
      const g = pick(rng, [5, 8, 10]);
      const t = R - r;
      const V = PI * (R * R - r * r) * h;
      const W = (V * g) / 1000;
      const kg = unit("kg");
      return {
        prompt: `A hollow metal pipe is ${h} cm long. Its outer radius is ${num(R)} cm and the metal is ${num(t)} cm thick. If 1 cm³ of the metal weighs ${g} g, what is the weight of the pipe? ${TAKE}`,
        ...opts(rng, W, [(PI * R * R * h * g) / 1000, (PI * t * t * h * g) / 1000, (PI * r * r * h * g) / 1000, 2 * W, W / 2], kg),
        solution: `Inner radius = ${num(R)} − ${num(t)} = ${num(r)} cm.\nMetal volume = 22/7 × (${num(R)}² − ${num(r)}²) × ${h} = ${num(V)} cm³.\nWeight = ${num(V)} × ${g} = ${num(V * g)} g, that is ${num(W)} kg.`,
        shortcut: `Use R² − r², never (R − r)².`,
        check: near((PI * R * R * h * g) / 1000 - (PI * r * r * h * g) / 1000, W),
      };
    },
  },
  {
    id: "cone-surface",
    level: 3,
    skill: "Cone surface from its volume",
    make: (rng) => {
      const [r, h, l] = pick(rng, [
        [7, 24, 25],
        [14, 48, 50],
        [21, 28, 35],
        [21, 20, 29],
        [28, 21, 35],
        [35, 12, 37],
        [28, 45, 53],
        [21, 72, 75],
      ] as const);
      const total = rng() < 0.5;
      const V = (PI * r * r * h) / 3;
      const curved = PI * r * l;
      const base = PI * r * r;
      const ans = total ? curved + base : curved;
      return {
        prompt: `A solid cone has radius ${r} cm and volume ${num(V)} cm³. What is its ${total ? "total" : "curved"} surface area? ${TAKE}`,
        ...opts(rng, ans, [total ? curved : curved + base, PI * r * h + (total ? base : 0), PI * r * (l + h), 2 * ans, base], unit("cm²")),
        solution: `Height = 3 × ${num(V)} ÷ (22/7 × ${r} × ${r}) = ${h} cm.\nSlant height = √(${r}² + ${h}²) = ${l} cm.\nCurved surface = π r l = 22/7 × ${r} × ${l} = ${num(curved)} cm².${
          total ? `\nAdd the base: ${num(curved)} + ${num(base)} = ${num(ans)} cm².` : ""
        }`,
        shortcut: `Surface needs the slant height, not the upright height.`,
        check: near(Math.sqrt((ans / (PI * r) - (total ? r : 0)) ** 2 - r * r), (3 * V) / (PI * r * r)),
      };
    },
  },
  {
    id: "circle-cut",
    level: 3,
    skill: "Largest circle cut from a sheet",
    make: (rng) => {
      const B = pick(rng, [14, 28, 42, 56, 70]);
      const L = B + 2 * ri(rng, 2, 15);
      const r = B / 2;
      const circle = PI * r * r;
      const left = L * B - circle;
      return {
        prompt: `The largest possible circle is cut out of a rectangular sheet ${L} cm long and ${B} cm wide. What area of the sheet is left over? ${TAKE}`,
        ...opts(rng, left, [circle, L * B - PI * B * B, L * B - 2 * PI * r, L * B - circle / 2, left + L], unit("cm²")),
        solution: `The circle can be only as wide as the shorter side, so radius = ${B} ÷ 2 = ${r} cm.\nSheet = ${L} × ${B} = ${num(L * B)} cm².\nCircle = 22/7 × ${r} × ${r} = ${num(circle)} cm².\nLeft = ${num(L * B)} − ${num(circle)} = ${num(left)} cm².`,
        shortcut: `A square of side a leaves 3a²/14 after its largest circle. Add the extra strip of the rectangle.`,
        check: near((3 * B * B) / 14 + (L - B) * B, left),
      };
    },
  },
  {
    id: "water-rise",
    level: 3,
    skill: "Water level rise from dropped balls",
    make: (rng) => {
      for (;;) {
        const R = ri(rng, 6, 20);
        const r = ri(rng, 2, 6);
        const n = ri(rng, 3, 60);
        const rise = (4 * n * r ** 3) / (3 * R * R);
        if (r >= R / 2 + 1 || rise < 0.5 || rise > 12 || Math.abs(rise * 100 - Math.round(rise * 100)) > 1e-9) continue;
        return {
          prompt: `${n} solid metal balls, each of radius ${r} cm, are dropped into a cylinder of radius ${R} cm that is partly filled with water. The balls go fully under water and nothing spills. By how much does the water level rise?`,
          ...opts(rng, rise, [rise / 4, (3 * rise) / 4, rise / n, 2 * rise, rise * 3, rise / 2], unit("cm")),
          solution: `Rise in water volume = volume of the balls, and π cancels.\n${R}² × rise = ${n} × 4/3 × ${r}³.\nRise = 4 × ${n} × ${r ** 3} ÷ (3 × ${R * R}) = ${num(rise)} cm.`,
          shortcut: `The water that moves up is a flat cylinder with the radius of the vessel.`,
          check: near(PI * R * R * rise, n * (4 / 3) * PI * r ** 3),
        };
      }
    },
  },
  {
    id: "rebent-wire",
    level: 3,
    skill: "Wire bent from one shape to another",
    make: (rng) => {
      const r = 3.5 * ri(rng, 2, 16);
      const circle = PI * r * r;
      const wire = 2 * PI * r;
      const side = wire / 4;
      const square = side * side;
      const toSquare = rng() < 0.5;
      const ans = toSquare ? square : circle;
      return {
        prompt: toSquare
          ? `A wire bent into a circle encloses ${num(circle)} cm². The same wire is bent again into a square. What is the area of the square? ${TAKE}`
          : `A wire bent into a square encloses ${num(square)} cm². The same wire is bent again into a circle. What is the area of the circle? ${TAKE}`,
        ...(toSquare
          ? opts(rng, ans, [circle, (wire / 2) ** 2, (wire / 3) ** 2, square / 2, square + wire], unit("cm²"))
          : opts(rng, ans, [square, PI * side * side, PI * (side / 2) ** 2, circle / 2, circle + wire], unit("cm²"))),
        solution: toSquare
          ? `r² = ${num(circle)} × 7 ÷ 22 = ${num(r * r)}, so r = ${num(r)} cm.\nWire length = 2 × 22/7 × ${num(r)} = ${num(wire)} cm.\nSide of square = ${num(wire)} ÷ 4 = ${num(side)} cm.\nArea = ${num(side)} × ${num(side)} = ${num(square)} cm².`
          : `Side of square = √${num(square)} = ${num(side)} cm.\nWire length = 4 × ${num(side)} = ${num(wire)} cm.\nRadius = ${num(wire)} × 7 ÷ 44 = ${num(r)} cm.\nArea = 22/7 × ${num(r)} × ${num(r)} = ${num(circle)} cm².`,
        shortcut: `The wire length stays the same, not the area. A circle always holds more than a square of the same wire.`,
        check: toSquare ? near(4 * Math.sqrt(ans), 2 * Math.sqrt(circle * PI)) : near(2 * Math.sqrt(ans * PI), 4 * Math.sqrt(square)),
      };
    },
  },
  {
    id: "cube-cut",
    level: 3,
    skill: "Extra surface after cutting a cube",
    make: (rng) => {
      const s = ri(rng, 2, 6);
      const n = ri(rng, 2, 6);
      const a = n * s;
      const before = 6 * a * a;
      const after = n ** 3 * 6 * s * s;
      const extra = after - before;
      return {
        prompt: `A solid cube of edge ${a} cm is cut into small cubes of edge ${s} cm. By how much is the total surface area of all the small cubes more than that of the big cube?`,
        ...opts(rng, extra, [after, before, before * (n * n - 1), before * n ** 3 - before, extra / 2], unit("cm²")),
        solution: `Number of small cubes = (${a} ÷ ${s})³ = ${n ** 3}.\nTheir total surface = ${n ** 3} × 6 × ${s}² = ${num(after)} cm².\nBig cube surface = 6 × ${a}² = ${num(before)} cm².\nExtra = ${num(after)} − ${num(before)} = ${num(extra)} cm².`,
        shortcut: `Total surface becomes n times (n = big edge ÷ small edge), so the extra is (n − 1) × 6a².`,
        // Each of the (n − 1) cuts in each of 3 directions opens two faces of side a.
        check: 3 * (n - 1) * 2 * a * a === extra,
      };
    },
  },
  {
    id: "paint-walls",
    level: 3,
    skill: "Painting walls, leaving doors and windows",
    make: (rng) => {
      const L = ri(rng, 6, 12);
      const B = ri(rng, 4, L - 1);
      const H = ri(rng, 3, 4);
      const doors = ri(rng, 1, 2);
      const win = ri(rng, 2, 4);
      const rate = 2 * ri(rng, 8, 30);
      const walls = 2 * H * (L + B);
      const holes = doors * 2 + win * 1.5;
      const cost = (walls - holes) * rate;
      const doorText = doors === 1 ? "one door of 2 m by 1 m" : "two doors of 2 m by 1 m each";
      return {
        prompt: `A room is ${L} m long, ${B} m wide and ${H} m high. It has ${doorText}, and ${win} windows of 1.5 m by 1 m each. What is the cost of painting its four walls at ${rs(rate)} per m²?`,
        ...opts(rng, cost, [walls * rate, (walls + L * B - holes) * rate, (H * (L + B) - holes) * rate, (walls - 3.5) * rate, (walls + holes) * rate], rs),
        solution: `Four walls = 2 × ${H} × (${L} + ${B}) = ${walls} m².\nDoors and windows = ${doors} × 2 + ${win} × 1.5 = ${num(holes)} m².\nArea to paint = ${walls} − ${num(holes)} = ${num(walls - holes)} m².\nCost = ${num(walls - holes)} × ${rate} = ${rs(cost)}.`,
        shortcut: `Four walls = perimeter of the floor × height. The floor and ceiling are not walls.`,
        check: near((L * H + B * H + L * H + B * H) * rate - doors * (2 * rate) - win * (1.5 * rate), cost),
      };
    },
  },
  {
    id: "pipe-flow",
    level: 3,
    skill: "Water flowing out of a pipe",
    make: (rng) => {
      const r = pick(rng, [3.5, 7, 10.5, 14]);
      const v = ri(rng, 2, 5);
      const t = pick(rng, [5, 10, 12, 15, 20, 25, 30]);
      const area = PI * r * r;
      const L = (area * v * 100 * t * 60) / 1000;
      return {
        prompt: `Water flows at ${v} m per second through a full pipe of radius ${num(r)} cm into a reservoir. How many litres enter the reservoir in ${t} minutes? ${TAKE}`,
        ...opts(rng, L, [L * 4, L * 2, L * 10, L / 2, L / 10, L / 60], unit("litres")),
        solution: `Cross-section of the pipe = 22/7 × ${num(r)}² = ${num(area)} cm².\nIn 1 second the water moves ${v} m = ${v * 100} cm. Time = ${t} × 60 = ${num(t * 60)} seconds.\nVolume = ${num(area)} × ${v * 100} × ${num(t * 60)} = ${num(L * 1000)} cm³.\nDivide by 1,000: ${num(L)} litres.`,
        shortcut: `Volume = cross-section × speed × time. Keep everything in cm, then 1,000 cm³ = 1 litre.`,
        // The same in metres: 1 m³ = 1000 litres.
        check: near(PI * (r / 100) ** 2 * v * t * 60 * 1000, L),
      };
    },
  },
];

export function LevelPractice() {
  return <LevelDrill id="quantitative-aptitude/mensuration" bank={bank} />;
}
