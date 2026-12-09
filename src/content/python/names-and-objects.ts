import type { Example } from "@/components/visualizer/types";

// Each step is the program state AFTER the given line runs.
// Small values inside lists are drawn inline to keep the picture readable.

export const namesAndObjectsExamples: Example[] = [
  {
    id: "aliasing",
    title: "Two names, one list",
    summary: "Assignment never copies. It points another name at the same object.",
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
        note: "Nothing has run yet. Before you press Next, guess what each print shows.",
      },
      {
        line: 1,
        names: [{ name: "a", ref: "L1" }],
        objects: [
          { id: "L1", kind: "container", type: "list", items: [{ value: "1" }, { value: "2" }, { value: "3" }] },
        ],
        note: "Python builds a list object, then binds the name a to it. The name doesn't hold the list. It points at it.",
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
        note: "b = a copies the arrow, not the list. Both names now point at the same object, so a is b is True.",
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
        note: "append changes the list object in place (a mutation). There is only one list, so the change shows up through both names.",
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
        note: "a shows the 4 as well, even though we never touched a directly. This is the classic aliasing surprise.",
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
        note: "This is rebinding, not mutation: Python creates a new list and moves only the name b to it. a still points at the old list.",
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
        note: "Rule of thumb: mutating changes the object, and every name pointing at it sees the change. Assigning moves one name and affects nothing else.",
      },
    ],
  },
  {
    id: "immutable-int",
    title: "Ints can't change",
    summary: "y += 1 can't edit the 10, so Python makes a new int and moves y.",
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
        note: "Even a number is an object in Python. x points at an int object holding 10.",
        changed: ["x", "I10"],
      },
      {
        line: 2,
        names: [
          { name: "x", ref: "I10" },
          { name: "y", ref: "I10" },
        ],
        objects: [{ id: "I10", kind: "value", type: "int", value: "10" }],
        note: "Just like with the list, y now points at the same object as x. Sharing is safe here because an int can never be modified.",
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
        note: "ints are immutable, so += cannot change 10 in place. Python computes a new int 11 and rebinds y to it. x still points at 10.",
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
        note: "x is untouched. Same for str, float, tuple and other immutable types: any \"change\" is really a new object.",
      },
    ],
  },
  {
    id: "list-iadd",
    title: "+= on a list",
    summary: "Same += as the int example, opposite result. Lists change in place.",
    code: ["a = [1, 2]", "b = a", "b += [3]", "print(a)"],
    steps: [
      {
        line: 0,
        names: [],
        objects: [],
        note: "This looks exactly like the int example. Predict the output before you step through.",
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
        note: "b shares the same list.",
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
        note: "For a list, += is extend(): it mutates the existing list. No new object is made and b doesn't move. Compare this with b = b + [3], which would build a new list.",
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
        note: "a sees the 3. Whether += mutates or rebinds depends on the type: mutable types change in place, immutable types make a new object.",
      },
    ],
  },
  {
    id: "grid-trap",
    title: "The [[0] * 2] * 3 trap",
    summary: "Multiplying a list copies references, not the inner lists.",
    code: ["grid = [[0] * 2] * 3", "grid[0][0] = 5", "print(grid)"],
    steps: [
      {
        line: 0,
        names: [],
        objects: [],
        note: "A popular way to build a 3x2 grid. What do you expect after setting just one cell?",
      },
      {
        line: 1,
        names: [{ name: "grid", ref: "G" }],
        objects: [
          { id: "G", kind: "container", type: "list", items: [{ ref: "R" }, { ref: "R" }, { ref: "R" }] },
          { id: "R", kind: "container", type: "list", items: [{ value: "0" }, { value: "0" }] },
        ],
        note: "[0] * 2 builds one inner list. Then * 3 repeats the reference to that inner list three times. There are three rows on screen but only one row object.",
        changed: ["grid", "G", "R"],
      },
      {
        line: 2,
        names: [{ name: "grid", ref: "G" }],
        objects: [
          { id: "G", kind: "container", type: "list", items: [{ ref: "R" }, { ref: "R" }, { ref: "R" }] },
          { id: "R", kind: "container", type: "list", items: [{ value: "5" }, { value: "0" }] },
        ],
        note: "grid[0] is the shared inner list, so setting [0] on it changes the one row object that all three slots point at.",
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
        note: "Every row shows the 5. The fix is grid = [[0] * 2 for _ in range(3)], where the comprehension builds a fresh inner list on each pass.",
      },
    ],
  },
];
