// Data model for the step-by-step memory visualizer.
// Each step describes the program state *after* running `line`.

/** One slot inside a container object: either a small value shown inline, or a reference to another object. */
export type Slot = { value: string } | { ref: string };

export type HeapObject =
  | {
      id: string;
      kind: "value";
      /** Python type name, e.g. "int", "str". */
      type: string;
      value: string;
    }
  | {
      id: string;
      kind: "container";
      /** Python type name, e.g. "list", "tuple". */
      type: string;
      items: Slot[];
    };

export type Binding = { name: string; ref: string };

export type Step = {
  /** 1-based line that just ran. 0 means nothing has run yet. */
  line: number;
  names: Binding[];
  objects: HeapObject[];
  /** What happened on this line, in plain words. */
  note: string;
  /** Everything printed so far. */
  output?: string[];
  /** Object ids or variable names that changed on this step (highlighted). */
  changed?: string[];
};

export type Example = {
  id: string;
  title: string;
  /** One-line hook shown under the tabs. */
  summary: string;
  code: string[];
  steps: Step[];
};
