import type { Example } from "@/components/visualizer/types";

// Each step is the program state AFTER the given line runs.
// Small values inside lists are drawn inline to keep the picture readable.

export const namesAndObjectsExamples: Example[] = [
  {
    id: "aliasing",
    title: "Two names, one list",
    summary: "b = a does not copy. It puts a second name on the same list.",
    code: [
      "a = [1, 2, 3]",
      "b = a",
      "b.append(4)",
      "print(a)",
      "b = [9]",
      "print(a, b)",
    ],
    steps: [
      {
        line: 0,
        names: [],
        objects: [],
        note: "Nothing has run yet. Guess what each print will show.",
      },
      {
        line: 1,
        names: [{ name: "a", ref: "L1" }],
        objects: [
          { id: "L1", kind: "container", type: "list", items: [{ value: "1" }, { value: "2" }, { value: "3" }] },
        ],
        note: "Python makes a list, then points the name a at it. The name does not hold the list.",
        changed: ["a", "L1"],
      },
      {
        line: 2,
        names: [
          { name: "a", ref: "L1" },
          { name: "b", ref: "L1" },
        ],
        objects: [
          { id: "L1", kind: "container", type: "list", items: [{ value: "1" }, { value: "2" }, { value: "3" }] },
        ],
        note: "b = a copies the arrow, not the list. Both names are on one list, so a is b is True.",
        changed: ["b"],
      },
      {
        line: 3,
        names: [
          { name: "a", ref: "L1" },
          { name: "b", ref: "L1" },
        ],
        objects: [
          {
            id: "L1",
            kind: "container",
            type: "list",
            items: [{ value: "1" }, { value: "2" }, { value: "3" }, { value: "4" }],
          },
        ],
        note: "append adds 4 to the list itself. This is a mutation. Both names see it.",
        changed: ["L1"],
      },
      {
        line: 4,
        names: [
          { name: "a", ref: "L1" },
          { name: "b", ref: "L1" },
        ],
        objects: [
          {
            id: "L1",
            kind: "container",
            type: "list",
            items: [{ value: "1" }, { value: "2" }, { value: "3" }, { value: "4" }],
          },
        ],
        output: ["[1, 2, 3, 4]"],
        note: "a shows the 4 too, though we never used a to add it. a and b are aliases: two names, one list.",
      },
      {
        line: 5,
        names: [
          { name: "a", ref: "L1" },
          { name: "b", ref: "L2" },
        ],
        objects: [
          {
            id: "L1",
            kind: "container",
            type: "list",
            items: [{ value: "1" }, { value: "2" }, { value: "3" }, { value: "4" }],
          },
          { id: "L2", kind: "container", type: "list", items: [{ value: "9" }] },
        ],
        output: ["[1, 2, 3, 4]"],
        note: "This is rebinding: a new list is made and only b moves to it. a stays on the old list.",
        changed: ["b", "L2"],
      },
      {
        line: 6,
        names: [
          { name: "a", ref: "L1" },
          { name: "b", ref: "L2" },
        ],
        objects: [
          {
            id: "L1",
            kind: "container",
            type: "list",
            items: [{ value: "1" }, { value: "2" }, { value: "3" }, { value: "4" }],
          },
          { id: "L2", kind: "container", type: "list", items: [{ value: "9" }] },
        ],
        output: ["[1, 2, 3, 4]", "[1, 2, 3, 4] [9]"],
        note: "Changing a list shows through all its names. b = ... moves only the name b.",
      },
    ],
  },
  {
    id: "immutable-int",
    title: "A number cannot change",
    summary: "y += 1 cannot edit the 10, so y moves to an 11.",
    code: ["x = 10", "y = x", "y += 1", "print(x, y)"],
    steps: [
      {
        line: 0,
        names: [],
        objects: [],
        note: "Nothing has run yet. Will changing y also change x?",
      },
      {
        line: 1,
        names: [{ name: "x", ref: "I10" }],
        objects: [{ id: "I10", kind: "value", type: "int", value: "10" }],
        note: "A number is an object too. x points at the int (whole number) 10.",
        changed: ["x", "I10"],
      },
      {
        line: 2,
        names: [
          { name: "x", ref: "I10" },
          { name: "y", ref: "I10" },
        ],
        objects: [{ id: "I10", kind: "value", type: "int", value: "10" }],
        note: "y now points at the same object as x. Sharing is safe: an int can never change.",
        changed: ["y"],
      },
      {
        line: 3,
        names: [
          { name: "x", ref: "I10" },
          { name: "y", ref: "I11" },
        ],
        objects: [
          { id: "I10", kind: "value", type: "int", value: "10" },
          { id: "I11", kind: "value", type: "int", value: "11" },
        ],
        note: "An int is immutable (cannot change). So Python gets an 11 and moves y to it. x stays on 10.",
        changed: ["y", "I11"],
      },
      {
        line: 4,
        names: [
          { name: "x", ref: "I10" },
          { name: "y", ref: "I11" },
        ],
        objects: [
          { id: "I10", kind: "value", type: "int", value: "10" },
          { id: "I11", kind: "value", type: "int", value: "11" },
        ],
        output: ["10 11"],
        note: "x is still 10. Text (str) and tuples cannot change either: a \"change\" gives a new object.",
      },
    ],
  },
  {
    id: "list-iadd",
    title: "+= on a list",
    summary: "Same += as with the number, but a different result. The list itself changes.",
    code: ["a = [1, 2]", "b = a", "b += [3]", "print(a)"],
    steps: [
      {
        line: 0,
        names: [],
        objects: [],
        note: "This looks like the number example. Guess the output first.",
      },
      {
        line: 1,
        names: [{ name: "a", ref: "L1" }],
        objects: [{ id: "L1", kind: "container", type: "list", items: [{ value: "1" }, { value: "2" }] }],
        note: "a points at a new list [1, 2].",
        changed: ["a", "L1"],
      },
      {
        line: 2,
        names: [
          { name: "a", ref: "L1" },
          { name: "b", ref: "L1" },
        ],
        objects: [{ id: "L1", kind: "container", type: "list", items: [{ value: "1" }, { value: "2" }] }],
        note: "b is now a second name on the same list.",
        changed: ["b"],
      },
      {
        line: 3,
        names: [
          { name: "a", ref: "L1" },
          { name: "b", ref: "L1" },
        ],
        objects: [
          {
            id: "L1",
            kind: "container",
            type: "list",
            items: [{ value: "1" }, { value: "2" }, { value: "3" }],
          },
        ],
        note: "For a list, += adds to the same list, like extend(). b does not move. b = b + [3] would make a new list.",
        changed: ["L1"],
      },
      {
        line: 4,
        names: [
          { name: "a", ref: "L1" },
          { name: "b", ref: "L1" },
        ],
        objects: [
          {
            id: "L1",
            kind: "container",
            type: "list",
            items: [{ value: "1" }, { value: "2" }, { value: "3" }],
          },
        ],
        output: ["[1, 2, 3]"],
        note: "a sees the 3. A list changes in place under +=. A number cannot, so there you get a new object.",
      },
    ],
  },
  {
    id: "grid-trap",
    title: "The [[0] * 2] * 3 trap",
    summary: "* repeats a list's arrows. It does not copy the inner list.",
    code: ["grid = [[0] * 2] * 3", "grid[0][0] = 5", "print(grid)"],
    steps: [
      {
        line: 0,
        names: [],
        objects: [],
        note: "A grid of 3 rows and 2 columns. We set one cell. What will print?",
      },
      {
        line: 1,
        names: [{ name: "grid", ref: "G" }],
        objects: [
          { id: "G", kind: "container", type: "list", items: [{ ref: "R" }, { ref: "R" }, { ref: "R" }] },
          { id: "R", kind: "container", type: "list", items: [{ value: "0" }, { value: "0" }] },
        ],
        note: "[0] * 2 makes one inner list. * 3 puts three arrows to it. So there are 3 rows but only 1 row list.",
        changed: ["grid", "G", "R"],
      },
      {
        line: 2,
        names: [{ name: "grid", ref: "G" }],
        objects: [
          { id: "G", kind: "container", type: "list", items: [{ ref: "R" }, { ref: "R" }, { ref: "R" }] },
          { id: "R", kind: "container", type: "list", items: [{ value: "5" }, { value: "0" }] },
        ],
        note: "grid[0] is that one inner list. Changing its first cell changes what all 3 rows show.",
        changed: ["R"],
      },
      {
        line: 3,
        names: [{ name: "grid", ref: "G" }],
        objects: [
          { id: "G", kind: "container", type: "list", items: [{ ref: "R" }, { ref: "R" }, { ref: "R" }] },
          { id: "R", kind: "container", type: "list", items: [{ value: "5" }, { value: "0" }] },
        ],
        output: ["[[5, 0], [5, 0], [5, 0]]"],
        note: "Every row shows 5. Fix: grid = [[0] * 2 for _ in range(3)]. It makes a new row each time.",
      },
    ],
  },
];
