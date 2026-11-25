/**
 * CodeFlow — Built-in Pedagogical JavaScript Examples
 * 
 * Curated educational scripts targeting fundamental runtime concepts:
 * variable lifecycles, closures, scoping, call stack recursion, heap pointers, and aliasing.
 */

export interface ExampleProgram {
  id: string;
  title: string;
  category: string;
  description: string;
  code: string;
}

export const EXAMPLE_PROGRAMS: ExampleProgram[] = [
  {
    id: 'variables',
    title: 'Variables & Reassignment',
    category: 'Core Fundamentals',
    description: 'Observe declaration, initialization from TDZ, and value reassignment across let and const.',
    code: `// Variable declarations and reassignments
let score = 10;
const bonus = 5;

// Increment score with arithmetic
score = score + bonus;
score = score * 2;

console.log("Final score:", score);`
  },
  {
    id: 'control-flow',
    title: 'Conditions & Branching',
    category: 'Control Flow',
    description: 'Watch condition evaluation and branch selection between if, else-if, and else blocks.',
    code: `// Conditional branching
let temperature = 28;
let activity = "stay inside";

if (temperature > 30) {
  activity = "swimming";
} else if (temperature > 20) {
  let outdoorGear = "sunglasses";
  activity = "hiking with " + outdoorGear;
} else {
  activity = "reading a book";
}

console.log("Chosen activity:", activity);`
  },
  {
    id: 'loops',
    title: 'Loops & Iterations',
    category: 'Control Flow',
    description: 'Step through loop iteration updates and per-iteration lexical block scopes.',
    code: `// For loop accumulating total
let total = 0;
let items = [10, 20, 30];

for (let i = 0; i < items.length; i = i + 1) {
  let current = items[i];
  total = total + current;
  console.log("Step", i, "Added:", current, "Total:", total);
}

console.log("Sum:", total);`
  },
  {
    id: 'functions',
    title: 'Functions & Return Values',
    category: 'Functions & Stack',
    description: 'Track call stack frame creation, parameter bindings, and function return values.',
    code: `// Function invocation and call stack
function calculateTax(subtotal, rate) {
  let tax = subtotal * rate;
  return tax;
}

function computeOrderTotal(price, quantity) {
  let subtotal = price * quantity;
  let tax = calculateTax(subtotal, 0.1);
  let total = subtotal + tax;
  return total;
}

let orderAmount = computeOrderTotal(25, 4);
console.log("Order Total:", orderAmount);`
  },
  {
    id: 'recursion',
    title: 'Recursion & Call Stack Depth',
    category: 'Functions & Stack',
    description: 'Visualize recursive call stack frames growing and unwinding with return values.',
    code: `// Recursive factorial
function factorial(n) {
  if (n <= 1) {
    return 1;
  }
  let prev = factorial(n - 1);
  return n * prev;
}

let result = factorial(4);
console.log("4! =", result);`
  },
  {
    id: 'closures',
    title: 'Closures & Lexical Scopes',
    category: 'Scoping & Environments',
    description: 'See how inner functions retain access to outer variables even after outer has returned.',
    code: `// Closure retaining outer lexical environment
function createCounter(initial) {
  let count = initial;
  
  function increment(step) {
    count = count + step;
    return count;
  }
  
  return increment;
}

let counterA = createCounter(10);
let a1 = counterA(2);
let a2 = counterA(5);

console.log("Counter A values:", a1, a2);`
  },
  {
    id: 'arrays-objects',
    title: 'Arrays & Heap Objects',
    category: 'Memory & References',
    description: 'Inspect heap object IDs, dynamic property updates, and array elements in simulated memory.',
    code: `// Object and array allocations on the simulated heap
let profile = {
  name: "Alice",
  age: 26,
  skills: ["JavaScript", "TypeScript"]
};

// Mutate object properties
profile.age = 27;
profile.city = "San Francisco";

// Mutate nested array
profile.skills[2] = "WebAssembly";

console.log("Updated Profile:", profile.name, profile.age);`
  },
  {
    id: 'pointer-aliasing',
    title: 'Shared References & Pointer Mutation',
    category: 'Memory & References',
    description: 'The golden rule of references: two variables pointing to the same heap object ID.',
    code: `// Pointer aliasing — shared reference mutation
let original = { title: "Draft", views: 0 };
let referenceCopy = original; // Both point to the exact same heap ID!

// Mutate through the second variable
referenceCopy.views = 150;
referenceCopy.published = true;

// Reading through original reveals the change!
console.log("Original views:", original.views);
console.log("Same reference?", original === referenceCopy);`
  }
];

export const DEFAULT_EXAMPLE = EXAMPLE_PROGRAMS[7].code; // Shared References & Pointer Mutation by default
