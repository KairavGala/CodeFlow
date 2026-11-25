/**
 * CodeFlow Academy — Comprehensive Curriculum
 * 
 * 4 Structured Learning Paths covering CodeFlow's supported deterministic JavaScript subset:
 * 1. JavaScript Foundations (Values, Variables, Expressions, Truthy/Falsy)
 * 2. Control Flow (Conditions, Logical Operators, For Loops, While Loops)
 * 3. Functions (Declarations & Returns, Call Stack & Scopes, Closures, Recursion)
 * 4. Data Structures (Arrays & Indexing, Objects & Properties, Pointer Aliasing, Nested Structures)
 * 
 * Every code snippet is guaranteed 100% compatible with CodeFlow's AST interpreter.
 */

import { LearningPath, Lesson, LearningPathId } from './types.js';

export const LEARNING_PATHS: LearningPath[] = [
  {
    id: 'foundations',
    title: 'JavaScript Foundations',
    subtitle: 'Core Values & Memory Bindings',
    description: 'Master primitive data types, variable declarations (let vs const vs var), expressions, and type coercion.',
    iconName: 'Box',
    color: '#38bdf8',
    bgGradient: 'linear-gradient(135deg, rgba(56, 189, 248, 0.15) 0%, rgba(3, 105, 161, 0.05) 100%)',
    lessonIds: ['foundations-1', 'foundations-2', 'foundations-3', 'foundations-4']
  },
  {
    id: 'control-flow',
    title: 'Control Flow',
    subtitle: 'Decisions & Iteration',
    description: 'Direct the computer through branching decisions, logical operators, and deterministic loop execution.',
    iconName: 'GitBranch',
    color: '#a855f7',
    bgGradient: 'linear-gradient(135deg, rgba(168, 85, 247, 0.15) 0%, rgba(107, 33, 168, 0.05) 100%)',
    lessonIds: ['control-flow-1', 'control-flow-2', 'control-flow-3', 'control-flow-4']
  },
  {
    id: 'functions',
    title: 'Functions & Scope',
    subtitle: 'Call Stacks & Closures',
    description: 'Explore parameters, return mechanisms, lexical scoping, call frame lifecycles, closures, and recursion.',
    iconName: 'Layers',
    color: '#10b981',
    bgGradient: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(4, 120, 87, 0.05) 100%)',
    lessonIds: ['functions-1', 'functions-2', 'functions-3', 'functions-4']
  },
  {
    id: 'data-structures',
    title: 'Data Structures & Memory',
    subtitle: 'Heap Entities & References',
    description: 'Demystify objects and arrays in heap memory, pointer aliasing, mutation side-effects, and nested references.',
    iconName: 'Database',
    color: '#f59e0b',
    bgGradient: 'linear-gradient(135deg, rgba(245, 158, 11, 0.15) 0%, rgba(180, 83, 9, 0.05) 100%)',
    lessonIds: ['data-structures-1', 'data-structures-2', 'data-structures-3', 'data-structures-4']
  }
];

export const ALL_LESSONS: Lesson[] = [
  // =========================================================================
  // PATH 1: FOUNDATIONS
  // =========================================================================
  {
    id: 'foundations-1',
    pathId: 'foundations',
    title: 'Values & Primitive Types',
    description: 'Learn how JavaScript stores numbers, strings, booleans, and null/undefined values in memory.',
    order: 1,
    estimatedMinutes: 5,
    difficulty: 'beginner',
    conceptIntro:
      'In JavaScript, every piece of data is either a primitive value or an object. Primitives are the fundamental atomic units of data: numbers, strings of text, boolean truth flags, and absence indicators.',
    sections: [
      {
        title: 'The Five Core Primitives',
        content:
          'JavaScript provides several fundamental primitive types:\n\n' +
          '- **Number**: Represents both integers and floating-point numbers (e.g., `42`, `3.14`).\n' +
          '- **String**: Sequences of characters enclosed in quotes (e.g., `"Hello"`, `\'CodeFlow\'`).\n' +
          '- **Boolean**: Logical flags that can only be either `true` or `false`.\n' +
          '- **Undefined**: The default value of a variable that has been declared but not assigned a value.\n' +
          '- **Null**: An intentional assignment representing the complete absence of any value.\n\n' +
          'Primitives are **immutable**. When you perform an operation on a primitive, JavaScript produces a brand new value rather than modifying the existing one.'
      },
      {
        title: 'Inspecting Types with typeof',
        content:
          'You can inspect the runtime type of any value using the `typeof` operator. Note the famous historical JavaScript quirk: `typeof null` returns `"object"` despite null being a primitive.',
        codeSnippet:
          'let age = 25;\nlet name = "Alex";\nlet isActive = true;\n\nconsole.log(typeof age);     // "number"\nconsole.log(typeof name);    // "string"\nconsole.log(typeof isActive);// "boolean"',
        callout: {
          type: 'info',
          title: 'Supported Types in CodeFlow',
          text: 'CodeFlow supports Numbers, Strings, Booleans, Null, Undefined, Arrays, and Objects. BigInt and Symbol are omitted to keep execution deterministic.'
        }
      }
    ],
    starterCode:
      '// 1. Primitive Declarations\nlet points = 100;\nlet playerName = "Dev";\nlet isGameOver = false;\nlet bonus;\nlet emptySlot = null;\n\n// 2. Observe their types in console\nconsole.log("Points type:", typeof points);\nconsole.log("Name type:", typeof playerName);\nconsole.log("Status type:", typeof isGameOver);\nconsole.log("Bonus type:", typeof bonus);',
    visualFocus: 'variables',
    commonMistake: {
      title: 'Confusing null and undefined',
      badCode: 'let user;\n// Checking for intentional empty with null\nif (user === null) {\n  console.log("Empty");\n}',
      goodCode: 'let user = null; // Explicitly marked as empty\nif (user === null) {\n  console.log("Empty");\n}',
      explanation:
        'An uninitialized variable has the value `undefined`. If you want to intentionally represent an empty state, assign `null` explicitly.'
    },
    keyTakeaways: [
      'Primitives are stored directly by value, not by reference.',
      'Numbers in JavaScript handle both integers and decimals.',
      '`undefined` means a variable was declared but never assigned.',
      '`null` is an explicit, intentional marker for an empty value.'
    ],
    prediction: {
      id: 'pred-foundations-1',
      type: 'variable_value',
      prompt: 'What will the variable `result` hold after line 4 executes?',
      code: 'let score = 40;\nlet bonus = 15;\nlet result = score + bonus;\nresult;',
      targetVariable: 'result',
      options: [
        { id: 'opt-1', label: '55', value: 55, explanation: 'The addition operator (+) computes 40 + 15 = 55.' },
        { id: 'opt-2', label: '"4015"', value: '4015', explanation: 'Both operands are numbers, so numeric addition occurs rather than string concatenation.' },
        { id: 'opt-3', label: 'undefined', value: undefined, explanation: 'The variable result is initialized with the computed value.' }
      ],
      correctOptionId: 'opt-1',
      explanation: 'Because both score and bonus are Numbers, the + operator performs standard numeric addition.'
    },
    quiz: [
      {
        id: 'quiz-foundations-1-1',
        question: 'What is the default value of a variable declared with `let` without an initial assignment?',
        options: [
          { id: 'q1-a', text: 'null', explanation: 'null must be assigned explicitly.' },
          { id: 'q1-b', text: 'undefined', explanation: 'Correct! JavaScript automatically assigns undefined to uninitialized variables.' },
          { id: 'q1-c', text: '0', explanation: 'JavaScript does not initialize variables to zero.' },
          { id: 'q1-d', text: 'NaN', explanation: 'NaN indicates an invalid numeric computation, not an uninitialized binding.' }
        ],
        correctOptionId: 'q1-b'
      },
      {
        id: 'quiz-foundations-1-2',
        question: 'What does the operator expression `typeof "42"` return?',
        options: [
          { id: 'q2-a', text: '"number"', explanation: 'The value is wrapped in quotes, making it a string literal.' },
          { id: 'q2-b', text: '"string"', explanation: 'Correct! "42" is enclosed in quotes, so typeof evaluates to "string".' },
          { id: 'q2-c', text: 'number', explanation: 'typeof returns a string containing the type name.' },
          { id: 'q2-d', text: '42', explanation: 'typeof returns the type string, not the parsed value.' }
        ],
        correctOptionId: 'q2-b'
      }
    ]
  },

  {
    id: 'foundations-2',
    pathId: 'foundations',
    title: 'Variables: let vs const vs var',
    description: 'Understand variable declaration keywords, reassignment constraints, and scope boundaries.',
    order: 2,
    estimatedMinutes: 6,
    difficulty: 'beginner',
    conceptIntro:
      'Variables are named containers that hold references or primitive values in an environment. Modern JavaScript provides `let` and `const` for block-scoped bindings, while `var` is function-scoped.',
    sections: [
      {
        title: 'Reassignment Rules',
        content:
          '- **let**: Creates a mutable binding. You can assign a new value to it at any time.\n' +
          '- **const**: Creates an immutable binding. Once initialized, the variable identifier cannot be reassigned to a new value.\n' +
          '- **var**: Legacy function-scoped binding. Reassignable, but lacks block-level safety.\n\n' +
          '> Important: `const` prevents **reassigning the variable name**. If the variable holds an object or array, the internal contents can still be mutated!'
      },
      {
        title: 'Block Scope vs Function Scope',
        content:
          'A block is defined by curly braces `{ ... }`. Variables declared with `let` or `const` inside a block cannot be accessed outside of that block.',
        codeSnippet:
          'let count = 10;\ncount = 20; // Allowed: let is reassignable\n\nconst max = 100;\n// max = 101; // Error: Assignment to constant variable\n\nconsole.log(count);'
      }
    ],
    starterCode:
      '// 1. Mutable let binding\nlet level = 1;\nconsole.log("Starting level:", level);\nlevel = level + 1;\nconsole.log("Advanced level:", level);\n\n// 2. Immutable const binding\nconst maxLives = 3;\nconsole.log("Max lives:", maxLives);\n// Try uncommenting the next line to see what happens:\n// maxLives = 4;',
    visualFocus: 'variables',
    commonMistake: {
      title: 'Attempting to reassign a const variable',
      badCode: 'const user = "Alice";\nuser = "Bob"; // Throws TypeError',
      goodCode: 'let user = "Alice";\nuser = "Bob"; // Works correctly',
      explanation: 'Use let when you expect a variable value to change over time, and const when the value should stay constant.'
    },
    keyTakeaways: [
      'Use const by default for values that never need reassignment.',
      'Use let when you know a variable will be reassigned (e.g. counters, accumulators).',
      'const prevents reassignment, but does not freeze object contents.'
    ],
    prediction: {
      id: 'pred-foundations-2',
      type: 'variable_value',
      prompt: 'What will `total` equal after this sequence of reassignments?',
      code: 'let total = 5;\ntotal = total * 2;\ntotal = total + 3;\ntotal;',
      targetVariable: 'total',
      options: [
        { id: 'opt-1', label: '13', value: 13, explanation: '5 * 2 = 10, then 10 + 3 = 13.' },
        { id: 'opt-2', label: '10', value: 10, explanation: 'The final reassignment total = total + 3 was omitted.' },
        { id: 'opt-3', label: '5', value: 5, explanation: 'Variables declared with let update their value upon reassignment.' }
      ],
      correctOptionId: 'opt-1',
      explanation: 'Step 1: total becomes 10 (5 * 2). Step 2: total becomes 13 (10 + 3).'
    },
    quiz: [
      {
        id: 'quiz-foundations-2-1',
        question: 'Which keyword should you use for a counter variable inside a loop that increments on each turn?',
        options: [
          { id: 'q1-a', text: 'const', explanation: 'const cannot be reassigned; incrementing it causes a runtime error.' },
          { id: 'q1-b', text: 'let', explanation: 'Correct! let permits reassignment while keeping clean block scope.' },
          { id: 'q1-c', text: 'static', explanation: 'static is for class members, not local loop counters.' },
          { id: 'q1-d', text: 'val', explanation: 'val is not a JavaScript keyword.' }
        ],
        correctOptionId: 'q1-b'
      },
      {
        id: 'quiz-foundations-2-2',
        question: 'What happens when code attempts to reassign a `const` variable?',
        options: [
          { id: 'q2-a', text: 'The reassignment is ignored silently.', explanation: 'JavaScript does not silently ignore invalid const assignments.' },
          { id: 'q2-b', text: 'A TypeError is thrown immediately.', explanation: 'Correct! Reassigning a constant binding is a fatal runtime TypeError.' },
          { id: 'q2-c', text: 'The variable transforms into a let variable.', explanation: 'Variable bindings cannot dynamically alter their declaration specifier.' },
          { id: 'q2-d', text: 'The old value is appended to the new value.', explanation: 'Constants cannot be modified.' }
        ],
        correctOptionId: 'q2-b'
      }
    ]
  },

  {
    id: 'foundations-3',
    pathId: 'foundations',
    title: 'Expressions & Operators',
    description: 'Master arithmetic operations, strict equality (===), operator precedence, and string concatenation.',
    order: 3,
    estimatedMinutes: 6,
    difficulty: 'beginner',
    conceptIntro:
      'An expression is any valid unit of code that resolves to a value. Operators are symbols that specify mathematical, logical, or comparison operations on one or more expressions.',
    sections: [
      {
        title: 'Strict Equality (===) vs Loose Equality (==)',
        content:
          'Always prefer strict equality (`===`) over loose equality (`==`):\n\n' +
          '- `===` (Strict): Checks both value **and** type without performing implicit type coercion.\n' +
          '- `==` (Loose): Attempts to convert operands to a common type before comparing, which causes subtle bugs.\n\n' +
          'Example:\n' +
          '`5 === "5"` is `false` (number vs string).\n' +
          '`5 == "5"` is `true` (string is coerced to number).'
      },
      {
        title: 'Arithmetic and String Addition (+)',
        content:
          'The `+` operator is overloaded in JavaScript. If either operand is a string, JavaScript converts the other operand to a string and concatenates them.',
        codeSnippet:
          'let x = 10 + 20;       // 30 (Numeric addition)\nlet msg = "Score: " + 30; // "Score: 30" (Concatenation)\nlet mod = 10 % 3;       // 1 (Remainder modulo)\n\nconsole.log(x === 30);  // true'
      }
    ],
    starterCode:
      'let a = 15;\nlet b = 4;\n\nlet sum = a + b;\nlet difference = a - b;\nlet product = a * b;\nlet quotient = a / b;\nlet remainder = a % b;\n\nconsole.log("Sum:", sum);\nconsole.log("Remainder:", remainder);\nconsole.log("Strict check:", a === 15);',
    visualFocus: 'variables',
    commonMistake: {
      title: 'Accidental string concatenation with +',
      badCode: 'let val = "10" + 5;\nconsole.log(val); // "105", not 15!',
      goodCode: 'let val = 10 + 5;\nconsole.log(val); // 15',
      explanation: 'When one operand is a string, the + operator converts the number to a string and concatenates.'
    },
    keyTakeaways: [
      'Always use === and !== to avoid unexpected type coercion.',
      'The modulo operator (%) yields the remainder of division.',
      'The + operator concatenates strings if either side is a string.'
    ],
    prediction: {
      id: 'pred-foundations-3',
      type: 'variable_value',
      prompt: 'What will `text` contain after this expression evaluates?',
      code: 'let greeting = "Items: ";\nlet count = 3 + 2;\nlet text = greeting + count;\ntext;',
      targetVariable: 'text',
      options: [
        { id: 'opt-1', label: '"Items: 5"', value: 'Items: 5', explanation: '3 + 2 is evaluated first to 5, then concatenated with "Items: ".' },
        { id: 'opt-2', label: '"Items: 32"', value: 'Items: 32', explanation: 'count was computed as 3 + 2 = 5 before concatenation.' },
        { id: 'opt-3', label: '5', value: 5, explanation: 'text stores the result of string concatenation.' }
      ],
      correctOptionId: 'opt-1',
      explanation: 'The variable count evaluates to the number 5. Concatenating "Items: " + 5 produces "Items: 5".'
    },
    quiz: [
      {
        id: 'quiz-foundations-3-1',
        question: 'What is the evaluated result of `7 % 3` in JavaScript?',
        options: [
          { id: 'q1-a', text: '1', explanation: 'Correct! 7 divided by 3 is 2 with a remainder of 1.' },
          { id: 'q1-b', text: '2', explanation: '2 is the integer quotient, not the remainder.' },
          { id: 'q1-c', text: '2.33', explanation: 'The % operator returns the remainder, not the fractional quotient.' },
          { id: 'q1-d', text: '0', explanation: '7 is not evenly divisible by 3.' }
        ],
        correctOptionId: 'q1-a'
      },
      {
        id: 'quiz-foundations-3-2',
        question: 'Why does `10 === "10"` evaluate to `false`?',
        options: [
          { id: 'q2-a', text: 'Because their values are different.', explanation: 'Their string representations are the same.' },
          { id: 'q2-b', text: 'Because strict equality requires both value AND type to match.', explanation: 'Correct! 10 is a number and "10" is a string, so strict equality rejects it.' },
          { id: 'q2-c', text: 'Because numbers cannot be compared to text.', explanation: 'They can be compared; the comparison simply evaluates to false.' },
          { id: 'q2-d', text: 'It actually evaluates to true.', explanation: 'Loose equality (==) evaluates to true, but strict equality (===) is false.' }
        ],
        correctOptionId: 'q2-b'
      }
    ]
  },

  {
    id: 'foundations-4',
    pathId: 'foundations',
    title: 'Type Coercion & Truthy / Falsy',
    description: 'Learn how JavaScript converts values in boolean contexts and identify all falsy values.',
    order: 4,
    estimatedMinutes: 7,
    difficulty: 'beginner',
    conceptIntro:
      'In JavaScript, every value is inherently either truthy or falsy when evaluated in a boolean context (such as an `if` condition). Understanding what coerces to false prevents common logical bugs.',
    sections: [
      {
        title: 'The Falsy Values',
        content:
          'There are only a few values in JavaScript that evaluate to `false` when cast to boolean:\n\n' +
          '- `false` (the boolean itself)\n' +
          '- `0` and `-0` (numeric zero)\n' +
          '- `""` (empty string)\n' +
          '- `null`\n' +
          '- `undefined`\n' +
          '- `NaN` (Not-a-Number)\n\n' +
          '**Everything else is truthy!** This includes `[]` (empty arrays), `{}` (empty objects), `"0"` (non-empty string), and `"false"` (non-empty string).'
      },
      {
        title: 'Boolean Contexts',
        content:
          'When you place a value in an `if` statement or use the logical NOT (`!`) operator, JavaScript automatically coerces the value to a boolean.',
        codeSnippet:
          'let itemsCount = 0;\nif (itemsCount) {\n  console.log("Has items");\n} else {\n  console.log("No items"); // Executes because 0 is falsy!\n}'
      }
    ],
    starterCode:
      'let username = "";\nlet score = 0;\nlet loggedIn = true;\n\n// 1. Testing an empty string (falsy)\nif (username) {\n  console.log("User:", username);\n} else {\n  console.log("Username is empty!");\n}\n\n// 2. Testing numeric zero (falsy)\nif (score) {\n  console.log("Score is positive");\n} else {\n  console.log("Score is zero!");\n}',
    visualFocus: 'control-flow',
    commonMistake: {
      title: 'Assuming empty arrays or objects are falsy',
      badCode: 'let items = [];\nif (items) {\n  // In JS, [] is an object reference and is TRUTHY!\n  console.log("Items exist!");\n}',
      goodCode: 'let items = [];\nif (items.length > 0) {\n  console.log("Items exist!");\n}',
      explanation: 'All objects and arrays are truthy in JavaScript, even if they have 0 elements. Check .length > 0 instead.'
    },
    keyTakeaways: [
      'Only 0, "", null, undefined, NaN, and false are falsy.',
      'All objects and arrays are truthy, even empty ones ([] and {}).',
      'The double NOT (!!) converts any value into its boolean equivalent.'
    ],
    prediction: {
      id: 'pred-foundations-4',
      type: 'branch_taken',
      prompt: 'Which branch will execute when `stock` has the value 0?',
      code: 'let stock = 0;\nlet message;\nif (stock) {\n  message = "In Stock";\n} else {\n  message = "Out of Stock";\n}\nmessage;',
      options: [
        { id: 'opt-1', label: '"In Stock" (if branch)', value: 'if', explanation: 'stock is 0, which is falsy.' },
        { id: 'opt-2', label: '"Out of Stock" (else branch)', value: 'else', explanation: 'Correct! 0 is a falsy value, so the condition evaluates to false and jumps to the else branch.' }
      ],
      correctOptionId: 'opt-2',
      explanation: 'In JavaScript, the number 0 is falsy. Therefore, the if condition fails and the else branch runs.'
    },
    quiz: [
      {
        id: 'quiz-foundations-4-1',
        question: 'Which of the following values is TRUTHY in JavaScript?',
        options: [
          { id: 'q1-a', text: '"" (empty string)', explanation: 'An empty string is falsy.' },
          { id: 'q1-b', text: '0', explanation: '0 is falsy.' },
          { id: 'q1-c', text: '"0" (string containing zero)', explanation: 'Correct! Non-empty strings are always truthy, even if they contain the character "0".' },
          { id: 'q1-d', text: 'undefined', explanation: 'undefined is falsy.' }
        ],
        correctOptionId: 'q1-c'
      },
      {
        id: 'quiz-foundations-4-2',
        question: 'What does the expression `!true` evaluate to?',
        options: [
          { id: 'q2-a', text: 'false', explanation: 'Correct! The unary logical NOT operator (!) inverts truth value.' },
          { id: 'q2-b', text: 'true', explanation: '! inverts the boolean.' },
          { id: 'q2-c', text: 'undefined', explanation: '! always returns a boolean.' },
          { id: 'q2-d', text: 'null', explanation: '! always returns a boolean.' }
        ],
        correctOptionId: 'q2-a'
      }
    ]
  },

  // =========================================================================
  // PATH 2: CONTROL FLOW
  // =========================================================================
  {
    id: 'control-flow-1',
    pathId: 'control-flow',
    title: 'Conditions & If / Else Branching',
    description: 'Learn how programs make decisions using if, else if, and else branching logic.',
    order: 1,
    estimatedMinutes: 6,
    difficulty: 'beginner',
    conceptIntro:
      'Control flow determines the order in which individual statements and instructions are executed. Conditional statements allow code to choose between alternative paths based on runtime values.',
    sections: [
      {
        title: 'Exclusive Execution Paths',
        content:
          'An `if` statement evaluates a condition expression:\n\n' +
          '- If the condition evaluates to truthy, the `then` block executes.\n' +
          '- If false, JavaScript tests any subsequent `else if` conditions in order.\n' +
          '- If no conditions match, the optional `else` block executes.\n\n' +
          'Only **one** branch in a single `if / else if / else` ladder will ever run.'
      },
      {
        title: 'Visualizing Branch Decisions',
        content:
          'When stepping through an `if` statement in CodeFlow, you can watch the condition light up and see the execution pointer route directly into the matching block.',
        codeSnippet:
          'let score = 85;\nlet grade;\n\nif (score >= 90) {\n  grade = "A";\n} else if (score >= 80) {\n  grade = "B"; // Matches and executes\n} else {\n  grade = "C";\n}'
      }
    ],
    starterCode:
      'let temperature = 22;\nlet advisory;\n\nif (temperature > 30) {\n  advisory = "Stay hydrated, it is hot!";\n} else if (temperature >= 18) {\n  advisory = "Pleasant weather outside.";\n} else {\n  advisory = "Bring a warm jacket.";\n}\n\nconsole.log("Advisory:", advisory);',
    visualFocus: 'control-flow',
    commonMistake: {
      title: 'Using single = (assignment) instead of === (equality)',
      badCode: 'let active = false;\nif (active = true) { // Reassigns active to true!\n  console.log("Active");\n}',
      goodCode: 'let active = false;\nif (active === true) { // Compares values\n  console.log("Active");\n}',
      explanation: 'A single equals sign (=) assigns a value. Triple equals (===) tests for equality.'
    },
    keyTakeaways: [
      'Conditions evaluate to true or false to select an execution branch.',
      'Only the first matching branch in an if-else chain executes.',
      'The else clause acts as a fallback when no previous conditions were met.'
    ],
    prediction: {
      id: 'pred-control-flow-1',
      type: 'variable_value',
      prompt: 'What will `category` be when `age` is 16?',
      code: 'let age = 16;\nlet category;\nif (age >= 18) {\n  category = "Adult";\n} else if (age >= 13) {\n  category = "Teen";\n} else {\n  category = "Child";\n}\ncategory;',
      targetVariable: 'category',
      options: [
        { id: 'opt-1', label: '"Adult"', value: 'Adult', explanation: '16 is not >= 18.' },
        { id: 'opt-2', label: '"Teen"', value: 'Teen', explanation: 'Correct! 16 >= 18 is false, so it checks 16 >= 13, which is true.' },
        { id: 'opt-3', label: '"Child"', value: 'Child', explanation: 'The else branch is only reached if age < 13.' }
      ],
      correctOptionId: 'opt-2',
      explanation: 'The first condition (age >= 18) is false. The second condition (age >= 13) is true, setting category to "Teen".'
    },
    quiz: [
      {
        id: 'quiz-control-flow-1-1',
        question: 'In an `if ... else if ... else` structure, how many blocks can execute?',
        options: [
          { id: 'q1-a', text: 'At most one block', explanation: 'Correct! The ladder is mutually exclusive; execution stops after the first true condition.' },
          { id: 'q1-b', text: 'All blocks whose conditions are true', explanation: 'In an if/else if chain, only the first matching block executes.' },
          { id: 'q1-c', text: 'At least two blocks', explanation: 'Only one branch executes.' },
          { id: 'q1-d', text: 'Both the if and else block', explanation: 'The else block only runs if the if condition failed.' }
        ],
        correctOptionId: 'q1-a'
      },
      {
        id: 'quiz-control-flow-1-2',
        question: 'What is the purpose of the `else` clause?',
        options: [
          { id: 'q2-a', text: 'To loop back to the beginning.', explanation: 'else does not loop; while/for loop.' },
          { id: 'q2-b', text: 'To specify code that runs when all preceding conditions evaluate to false.', explanation: 'Correct! else is the default fallback branch.' },
          { id: 'q2-c', text: 'To terminate the program immediately.', explanation: 'return or throw terminate; else provides alternative code.' },
          { id: 'q2-d', text: 'To test a secondary condition.', explanation: 'else if tests a secondary condition; else takes no condition.' }
        ],
        correctOptionId: 'q2-b'
      }
    ]
  },

  {
    id: 'control-flow-2',
    pathId: 'control-flow',
    title: 'Logical Operators & Short-Circuiting',
    description: 'Combine multiple conditions using && (AND), || (OR), and ! (NOT), and leverage short-circuit evaluation.',
    order: 2,
    estimatedMinutes: 7,
    difficulty: 'beginner',
    conceptIntro:
      'Logical operators allow you to construct compound boolean conditions. Crucially, JavaScript evaluates them using "short-circuiting", which skips evaluating the second operand whenever the outcome is already guaranteed.',
    sections: [
      {
        title: 'The Three Logical Operators',
        content:
          '- **`&&` (Logical AND)**: Returns true only if **both** operands are truthy.\n' +
          '- **`||` (Logical OR)**: Returns true if **at least one** operand is truthy.\n' +
          '- **`!` (Logical NOT)**: Inverts the truth value of the operand.'
      },
      {
        title: 'Short-Circuit Evaluation',
        content:
          'Because JavaScript evaluates from left to right:\n\n' +
          '- For `A && B`: If `A` is falsy, the whole expression must be false. JavaScript **never evaluates `B`**!\n' +
          '- For `A || B`: If `A` is truthy, the whole expression must be true. JavaScript **never evaluates `B`**!\n\n' +
          'This is often used to safely check that a variable exists before reading properties.',
        codeSnippet:
          'let user = null;\n// Safe: if user is null, user.name is never evaluated!\nif (user !== null && user.name === "Alice") {\n  console.log("Welcome Alice");\n}'
      }
    ],
    starterCode:
      'let isLoggedIn = true;\nlet hasAdminRole = false;\nlet isOwner = true;\n\n// 1. Combining with OR (||)\nlet canEdit = hasAdminRole || isOwner;\nconsole.log("Can edit document:", canEdit);\n\n// 2. Combining with AND (&&)\nlet canPublish = isLoggedIn && hasAdminRole;\nconsole.log("Can publish live:", canPublish);',
    visualFocus: 'control-flow',
    commonMistake: {
      title: 'Forgetting operator precedence between && and ||',
      badCode: 'let a = false;\nlet b = true;\nlet c = true;\n// && has higher precedence than ||\nlet res = a && b || c;',
      goodCode: 'let res = (a && b) || c; // Always use parentheses for clarity',
      explanation: 'Logical AND (&&) has higher precedence than logical OR (||). Group compound expressions with parentheses.'
    },
    keyTakeaways: [
      '&& requires both operands to be truthy.',
      '|| requires only one operand to be truthy.',
      'Short-circuiting stops evaluation as soon as the result is determined.'
    ],
    prediction: {
      id: 'pred-control-flow-2',
      type: 'variable_value',
      prompt: 'What will `canAccess` evaluate to?',
      code: 'let hasTicket = true;\nlet isVip = false;\nlet canAccess = isVip || hasTicket;\ncanAccess;',
      targetVariable: 'canAccess',
      options: [
        { id: 'opt-1', label: 'true', value: true, explanation: 'Correct! Because hasTicket is true, the OR (||) expression resolves to true.' },
        { id: 'opt-2', label: 'false', value: false, explanation: 'isVip is false, but hasTicket is true. With ||, only one needs to be true.' },
        { id: 'opt-3', label: 'undefined', value: undefined, explanation: 'Logical operators always return evaluated operands.' }
      ],
      correctOptionId: 'opt-1',
      explanation: 'With the logical OR operator (||), if either operand is true, the result is true.'
    },
    quiz: [
      {
        id: 'quiz-control-flow-2-1',
        question: 'Under what circumstance will JavaScript skip evaluating the second operand in `A && B`?',
        options: [
          { id: 'q1-a', text: 'When A is falsy', explanation: 'Correct! If A is falsy, the AND condition can never be true, so B is skipped.' },
          { id: 'q1-b', text: 'When A is truthy', explanation: 'If A is truthy, JavaScript must evaluate B to determine if both are true.' },
          { id: 'q1-c', text: 'When B is undefined', explanation: 'B has not been evaluated yet at this point.' },
          { id: 'q1-d', text: 'JavaScript never skips evaluating operands', explanation: 'JavaScript implements short-circuit evaluation for && and ||.' }
        ],
        correctOptionId: 'q1-a'
      },
      {
        id: 'quiz-control-flow-2-2',
        question: 'What is the result of `!(true && false)`?',
        options: [
          { id: 'q2-a', text: 'true', explanation: 'Correct! (true && false) evaluates to false. Inverting false with ! yields true.' },
          { id: 'q2-b', text: 'false', explanation: '(true && false) is false, but ! inverts it.' },
          { id: 'q2-c', text: 'undefined', explanation: 'Logical expressions evaluate to booleans.' },
          { id: 'q2-d', text: 'NaN', explanation: 'Boolean logic does not produce NaN.' }
        ],
        correctOptionId: 'q2-a'
      }
    ]
  },

  {
    id: 'control-flow-3',
    pathId: 'control-flow',
    title: 'For Loops & Iteration Mechanics',
    description: 'Master loop initialization, boundary condition checks, loop counters, and iteration tracking.',
    order: 3,
    estimatedMinutes: 7,
    difficulty: 'beginner',
    conceptIntro:
      'Loops allow you to repeat a block of code multiple times. A `for` loop packages loop variable initialization, condition checking, and loop step updates into a single concise header.',
    sections: [
      {
        title: 'The Anatomy of a For Loop',
        content:
          'A `for` loop statement has three control parts separated by semicolons:\n\n' +
          '```javascript\nfor (initialization; condition; increment) {\n  // loop body\n}\n```\n\n' +
          '1. **Initialization** (`let i = 0`): Executes exactly once before the loop starts.\n' +
          '2. **Condition** (`i < 5`): Evaluated before every iteration. If true, the body runs. If false, the loop terminates.\n' +
          '3. **Increment** (`i++` or `i = i + 1`): Executes after every iteration body completes.'
      },
      {
        title: 'Tracking Iterations Step-by-Step',
        content:
          'Watch the loop counter variable in CodeFlow’s timeline. You can observe each discrete pass and see the exact moment the condition fails and loop execution exits.',
        codeSnippet:
          'let sum = 0;\nfor (let i = 1; i <= 3; i++) {\n  sum = sum + i;\n}\nconsole.log(sum); // 6 (1 + 2 + 3)'
      }
    ],
    starterCode:
      '// Accumulating total with a for loop\nlet total = 0;\nlet iterations = 0;\n\nfor (let i = 0; i < 4; i++) {\n  total = total + (i * 10);\n  iterations = iterations + 1;\n  console.log("Iteration:", i, "Current total:", total);\n}\n\nconsole.log("Final total:", total);',
    visualFocus: 'control-flow',
    commonMistake: {
      title: 'Off-by-one errors with loop boundaries',
      badCode: 'let arr = [10, 20, 30];\n// Accesses index 3 which is undefined!\nfor (let i = 0; i <= arr.length; i++) {\n  console.log(arr[i]);\n}',
      goodCode: 'for (let i = 0; i < arr.length; i++) {\n  console.log(arr[i]);\n}',
      explanation: 'Arrays are 0-indexed. An array with 3 elements has valid indices 0, 1, and 2. Use i < arr.length.'
    },
    keyTakeaways: [
      'The loop condition is tested before each iteration runs.',
      'The update expression runs after each iteration body finishes.',
      'Off-by-one boundary errors occur when mixing < with <=.'
    ],
    prediction: {
      id: 'pred-control-flow-3',
      type: 'loop_iterations',
      prompt: 'How many times will the body of this loop execute?',
      code: 'let count = 0;\nfor (let i = 0; i < 3; i++) {\n  count = count + 1;\n}\ncount;',
      options: [
        { id: 'opt-1', label: '3 iterations (i = 0, 1, 2)', value: 3, explanation: 'Correct! The loop runs for i = 0, i = 1, and i = 2. When i reaches 3, 3 < 3 is false and it stops.' },
        { id: 'opt-2', label: '4 iterations (i = 0, 1, 2, 3)', value: 4, explanation: 'i < 3 terminates when i becomes 3, so i = 3 never executes the body.' },
        { id: 'opt-3', label: '2 iterations', value: 2, explanation: '0, 1, and 2 are 3 full iterations.' }
      ],
      correctOptionId: 'opt-1',
      explanation: 'The loop executes for i = 0, 1, and 2 (a total of 3 times). At i = 3, the condition (3 < 3) is false.'
    },
    quiz: [
      {
        id: 'quiz-control-flow-3-1',
        question: 'When is the increment step (`i++`) of a for loop executed?',
        options: [
          { id: 'q1-a', text: 'Before the condition is checked for the first time', explanation: 'Initialization runs before the first condition check, not increment.' },
          { id: 'q1-b', text: 'At the end of each iteration of the loop body', explanation: 'Correct! The increment runs immediately after the loop body finishes.' },
          { id: 'q1-c', text: 'Simultaneously with the condition check', explanation: 'The increment is sequential after the body.' },
          { id: 'q1-d', text: 'Only when the loop terminates', explanation: 'The increment runs every single turn.' }
        ],
        correctOptionId: 'q1-b'
      },
      {
        id: 'quiz-control-flow-3-2',
        question: 'What is the final value of `sum` in `let sum = 0; for (let i = 0; i < 3; i++) { sum = sum + 2; }`?',
        options: [
          { id: 'q2-a', text: '6', explanation: 'Correct! 3 iterations * 2 = 6.' },
          { id: 'q2-b', text: '4', explanation: 'The loop runs 3 times (i = 0, 1, 2), not 2.' },
          { id: 'q2-c', text: '8', explanation: 'The loop stops before i reaches 3.' },
          { id: 'q2-d', text: '2', explanation: 'sum accumulates across all iterations.' }
        ],
        correctOptionId: 'q2-a'
      }
    ]
  },

  {
    id: 'control-flow-4',
    pathId: 'control-flow',
    title: 'While Loops & Termination Conditions',
    description: 'Learn when to choose while loops over for loops, and how to avoid infinite loops.',
    order: 4,
    estimatedMinutes: 6,
    difficulty: 'beginner',
    conceptIntro:
      'A `while` loop continues executing as long as its condition remains truthy. It is ideal when you do not know in advance how many iterations will be required before a condition is met.',
    sections: [
      {
        title: 'While Loop Mechanics',
        content:
          'A while loop has a simple syntax:\n\n' +
          '```javascript\nwhile (condition) {\n  // runs repeatedly while condition is truthy\n}\n```\n\n' +
          'Before every iteration, JavaScript checks `condition`. If it evaluates to `true`, the body executes. If `false`, execution immediately jumps past the loop block.'
      },
      {
        title: 'Preventing Infinite Loops',
        content:
          'If the loop condition never becomes false, the loop will run forever! CodeFlow includes automated resource protection (default: 10,000 instructions) to halt infinite execution safely.',
        codeSnippet:
          'let balance = 100;\nwhile (balance > 25) {\n  balance = balance - 20; // Modifies condition state\n}\nconsole.log(balance); // 20'
      }
    ],
    starterCode:
      '// Halving a number until it drops to 1\nlet value = 32;\nlet steps = 0;\n\nwhile (value > 1) {\n  value = value / 2;\n  steps = steps + 1;\n  console.log("Step:", steps, "Value:", value);\n}\n\nconsole.log("Done! Final steps:", steps);',
    visualFocus: 'control-flow',
    commonMistake: {
      title: 'Forgetting to update the loop condition variable',
      badCode: 'let n = 5;\nwhile (n > 0) {\n  console.log(n);\n  // Forgot n = n - 1! Infinite loop!\n}',
      goodCode: 'let n = 5;\nwhile (n > 0) {\n  console.log(n);\n  n = n - 1;\n}',
      explanation: 'Every while loop must ensure that its condition eventually becomes false on some iteration.'
    },
    keyTakeaways: [
      'Use while loops when the number of iterations depends on runtime conditions.',
      'The condition is evaluated before every single iteration.',
      'Always ensure progress toward termination inside the loop body.'
    ],
    prediction: {
      id: 'pred-control-flow-4',
      type: 'variable_value',
      prompt: 'What will `energy` equal when this while loop terminates?',
      code: 'let energy = 10;\nwhile (energy > 3) {\n  energy = energy - 3;\n}\nenergy;',
      targetVariable: 'energy',
      options: [
        { id: 'opt-1', label: '1', value: 1, explanation: 'Correct! 10 -> 7 -> 4 -> 1. At 1, (1 > 3) is false and the loop terminates.' },
        { id: 'opt-2', label: '4', value: 4, explanation: 'When energy was 4, (4 > 3) was still true, so it subtracted 3 again to reach 1.' },
        { id: 'opt-3', label: '0', value: 0, explanation: 'Energy decreases by 3 each time: 10, 7, 4, 1.' }
      ],
      correctOptionId: 'opt-1',
      explanation: 'Iteration 1: 10 - 3 = 7. Iteration 2: 7 - 3 = 4. Iteration 3: 4 - 3 = 1. Since 1 > 3 is false, the loop stops.'
    },
    quiz: [
      {
        id: 'quiz-control-flow-4-1',
        question: 'What happens if a while loop condition is `false` on the very first evaluation?',
        options: [
          { id: 'q1-a', text: 'The loop body never executes at all', explanation: 'Correct! Because the condition is checked first, a false condition skips the body completely.' },
          { id: 'q1-b', text: 'The loop executes exactly once', explanation: 'do-while executes once; a while loop checks the condition before running.' },
          { id: 'q1-c', text: 'A syntax error is thrown', explanation: 'A false condition is valid and simply exits the loop.' },
          { id: 'q1-d', text: 'It runs in reverse', explanation: 'Loops never run in reverse automatically.' }
        ],
        correctOptionId: 'q1-a'
      },
      {
        id: 'quiz-control-flow-4-2',
        question: 'Which statement immediately exits a loop regardless of the condition?',
        options: [
          { id: 'q2-a', text: 'continue', explanation: 'continue skips the rest of the current iteration, but does not exit the loop.' },
          { id: 'q2-b', text: 'break', explanation: 'Correct! break exits the enclosing loop immediately.' },
          { id: 'q2-c', text: 'stop', explanation: 'stop is not a JavaScript keyword.' },
          { id: 'q2-d', text: 'exit', explanation: 'exit is not a JavaScript keyword.' }
        ],
        correctOptionId: 'q2-b'
      }
    ]
  },

  // =========================================================================
  // PATH 3: FUNCTIONS & SCOPE
  // =========================================================================
  {
    id: 'functions-1',
    pathId: 'functions',
    title: 'Function Declarations & Returns',
    description: 'Learn how to encapsulate reusable logic, pass input arguments, and return computed results.',
    order: 1,
    estimatedMinutes: 6,
    difficulty: 'beginner',
    conceptIntro:
      'Functions are fundamental building blocks in JavaScript. A function packages a sequence of statements to perform a task or compute a value, which can then be invoked repeatedly with different arguments.',
    sections: [
      {
        title: 'Parameters and Arguments',
        content:
          '- **Parameters**: The named variable placeholders listed in the function declaration definition.\n' +
          '- **Arguments**: The actual concrete values passed into the function when you invoke it.\n\n' +
          '```javascript\nfunction add(a, b) { // a and b are parameters\n  return a + b;\n}\nadd(10, 25);         // 10 and 25 are arguments\n```'
      },
      {
        title: 'The Return Statement',
        content:
          'The `return` statement specifies the value that the function call resolves to. It also immediately stops function execution and returns control to the caller. If a function reaches its end without a return statement, it implicitly returns `undefined`.',
        codeSnippet:
          'function calculateDiscount(price, rate) {\n  if (price < 50) {\n    return 0; // Return early\n  }\n  return price * rate;\n}\n\nlet discount = calculateDiscount(100, 0.1); // 10'
      }
    ],
    starterCode:
      'function computeArea(width, height) {\n  let area = width * height;\n  return area;\n}\n\nlet roomA = computeArea(5, 4);\nlet roomB = computeArea(3, 6);\n\nconsole.log("Room A Area:", roomA);\nconsole.log("Room B Area:", roomB);',
    visualFocus: 'call-stack',
    commonMistake: {
      title: 'Forgetting the return keyword',
      badCode: 'function square(x) {\n  let res = x * x;\n  // Forgot return res!\n}\nlet result = square(5); // result is undefined!',
      goodCode: 'function square(x) {\n  let res = x * x;\n  return res;\n}\nlet result = square(5); // result is 25',
      explanation: 'Without an explicit return statement, JavaScript functions return undefined by default.'
    },
    keyTakeaways: [
      'Parameters act as local variables initialized with the passed arguments.',
      'The return statement terminates execution inside the function immediately.',
      'Functions without a return statement return undefined.'
    ],
    prediction: {
      id: 'pred-functions-1',
      type: 'return_value',
      prompt: 'What value does `multiplyAndAdd(3, 4, 2)` return?',
      code: 'function multiplyAndAdd(a, b, c) {\n  let product = a * b;\n  return product + c;\n}\nmultiplyAndAdd(3, 4, 2);',
      options: [
        { id: 'opt-1', label: '14', value: 14, explanation: 'Correct! 3 * 4 = 12, then 12 + 2 = 14.' },
        { id: 'opt-2', label: '18', value: 18, explanation: '3 * (4 + 2) would be 18, but multiplication happens first.' },
        { id: 'opt-3', label: 'undefined', value: undefined, explanation: 'The function explicitly returns the sum.' }
      ],
      correctOptionId: 'opt-1',
      explanation: 'product is 3 * 4 = 12. The return statement returns 12 + 2 = 14.'
    },
    quiz: [
      {
        id: 'quiz-functions-1-1',
        question: 'What is returned by a function that has no `return` statement?',
        options: [
          { id: 'q1-a', text: 'null', explanation: 'null must be explicitly returned.' },
          { id: 'q1-b', text: 'undefined', explanation: 'Correct! Default return value in JavaScript is undefined.' },
          { id: 'q1-c', text: '0', explanation: 'JavaScript does not default to 0.' },
          { id: 'q1-d', text: 'void', explanation: 'void is an operator, not a value.' }
        ],
        correctOptionId: 'q1-b'
      },
      {
        id: 'quiz-functions-1-2',
        question: 'What happens to statements written after a `return` statement inside the same block?',
        options: [
          { id: 'q2-a', text: 'They execute after the caller finishes', explanation: 'return terminates the function frame immediately.' },
          { id: 'q2-b', text: 'They are unreachable and will never execute', explanation: 'Correct! return exits the function immediately.' },
          { id: 'q2-c', text: 'They run in background threads', explanation: 'JavaScript execution is single-threaded.' },
          { id: 'q2-d', text: 'They throw a syntax error', explanation: 'Unreachable code is valid syntax, but will not run.' }
        ],
        correctOptionId: 'q2-b'
      }
    ]
  },

  {
    id: 'functions-2',
    pathId: 'functions',
    title: 'Call Stack & Lexical Scope',
    description: 'Understand how function call frames stack up in memory and how variable lookup resolves through scopes.',
    order: 2,
    estimatedMinutes: 7,
    difficulty: 'intermediate',
    conceptIntro:
      'Whenever a function is invoked, JavaScript pushes a new execution context (call frame) onto the Call Stack. Each frame maintains its own local variables. When the function returns, its frame is popped off the stack.',
    sections: [
      {
        title: 'The Call Stack Lifecycle',
        content:
          '1. Calling `funcA()` creates a new stack frame and pushes it to the top of the stack.\n' +
          '2. If `funcA()` calls `funcB()`, `funcB` is pushed on top of `funcA`.\n' +
          '3. When `funcB` finishes, its frame is popped off, returning execution to `funcA`.\n' +
          '4. When `funcA` finishes, it is popped off, returning to the global context.'
      },
      {
        title: 'Scope Resolution',
        content:
          'Inner scopes can look up and read variables declared in outer enclosing scopes (lexical scope). However, outer scopes cannot see local variables declared inside inner functions!',
        codeSnippet:
          'let globalMsg = "Global";\n\nfunction outer() {\n  let outerMsg = "Outer";\n  \n  function inner() {\n    let innerMsg = "Inner";\n    console.log(globalMsg); // Accessible\n    console.log(outerMsg);  // Accessible\n  }\n  inner();\n  // console.log(innerMsg); // Error! Not accessible\n}'
      }
    ],
    starterCode:
      'let systemName = "CodeFlow";\n\nfunction processItem(id) {\n  let prefix = "ITEM-";\n  let fullCode = prefix + id;\n  return fullCode;\n}\n\nfunction startPipeline() {\n  let step = 1;\n  let codeA = processItem(101);\n  let codeB = processItem(102);\n  return codeA;\n}\n\nlet activeCode = startPipeline();\nconsole.log("System:", systemName, "Active:", activeCode);',
    visualFocus: 'call-stack',
    commonMistake: {
      title: 'Trying to access a local variable from an outer scope',
      badCode: 'function calculate() {\n  let secret = 42;\n}\ncalculate();\nconsole.log(secret); // ReferenceError: secret is not defined!',
      goodCode: 'function calculate() {\n  let secret = 42;\n  return secret;\n}\nlet result = calculate();\nconsole.log(result); // 42',
      explanation: 'Variables declared inside a function are local to that function and cease to exist outside its call frame.'
    },
    keyTakeaways: [
      'The call stack follows a Last-In, First-Out (LIFO) order.',
      'Local variables are created when a function is entered and discarded when it exits.',
      'Inner functions have access to variables in their parent scopes.'
    ],
    prediction: {
      id: 'pred-functions-2',
      type: 'variable_value',
      prompt: 'What will `x` equal in the global scope after this code finishes?',
      code: 'let x = 10;\nfunction test() {\n  let x = 99; // Shadows global x\n  return x;\n}\ntest();\nx;',
      targetVariable: 'x',
      options: [
        { id: 'opt-1', label: '10', value: 10, explanation: 'Correct! The let inside test() declares a local variable that shadows x only inside the function. Global x remains 10.' },
        { id: 'opt-2', label: '99', value: 99, explanation: 'let x inside test creates a separate local variable, leaving global x unchanged.' },
        { id: 'opt-3', label: 'undefined', value: undefined, explanation: 'Global x was initialized to 10 and was not modified.' }
      ],
      correctOptionId: 'opt-1',
      explanation: 'The declaration `let x = 99` inside `test` creates a brand new local binding. It shadows the global `x`, but does not reassign it.'
    },
    quiz: [
      {
        id: 'quiz-functions-2-1',
        question: 'What data structure manages active function executions in JavaScript?',
        options: [
          { id: 'q1-a', text: 'Call Queue (FIFO)', explanation: 'The event loop uses a queue for tasks, but active function execution uses a stack.' },
          { id: 'q1-b', text: 'Call Stack (LIFO)', explanation: 'Correct! The call stack pushes new frames on invocation and pops them on return.' },
          { id: 'q1-c', text: 'Binary Search Tree', explanation: 'Execution contexts are stored in a stack.' },
          { id: 'q1-d', text: 'Linked Map', explanation: 'Call frames are managed via a stack.' }
        ],
        correctOptionId: 'q1-b'
      },
      {
        id: 'quiz-functions-2-2',
        question: 'Can an outer parent function access variables declared inside its child inner function?',
        options: [
          { id: 'q2-a', text: 'Yes, always', explanation: 'Outer functions cannot see child locals.' },
          { id: 'q2-b', text: 'No, lexical scoping only allows inner scopes to read outer scopes', explanation: 'Correct! Scope lookup flows outward, never inward.' },
          { id: 'q2-c', text: 'Only if declared with var', explanation: 'var is scoped to its enclosing function, not outside it.' },
          { id: 'q2-d', text: 'Only if the child function returns them', explanation: 'The caller only receives the returned value, not scope access.' }
        ],
        correctOptionId: 'q2-b'
      }
    ]
  },

  {
    id: 'functions-3',
    pathId: 'functions',
    title: 'Closures & Retained State',
    description: 'Discover how functions remember and retain access to variables from their parent scope even after the parent returns.',
    order: 3,
    estimatedMinutes: 8,
    difficulty: 'intermediate',
    conceptIntro:
      'A closure is the combination of a function bundled together with references to its surrounding lexical environment. Closures allow an inner function to retain access to an outer function’s variables even after the outer function has returned!',
    sections: [
      {
        title: 'How Closures Work',
        content:
          'Normally, when a function returns, its local variables are destroyed. However, if an inner function is returned and maintains a reference to those outer variables, JavaScript preserves that lexical environment in memory.\n\n' +
          'This provides a clean mechanism to create private, encapsulated state in JavaScript without using global variables.'
      },
      {
        title: 'A Classic Counter Closure',
        content:
          'In this example, `count` is completely private. Only the returned inner function can read or increment it!',
        codeSnippet:
          'function createCounter() {\n  let count = 0;\n  return function() {\n    count = count + 1;\n    return count;\n  };\n}\n\nlet counter = createCounter();\nconsole.log(counter()); // 1\nconsole.log(counter()); // 2'
      }
    ],
    starterCode:
      'function makeAdder(amount) {\n  return function(x) {\n    return x + amount;\n  };\n}\n\nlet addFive = makeAdder(5);\nlet addTen = makeAdder(10);\n\nlet resultA = addFive(20);\nlet resultB = addTen(20);\n\nconsole.log("Add 5 to 20:", resultA);\nconsole.log("Add 10 to 20:", resultB);',
    visualFocus: 'call-stack',
    commonMistake: {
      title: 'Assuming separate closure instances share state',
      badCode: 'let c1 = createCounter();\nlet c2 = createCounter();\nc1(); // c1 count is 1\n// Expecting c2 to also be 1: c2 count is separate!',
      goodCode: 'let c1 = createCounter(); // Own private count environment\nlet c2 = createCounter(); // Own distinct private count environment',
      explanation: 'Every invocation of the factory function creates a brand new independent environment record.'
    },
    keyTakeaways: [
      'A closure retains access to the variables of its enclosing scope.',
      'Closed-over variables persist as long as the inner function is referenced.',
      'Each function invocation generates its own distinct closure instance.'
    ],
    prediction: {
      id: 'pred-functions-3',
      type: 'return_value',
      prompt: 'What will the second call to `increment()` return?',
      code: 'function buildCounter() {\n  let n = 0;\n  return function() {\n    n = n + 1;\n    return n;\n  };\n}\nlet increment = buildCounter();\nincrement();\nlet second = increment();\nsecond;',
      options: [
        { id: 'opt-1', label: '2', value: 2, explanation: 'Correct! The first call increment() increased n from 0 to 1. The second call increased n from 1 to 2.' },
        { id: 'opt-2', label: '1', value: 1, explanation: 'n is preserved across calls due to closure; it does not reset to 0.' },
        { id: 'opt-3', label: 'undefined', value: undefined, explanation: 'The inner function returns n.' }
      ],
      correctOptionId: 'opt-1',
      explanation: 'The inner closure retains the binding `n`. The first call incremented `n` to 1, and the second call incremented `n` to 2 and returned it.'
    },
    quiz: [
      {
        id: 'quiz-functions-3-1',
        question: 'What is a closure in JavaScript?',
        options: [
          { id: 'q1-a', text: 'A syntax error that closes the interpreter', explanation: 'Closures are an intentional language feature.' },
          { id: 'q1-b', text: 'A function that retains references to variables from its outer lexical scope', explanation: 'Correct! A function bundled with its lexical environment.' },
          { id: 'q1-c', text: 'A loop that never terminates', explanation: 'That is an infinite loop.' },
          { id: 'q1-d', text: 'A method to close network connections', explanation: 'Closures relate to memory and variable scope.' }
        ],
        correctOptionId: 'q1-b'
      },
      {
        id: 'quiz-functions-3-2',
        question: 'If you call `makeAdder(5)` twice into two different variables (`a` and `b`), do they share the same memory for `amount`?',
        options: [
          { id: 'q2-a', text: 'Yes, all closures share one global slot', explanation: 'Closures are isolated per invocation.' },
          { id: 'q2-b', text: 'No, each call creates a separate lexical environment record', explanation: 'Correct! Each invocation of the outer function instantiates a separate scope.' },
          { id: 'q2-c', text: 'Only if both pass the same number', explanation: 'Environment instantiation happens on every function call regardless of argument values.' },
          { id: 'q2-d', text: 'Only in strict mode', explanation: 'Lexical scoping is universal across JavaScript.' }
        ],
        correctOptionId: 'q2-b'
      }
    ]
  },

  {
    id: 'functions-4',
    pathId: 'functions',
    title: 'Recursion & Stack Unwinding',
    description: 'Learn how functions can call themselves, understand base cases, and watch the call stack wind and unwind.',
    order: 4,
    estimatedMinutes: 8,
    difficulty: 'intermediate',
    conceptIntro:
      'Recursion occurs when a function solves a problem by calling a smaller instance of itself. To terminate successfully, every recursive function must have a **base case** that stops further recursion.',
    sections: [
      {
        title: 'The Two Parts of Recursion',
        content:
          '1. **Base Case**: The stopping condition that returns a direct value without making another recursive call.\n' +
          '2. **Recursive Step**: The branch where the function calls itself with a reduced or simpler argument, moving closer to the base case.'
      },
      {
        title: 'Winding and Unwinding the Call Stack',
        content:
          'As the function calls itself, stack frames pile up (winding). Once the base case is reached, each frame computes its return value and pops off the stack one by one (unwinding).',
        codeSnippet:
          'function countdown(n) {\n  if (n <= 0) {\n    return "Liftoff!"; // Base case\n  }\n  return countdown(n - 1); // Recursive step\n}'
      }
    ],
    starterCode:
      '// Calculating factorial recursively\nfunction factorial(n) {\n  if (n <= 1) {\n    return 1; // Base Case\n  }\n  return n * factorial(n - 1); // Recursive Step\n}\n\nlet result = factorial(4);\nconsole.log("Factorial of 4:", result);',
    visualFocus: 'call-stack',
    commonMistake: {
      title: 'Missing or unreachable base case',
      badCode: 'function runaway(n) {\n  // Missing base case!\n  return runaway(n - 1);\n}',
      goodCode: 'function runaway(n) {\n  if (n <= 0) return 0; // Proper base case\n  return runaway(n - 1);\n}',
      explanation: 'Without a base case, recursion continues indefinitely until a call stack overflow error occurs.'
    },
    keyTakeaways: [
      'Every recursive function must have at least one base case.',
      'Each recursive call creates a brand new stack frame with its own local variables.',
      'The call stack unwinds in reverse order as base values are returned up the chain.'
    ],
    prediction: {
      id: 'pred-functions-4',
      type: 'return_value',
      prompt: 'What will `sumUp(3)` return?',
      code: 'function sumUp(n) {\n  if (n <= 1) {\n    return 1;\n  }\n  return n + sumUp(n - 1);\n}\nsumUp(3);',
      options: [
        { id: 'opt-1', label: '6', value: 6, explanation: 'Correct! sumUp(3) = 3 + sumUp(2) = 3 + (2 + sumUp(1)) = 3 + 2 + 1 = 6.' },
        { id: 'opt-2', label: '3', value: 3, explanation: 'All recursive calls accumulate their sums before returning.' },
        { id: 'opt-3', label: '1', value: 1, explanation: '1 is the base case value, but outer frames add 2 and 3.' }
      ],
      correctOptionId: 'opt-1',
      explanation: 'sumUp(3) computes 3 + sumUp(2). sumUp(2) computes 2 + sumUp(1). sumUp(1) returns 1. Total: 3 + 2 + 1 = 6.'
    },
    quiz: [
      {
        id: 'quiz-functions-4-1',
        question: 'What is the role of the "base case" in a recursive function?',
        options: [
          { id: 'q1-a', text: 'To call the function with new arguments', explanation: 'That is the recursive step.' },
          { id: 'q1-b', text: 'To provide a termination condition that stops recursion', explanation: 'Correct! Without a base case, the function overflows the call stack.' },
          { id: 'q1-c', text: 'To reset global variables', explanation: 'Base cases stop recursion.' },
          { id: 'q1-d', text: 'To print results to console', explanation: 'Console printing is a side-effect, not a base case.' }
        ],
        correctOptionId: 'q1-b'
      },
      {
        id: 'quiz-functions-4-2',
        question: 'What happens when a recursive function exceeds the maximum call stack limit?',
        options: [
          { id: 'q2-a', text: 'It automatically loops back to zero', explanation: 'Recursion does not loop automatically.' },
          { id: 'q2-b', text: 'A RangeError (Maximum call stack size exceeded) is thrown', explanation: 'Correct! When memory limits are reached, JavaScript halts execution.' },
          { id: 'q2-c', text: 'The program runs slower but never errors', explanation: 'Physical memory and interpreter limits prevent infinite stack growth.' },
          { id: 'q2-d', text: 'The function returns null', explanation: 'A fatal stack overflow error terminates execution.' }
        ],
        correctOptionId: 'q2-b'
      }
    ]
  },

  // =========================================================================
  // PATH 4: DATA STRUCTURES & MEMORY
  // =========================================================================
  {
    id: 'data-structures-1',
    pathId: 'data-structures',
    title: 'Arrays & Indexing',
    description: 'Master ordered lists, zero-based indexing, element mutation, and length tracking in heap memory.',
    order: 1,
    estimatedMinutes: 6,
    difficulty: 'beginner',
    conceptIntro:
      'An array is an ordered collection of values. In JavaScript, arrays are allocated on the heap, dynamically sized, and zero-indexed: the first item is located at index 0.',
    sections: [
      {
        title: 'Zero-Based Indexing',
        content:
          'Every element in an array is accessed via its numerical index in brackets `arr[index]`:\n\n' +
          '- First element: `arr[0]`\n' +
          '- Second element: `arr[1]`\n' +
          '- Last element: `arr[arr.length - 1]`\n\n' +
          'Accessing an index that has not been defined returns `undefined` without throwing an error.'
      },
      {
        title: 'Mutating Array Elements',
        content:
          'Even if an array is declared with `const`, you can reassign and mutate its individual elements!',
        codeSnippet:
          'const scores = [80, 90, 95];\nscores[0] = 85; // Mutates element at index 0\nconsole.log(scores[0]); // 85\nconsole.log(scores.length); // 3'
      }
    ],
    starterCode:
      'let fruits = ["Apple", "Banana", "Cherry"];\nconsole.log("First fruit:", fruits[0]);\nconsole.log("Total fruits:", fruits.length);\n\n// Mutate an element\nfruits[1] = "Blueberry";\nconsole.log("Updated fruits:", fruits);',
    visualFocus: 'heap',
    commonMistake: {
      title: 'Forgetting arrays are zero-indexed',
      badCode: 'let list = ["A", "B", "C"];\nconsole.log(list[3]); // undefined! Valid indices are 0, 1, 2.',
      goodCode: 'console.log(list[list.length - 1]); // "C"',
      explanation: 'Because indexing starts at 0, the last index is always array.length - 1.'
    },
    keyTakeaways: [
      'Arrays are zero-indexed ordered collections stored on the heap.',
      'The .length property reflects the number of elements in the array.',
      'const prevents reassigning the array variable, but permits mutating its elements.'
    ],
    prediction: {
      id: 'pred-data-structures-1',
      type: 'variable_value',
      prompt: 'What will `items[1]` contain after this code executes?',
      code: 'let items = [10, 20, 30];\nitems[1] = 99;\nlet val = items[1];\nval;',
      targetVariable: 'val',
      options: [
        { id: 'opt-1', label: '99', value: 99, explanation: 'Correct! items[1] was updated from 20 to 99.' },
        { id: 'opt-2', label: '20', value: 20, explanation: 'The assignment items[1] = 99 overwrote the previous value 20.' },
        { id: 'opt-3', label: 'undefined', value: undefined, explanation: 'Index 1 is a valid, populated slot in the array.' }
      ],
      correctOptionId: 'opt-1',
      explanation: 'Array mutation updates the element at the specified index. Index 1 now contains 99.'
    },
    quiz: [
      {
        id: 'quiz-data-structures-1-1',
        question: 'What is the index of the first element in any JavaScript array?',
        options: [
          { id: 'q1-a', text: '0', explanation: 'Correct! JavaScript arrays are zero-indexed.' },
          { id: 'q1-b', text: '1', explanation: '1 is the index of the second element.' },
          { id: 'q1-c', text: '-1', explanation: '-1 is not a default index in standard array indexing.' },
          { id: 'q1-d', text: 'null', explanation: 'Indices are non-negative integers.' }
        ],
        correctOptionId: 'q1-a'
      },
      {
        id: 'quiz-data-structures-1-2',
        question: 'What does `[10, 20, 30].length` evaluate to?',
        options: [
          { id: 'q2-a', text: '3', explanation: 'Correct! The array contains 3 elements.' },
          { id: 'q2-b', text: '2', explanation: '2 is the highest index (3 - 1), but length is 3.' },
          { id: 'q2-c', text: '4', explanation: 'There are only 3 elements.' },
          { id: 'q2-d', text: '30', explanation: '30 is the last value, not the count of elements.' }
        ],
        correctOptionId: 'q2-a'
      }
    ]
  },

  {
    id: 'data-structures-2',
    pathId: 'data-structures',
    title: 'Objects & Key-Value Properties',
    description: 'Model real-world entities using key-value object literals, property accessors, and dynamic mutations.',
    order: 2,
    estimatedMinutes: 7,
    difficulty: 'beginner',
    conceptIntro:
      'Objects are collections of key-value pairs used to store structured data. Unlike arrays where items are ordered by numerical indices, object properties are identified by descriptive keys.',
    sections: [
      {
        title: 'Dot Notation vs Bracket Notation',
        content:
          'You can access and assign properties in two ways:\n\n' +
          '- **Dot notation** (`user.name`): Clean, standard syntax when the property name is a known valid identifier.\n' +
          '- **Bracket notation** (`user["name"]`): Required when the property name contains special characters or is determined dynamically via a variable.\n\n' +
          '```javascript\nlet user = { name: "Dev", level: 5 };\nconsole.log(user.name);       // "Dev"\nconsole.log(user["level"]);   // 5\n```'
      },
      {
        title: 'Dynamic Property Assignment',
        content:
          'Objects in JavaScript are open and dynamic. You can add new properties or modify existing ones at any time.',
        codeSnippet:
          'let book = { title: "JavaScript Guide" };\nbook.pages = 320; // Adds new property\nbook.title = "Mastering JavaScript"; // Mutates existing property\nconsole.log(book);'
      }
    ],
    starterCode:
      'let profile = {\n  username: "coder42",\n  score: 1500,\n  verified: true\n};\n\nconsole.log("User:", profile.username);\n\n// Update score\nprofile.score = profile.score + 250;\n\n// Add new property\nprofile.rank = "Gold";\n\nconsole.log("Updated Profile:", profile);',
    visualFocus: 'heap',
    commonMistake: {
      title: 'Using dot notation with a variable key',
      badCode: 'let key = "score";\nlet user = { score: 100 };\nconsole.log(user.key); // undefined! Looks for literal property named "key"',
      goodCode: 'console.log(user[key]); // 100! Evaluates key variable',
      explanation: 'When accessing a property using a variable, you must use bracket notation: obj[key].'
    },
    keyTakeaways: [
      'Objects store data in key-value pairs on the heap.',
      'Use dot notation for static property names and bracket notation for dynamic variable keys.',
      'Properties can be added or updated dynamically at any time.'
    ],
    prediction: {
      id: 'pred-data-structures-2',
      type: 'variable_value',
      prompt: 'What will `player.hp` equal after these statements execute?',
      code: 'let player = { hp: 100, shield: 20 };\nplayer.hp = player.hp - 35;\nlet finalHp = player.hp;\nfinalHp;',
      targetVariable: 'finalHp',
      options: [
        { id: 'opt-1', label: '65', value: 65, explanation: 'Correct! 100 - 35 = 65.' },
        { id: 'opt-2', label: '100', value: 100, explanation: 'The property player.hp was mutated by subtraction.' },
        { id: 'opt-3', label: '80', value: 80, explanation: '35 was subtracted from hp, not shield.' }
      ],
      correctOptionId: 'opt-1',
      explanation: 'player.hp starts at 100. 100 - 35 = 65, which is assigned back into player.hp.'
    },
    quiz: [
      {
        id: 'quiz-data-structures-2-1',
        question: 'When must you use bracket notation `obj[prop]` instead of dot notation `obj.prop`?',
        options: [
          { id: 'q1-a', text: 'When the property name is stored inside a variable', explanation: 'Correct! Dot notation looks for the literal identifier, whereas brackets evaluate variables.' },
          { id: 'q1-b', text: 'Only when working with arrays', explanation: 'Bracket notation works on both objects and arrays.' },
          { id: 'q1-c', text: 'Whenever an object has more than 5 properties', explanation: 'Object size has no bearing on notation.' },
          { id: 'q1-d', text: 'Only in strict mode', explanation: 'Both notations are standard in all modes.' }
        ],
        correctOptionId: 'q1-a'
      },
      {
        id: 'quiz-data-structures-2-2',
        question: 'What happens when you read a non-existent property from an object (e.g. `user.nonExistent`)?',
        options: [
          { id: 'q2-a', text: 'It throws a ReferenceError', explanation: 'Reading an undeclared variable throws ReferenceError, but reading an absent property returns undefined.' },
          { id: 'q2-b', text: 'It returns undefined', explanation: 'Correct! Non-existent properties evaluate safely to undefined.' },
          { id: 'q2-c', text: 'It returns null', explanation: 'JavaScript returns undefined, not null.' },
          { id: 'q2-d', text: 'It creates the property automatically', explanation: 'Reading never creates properties; only assignment creates properties.' }
        ],
        correctOptionId: 'q2-b'
      }
    ]
  },

  {
    id: 'data-structures-3',
    pathId: 'data-structures',
    title: 'References & Pointer Aliasing',
    description: 'Demystify how objects are stored by reference, and why mutating one variable can change another.',
    order: 3,
    estimatedMinutes: 8,
    difficulty: 'intermediate',
    conceptIntro:
      'This is one of the most vital concepts in JavaScript. Primitive values are copied by value, but objects and arrays are copied by reference! When you assign an object variable to another, both point to the exact same entity on the heap.',
    sections: [
      {
        title: 'Primitives (Copy by Value) vs Objects (Copy by Reference)',
        content:
          '1. **Primitives**: `let b = a;` copies the concrete value. Changing `b` has zero impact on `a`.\n' +
          '2. **Objects**: `let b = a;` copies the memory pointer reference! Both `a` and `b` reference the identical heap object. Any modification to `b.prop` is immediately visible when inspecting `a.prop`!\n\n' +
          'In CodeFlow’s Heap Inspector, you can watch both variable pointers point to the exact same Heap Object Node.'
      },
      {
        title: 'Aliasing in Action',
        content:
          '```javascript\nlet original = { value: 10 };\nlet alias = original; // Both point to heap object @heap-1\n\nalias.value = 99;\nconsole.log(original.value); // 99! Mutated through alias!\n```'
      }
    ],
    starterCode:
      '// 1. Primitive copy (independent)\nlet scoreA = 100;\nlet scoreB = scoreA;\nscoreB = 200;\nconsole.log("Primitives:", scoreA, scoreB); // 100, 200\n\n// 2. Object reference copy (shared memory!)\nlet userA = { name: "Sam", level: 1 };\nlet userB = userA; // userB references the same heap entity!\nuserB.level = 5;\nconsole.log("userA level:", userA.level); // 5!',
    visualFocus: 'heap',
    commonMistake: {
      title: 'Assuming assigning an object creates a clone',
      badCode: 'let config1 = { theme: "dark" };\nlet config2 = config1;\nconfig2.theme = "light"; // Mutates config1 too!',
      goodCode: 'let config1 = { theme: "dark" };\nlet config2 = { theme: "light" }; // Separate distinct object',
      explanation: 'Assignment (=) never copies object contents; it only copies the memory reference pointer.'
    },
    keyTakeaways: [
      'Primitives are copied by value; changing one has no effect on another.',
      'Objects and arrays are copied by reference; both variables reference the same heap entity.',
      'Mutating an object through one reference reflects across all aliased variables.'
    ],
    prediction: {
      id: 'pred-data-structures-3',
      type: 'reference_equality',
      prompt: 'Do `teamA` and `teamB` point to the exact same object in heap memory?',
      code: 'let teamA = { name: "Rockets", score: 0 };\nlet teamB = teamA;\nteamB.score = 10;\nteamA === teamB;',
      targetHeapCheck: { var1: 'teamA', var2: 'teamB' },
      options: [
        { id: 'opt-1', label: 'Yes, they reference the exact same heap object', value: true, explanation: 'Correct! let teamB = teamA copies the reference pointer, so both point to the same entity.' },
        { id: 'opt-2', label: 'No, teamB is a distinct duplicate copy', value: false, explanation: 'Assignment copies the reference, not the object. They are aliases.' }
      ],
      correctOptionId: 'opt-1',
      explanation: 'Because objects are copied by reference, teamA and teamB share the exact same memory address on the heap.'
    },
    quiz: [
      {
        id: 'quiz-data-structures-3-1',
        question: 'If `let x = { n: 1 }; let y = x; y.n = 2;`, what is `x.n`?',
        options: [
          { id: 'q1-a', text: '2', explanation: 'Correct! Both x and y point to the same object on the heap.' },
          { id: 'q1-b', text: '1', explanation: 'y is an alias of x, so mutating y.n directly mutates the shared object.' },
          { id: 'q1-c', text: 'undefined', explanation: 'n was modified to 2.' },
          { id: 'q1-d', text: 'null', explanation: 'The value is 2.' }
        ],
        correctOptionId: 'q1-a'
      },
      {
        id: 'quiz-data-structures-3-2',
        question: 'What does `{ id: 1 } === { id: 1 }` evaluate to in JavaScript?',
        options: [
          { id: 'q2-a', text: 'false', explanation: 'Correct! Each object literal creates a brand new distinct entity at a different heap address. Strict equality checks reference identity!' },
          { id: 'q2-b', text: 'true', explanation: 'Object equality compares memory references, not structural property values.' },
          { id: 'q2-c', text: 'undefined', explanation: 'Comparison always returns a boolean.' },
          { id: 'q2-d', text: 'TypeError', explanation: 'Comparing two objects is valid and yields false.' }
        ],
        correctOptionId: 'q2-a'
      }
    ]
  },

  {
    id: 'data-structures-4',
    pathId: 'data-structures',
    title: 'Nested Objects & Deep Structures',
    description: 'Navigate multidimensional data, objects within objects, and arrays of objects.',
    order: 4,
    estimatedMinutes: 8,
    difficulty: 'intermediate',
    conceptIntro:
      'Real-world data is rarely flat. Objects can contain other objects and arrays as property values. Navigating nested data structures requires chaining property and index accessors.',
    sections: [
      {
        title: 'Chaining Property Access',
        content:
          'When an object contains another object, chain property accessors together:\n\n' +
          '```javascript\nlet company = {\n  name: "Acme Corp",\n  address: {\n    city: "Metropolis",\n    zip: "12345"\n  }\n};\nconsole.log(company.address.city); // "Metropolis"\n```\n\n' +
          'Each dot evaluates the property on the preceding object.'
      },
      {
        title: 'Arrays of Objects',
        content:
          'A common structure is a list of object records. Access the item by index, then access its properties:',
        codeSnippet:
          'let users = [\n  { id: 1, name: "Alice" },\n  { id: 2, name: "Bob" }\n];\nconsole.log(users[0].name); // "Alice"'
      }
    ],
    starterCode:
      'let university = {\n  name: "CodeFlow Tech",\n  campus: {\n    city: "San Francisco",\n    buildings: 12\n  },\n  courses: ["Intro JS", "Data Structures", "Algorithms"]\n};\n\nconsole.log("University:", university.name);\nconsole.log("City:", university.campus.city);\nconsole.log("Primary Course:", university.courses[0]);',
    visualFocus: 'heap',
    commonMistake: {
      title: 'Chaining properties onto undefined (TypeError)',
      badCode: 'let data = {};\n// data.profile is undefined; reading .name crashes with TypeError!\nconsole.log(data.profile.name);',
      goodCode: 'if (data.profile) {\n  console.log(data.profile.name);\n}',
      explanation: 'Attempting to access a property on undefined or null throws a fatal TypeError: Cannot read property of undefined.'
    },
    keyTakeaways: [
      'Chain dots or brackets to drill into nested structures.',
      'Always ensure an intermediate parent object exists before reading its properties.',
      'Arrays of objects allow modeling structured relational data.'
    ],
    prediction: {
      id: 'pred-data-structures-4',
      type: 'variable_value',
      prompt: 'What will `studentName` be after reading `classroom.students[1].name`?',
      code: 'let classroom = {\n  room: "101",\n  students: [\n    { name: "Maya", grade: 90 },\n    { name: "Liam", grade: 95 }\n  ]\n};\nlet studentName = classroom.students[1].name;\nstudentName;',
      targetVariable: 'studentName',
      options: [
        { id: 'opt-1', label: '"Liam"', value: 'Liam', explanation: 'Correct! Index 1 selects the second student object ({ name: "Liam" }), and .name reads "Liam".' },
        { id: 'opt-2', label: '"Maya"', value: 'Maya', explanation: 'Index 0 is Maya; index 1 is Liam.' },
        { id: 'opt-3', label: 'undefined', value: undefined, explanation: 'The property path classroom.students[1].name resolves to a valid string.' }
      ],
      correctOptionId: 'opt-1',
      explanation: 'classroom.students accesses the array. [1] retrieves the second element. .name evaluates to "Liam".'
    },
    quiz: [
      {
        id: 'quiz-data-structures-4-1',
        question: 'What happens if you execute `let x = {}; console.log(x.user.name);`?',
        options: [
          { id: 'q1-a', text: 'It returns undefined', explanation: 'x.user is undefined, but accessing .name on undefined throws a TypeError!' },
          { id: 'q1-b', text: 'A TypeError is thrown (Cannot read property of undefined)', explanation: 'Correct! You cannot access properties on undefined.' },
          { id: 'q1-c', text: 'It creates an empty user object', explanation: 'Reading properties never creates objects.' },
          { id: 'q1-d', text: 'It logs null', explanation: 'A fatal TypeError terminates execution.' }
        ],
        correctOptionId: 'q1-b'
      },
      {
        id: 'quiz-data-structures-4-2',
        question: 'How do you access the string `"Red"` from `let colors = [["Red", "Blue"], ["Green", "Yellow"]];`?',
        options: [
          { id: 'q2-a', text: 'colors[0][0]', explanation: 'Correct! colors[0] gets the first sub-array, and [0] gets "Red".' },
          { id: 'q2-b', text: 'colors[1][0]', explanation: 'colors[1][0] would get "Green".' },
          { id: 'q2-c', text: 'colors.0.0', explanation: 'Numerical indices cannot be accessed via dot notation.' },
          { id: 'q2-d', text: 'colors[0, 0]', explanation: 'Comma operator evaluates to the last expression; you must use separate brackets [0][0].' }
        ],
        correctOptionId: 'q2-a'
      }
    ]
  }
];

// Helper Query Functions
export function getLessonById(id: string): Lesson | undefined {
  return ALL_LESSONS.find((lesson) => lesson.id === id);
}

export function getPathById(pathId: LearningPathId): LearningPath | undefined {
  return LEARNING_PATHS.find((path) => path.id === pathId);
}

export function getLessonsByPath(pathId: LearningPathId): Lesson[] {
  return ALL_LESSONS.filter((lesson) => lesson.pathId === pathId);
}

export function getNextLesson(currentLessonId: string): Lesson | null {
  const currentIndex = ALL_LESSONS.findIndex((l) => l.id === currentLessonId);
  if (currentIndex >= 0 && currentIndex < ALL_LESSONS.length - 1) {
    return ALL_LESSONS[currentIndex + 1];
  }
  return null;
}

export function getPreviousLesson(currentLessonId: string): Lesson | null {
  const currentIndex = ALL_LESSONS.findIndex((l) => l.id === currentLessonId);
  if (currentIndex > 0) {
    return ALL_LESSONS[currentIndex - 1];
  }
  return null;
}
