import { EXTRA_RESOURCE_QUIZ_BANK } from './resourceQuizBankExtra.ts';

export interface ResourceQuizQuestionSpec {
  id: number;
  resourceTitleKey: string; // matches resource title or skill name fallback
  skillName: string;
  question_text: string;
  explanation: string;
  options: Array<{
    option_label: string;
    option_text: string;
    is_correct: boolean;
  }>;
}

export const RESOURCE_QUIZ_BANK: ResourceQuizQuestionSpec[] = [
  // 1. Postman Beginner Tutorials
  {
    id: 9001,
    resourceTitleKey: 'Postman Beginner Tutorials',
    skillName: 'Postman & Assertions',
    question_text: 'In Postman, which JavaScript API records an automated pass/fail assertion inside the Post-response script tab?',
    explanation: 'pm.test("name", () => { ... }) paired with pm.expect(...) creates automated pass/fail test assertions.',
    options: [
      { option_label: 'A', option_text: 'pm.test() with pm.expect()', is_correct: true },
      { option_label: 'B', option_text: 'console.assertHeader()', is_correct: false },
      { option_label: 'C', option_text: 'http.validateBody()', is_correct: false },
      { option_label: 'D', option_text: 'postman.checkHtml()', is_correct: false },
    ],
  },
  {
    id: 9002,
    resourceTitleKey: 'Postman Beginner Tutorials',
    skillName: 'Postman & Assertions',
    question_text: 'Which Postman feature lets you run an entire collection of requests automatically from a CI/CD terminal?',
    explanation: 'Newman is Postman’s command-line collection runner built for CI pipelines.',
    options: [
      { option_label: 'A', option_text: 'Newman CLI runner', is_correct: true },
      { option_label: 'B', option_text: 'CSS Inspector', is_correct: false },
      { option_label: 'C', option_text: 'Postman Proxy Cache', is_correct: false },
      { option_label: 'D', option_text: 'Browser DevTools Recorder', is_correct: false },
    ],
  },
  {
    id: 9003,
    resourceTitleKey: 'Postman Beginner Tutorials',
    skillName: 'Postman & Assertions',
    question_text: 'Why should you store base URLs and auth tokens in Postman environment variables instead of hardcoding them?',
    explanation: 'Environment variables let the same collection run cleanly against dev, staging, and production without editing every request.',
    options: [
      { option_label: 'A', option_text: 'To switch environments (dev/staging) and share tokens dynamically across requests', is_correct: true },
      { option_label: 'B', option_text: 'To disable TLS encryption on HTTPS requests', is_correct: false },
      { option_label: 'C', option_text: 'To bypass HTTP status code checks', is_correct: false },
      { option_label: 'D', option_text: 'To convert JSON responses into images', is_correct: false },
    ],
  },

  // 2. REST API Testing Guide
  {
    id: 9011,
    resourceTitleKey: 'REST API Testing Guide',
    skillName: 'REST API Testing',
    question_text: 'Which HTTP status code indicates a newly created resource after a successful POST request?',
    explanation: '201 Created specifically signals that the request succeeded and created a new server resource.',
    options: [
      { option_label: 'A', option_text: '201 Created', is_correct: true },
      { option_label: 'B', option_text: '204 No Content', is_correct: false },
      { option_label: 'C', option_text: '400 Bad Request', is_correct: false },
      { option_label: 'D', option_text: '304 Not Modified', is_correct: false },
    ],
  },
  {
    id: 9012,
    resourceTitleKey: 'REST API Testing Guide',
    skillName: 'REST API Testing',
    question_text: 'A client sends a valid JSON payload that fails server business validation (e.g., duplicate email). Which status code fits best?',
    explanation: '409 Conflict indicates the request conflicts with current resource state (like a duplicate account).',
    options: [
      { option_label: 'A', option_text: '409 Conflict', is_correct: true },
      { option_label: 'B', option_text: '200 OK', is_correct: false },
      { option_label: 'C', option_text: '502 Bad Gateway', is_correct: false },
      { option_label: 'D', option_text: '301 Moved Permanently', is_correct: false },
    ],
  },
  {
    id: 9013,
    resourceTitleKey: 'REST API Testing Guide',
    skillName: 'REST API Testing',
    question_text: 'What distinguishes 401 Unauthorized from 403 Forbidden in REST API security testing?',
    explanation: '401 means authentication is missing or invalid; 403 means the caller is authenticated but lacks permission.',
    options: [
      { option_label: 'A', option_text: '401 means unauthenticated; 403 means authenticated without required permission', is_correct: true },
      { option_label: 'B', option_text: '403 means the server crashed; 401 means endpoint not found', is_correct: false },
      { option_label: 'C', option_text: 'They are completely interchangeable', is_correct: false },
      { option_label: 'D', option_text: '401 only applies to GET requests', is_correct: false },
    ],
  },

  // 3. SQL for Testers Tutorial
  {
    id: 9021,
    resourceTitleKey: 'SQL for Testers Tutorial',
    skillName: 'SQL Queries',
    question_text: 'Which clause filters grouped aggregate results (such as COUNT(*) > 1) when checking for duplicate records?',
    explanation: 'HAVING filters groups created by GROUP BY, whereas WHERE filters individual rows before grouping.',
    options: [
      { option_label: 'A', option_text: 'HAVING', is_correct: true },
      { option_label: 'B', option_text: 'ORDER BY', is_correct: false },
      { option_label: 'C', option_text: 'LIMIT', is_correct: false },
      { option_label: 'D', option_text: 'DISTINCT ON', is_correct: false },
    ],
  },
  {
    id: 9022,
    resourceTitleKey: 'SQL for Testers Tutorial',
    skillName: 'SQL Queries',
    question_text: 'When validating that every student appears even if they have zero quiz attempts, which join should a QA query use?',
    explanation: 'LEFT JOIN keeps all rows from the left table (students) and fills NULL where no matching right row exists.',
    options: [
      { option_label: 'A', option_text: 'LEFT JOIN', is_correct: true },
      { option_label: 'B', option_text: 'INNER JOIN', is_correct: false },
      { option_label: 'C', option_text: 'CROSS JOIN', is_correct: false },
      { option_label: 'D', option_text: 'SELF DROP', is_correct: false },
    ],
  },
  {
    id: 9023,
    resourceTitleKey: 'SQL for Testers Tutorial',
    skillName: 'SQL Queries',
    question_text: 'Which SQL condition accurately finds rows where a required phone column is missing?',
    explanation: 'In SQL, NULL is never equal to NULL; you must check IS NULL.',
    options: [
      { option_label: 'A', option_text: 'WHERE phone IS NULL', is_correct: true },
      { option_label: 'B', option_text: 'WHERE phone = NULL', is_correct: false },
      { option_label: 'C', option_text: 'WHERE phone == "empty"', is_correct: false },
      { option_label: 'D', option_text: 'HAVING phone = 0', is_correct: false },
    ],
  },

  // 4. Selenium WebDriver Getting Started
  {
    id: 9031,
    resourceTitleKey: 'Selenium WebDriver Getting Started',
    skillName: 'Selenium WebDriver',
    question_text: 'Which wait strategy reliably polls until a specific button becomes clickable without wasting fixed sleep time?',
    explanation: 'Explicit WebDriverWait polls only until the expected condition is met or the timeout expires.',
    options: [
      { option_label: 'A', option_text: 'Explicit WebDriverWait with ExpectedConditions', is_correct: true },
      { option_label: 'B', option_text: 'Hardcoded Thread.sleep(10000)', is_correct: false },
      { option_label: 'C', option_text: 'Refreshing the page in a loop', is_correct: false },
      { option_label: 'D', option_text: 'Disabling CSS transitions globally', is_correct: false },
    ],
  },
  {
    id: 9032,
    resourceTitleKey: 'Selenium WebDriver Getting Started',
    skillName: 'Selenium WebDriver',
    question_text: 'What is the main maintainability benefit of the Page Object Model (POM) in Selenium suites?',
    explanation: 'POM keeps page locators and actions in one class so UI changes require updating only one place.',
    options: [
      { option_label: 'A', option_text: 'UI locator changes are isolated to one class instead of every test script', is_correct: true },
      { option_label: 'B', option_text: 'It removes the need for assertions', is_correct: false },
      { option_label: 'C', option_text: 'It compiles Java into SQL automatically', is_correct: false },
      { option_label: 'D', option_text: 'It only runs tests offline', is_correct: false },
    ],
  },
  {
    id: 9033,
    resourceTitleKey: 'Selenium WebDriver Getting Started',
    skillName: 'Selenium WebDriver',
    question_text: 'Which Selenium locator is generally MOST resilient when layout styling changes?',
    explanation: 'Unique IDs or dedicated data-testid attributes resist layout and CSS refactors far better than deep positional XPaths.',
    options: [
      { option_label: 'A', option_text: 'Unique id or data-testid CSS attribute', is_correct: true },
      { option_label: 'B', option_text: 'Absolute XPath (/html/body/div[3]/div[2]/button)', is_correct: false },
      { option_label: 'C', option_text: 'Pixel coordinates (x=420, y=180)', is_correct: false },
      { option_label: 'D', option_text: 'Generated utility class hash strings', is_correct: false },
    ],
  },

  // 5. Cypress End-to-End Testing Docs
  {
    id: 9041,
    resourceTitleKey: 'Cypress End-to-End Testing Docs',
    skillName: 'Cypress',
    question_text: 'Why do Cypress tests rarely need manual sleep calls after clicking an API-backed button?',
    explanation: 'Cypress commands and assertions automatically retry until they pass or reach the configured timeout.',
    options: [
      { option_label: 'A', option_text: 'Built-in command queueing and automatic assertion retry-ability', is_correct: true },
      { option_label: 'B', option_text: 'Cypress skips waiting for DOM updates completely', is_correct: false },
      { option_label: 'C', option_text: 'Cypress turns off JavaScript execution', is_correct: false },
      { option_label: 'D', option_text: 'Cypress only tests static PDFs', is_correct: false },
    ],
  },
  {
    id: 9042,
    resourceTitleKey: 'Cypress End-to-End Testing Docs',
    skillName: 'Cypress',
    question_text: 'Which Cypress command intercepts and stubs a backend API response for deterministic frontend testing?',
    explanation: 'cy.intercept() lets you spy on, modify, or stub network HTTP calls cleanly.',
    options: [
      { option_label: 'A', option_text: 'cy.intercept()', is_correct: true },
      { option_label: 'B', option_text: 'cy.sleep()', is_correct: false },
      { option_label: 'C', option_text: 'cy.screenshot()', is_correct: false },
      { option_label: 'D', option_text: 'cy.scrollTo()', is_correct: false },
    ],
  },
  {
    id: 9043,
    resourceTitleKey: 'Cypress End-to-End Testing Docs',
    skillName: 'Cypress',
    question_text: 'Which selector strategy aligns with Cypress best practices?',
    explanation: 'Dedicated data-cy / data-testid attributes prevent brittle breakage during CSS or copy updates.',
    options: [
      { option_label: 'A', option_text: '[data-cy="submit-btn"] or accessible role queries', is_correct: true },
      { option_label: 'B', option_text: '.btn.p-4.rounded-lg:nth-child(3)', is_correct: false },
      { option_label: 'C', option_text: 'Random generated runtime IDs', is_correct: false },
      { option_label: 'D', option_text: 'Matching background hex color', is_correct: false },
    ],
  },

  // 6. Introduction to BDD with Cucumber
  {
    id: 9051,
    resourceTitleKey: 'Introduction to BDD with Cucumber',
    skillName: 'BDD / Cucumber',
    question_text: 'In a Gherkin scenario, which keyword describes the user action or event being performed?',
    explanation: 'Given sets preconditions, When describes the action/event, and Then asserts the expected result.',
    options: [
      { option_label: 'A', option_text: 'When', is_correct: true },
      { option_label: 'B', option_text: 'Given', is_correct: false },
      { option_label: 'C', option_text: 'Then', is_correct: false },
      { option_label: 'D', option_text: 'Feature', is_correct: false },
    ],
  },
  {
    id: 9052,
    resourceTitleKey: 'Introduction to BDD with Cucumber',
    skillName: 'BDD / Cucumber',
    question_text: 'How do you run the same Gherkin scenario across multiple rows of input test data cleanly?',
    explanation: 'Scenario Outline paired with an Examples table executes the scenario once per data row.',
    options: [
      { option_label: 'A', option_text: 'Scenario Outline with an Examples table', is_correct: true },
      { option_label: 'B', option_text: 'Copy-pasting the same Feature file 20 times', is_correct: false },
      { option_label: 'C', option_text: 'Putting SQL queries inside Background comments', is_correct: false },
      { option_label: 'D', option_text: 'Removing all Then steps', is_correct: false },
    ],
  },
  {
    id: 9053,
    resourceTitleKey: 'Introduction to BDD with Cucumber',
    skillName: 'BDD / Cucumber',
    question_text: 'Who benefits MOST from well-written Gherkin feature specifications?',
    explanation: 'Gherkin bridges shared understanding across developers, QA engineers, and non-technical product stakeholders.',
    options: [
      { option_label: 'A', option_text: 'Developers, QA, and business stakeholders sharing one readable spec', is_correct: true },
      { option_label: 'B', option_text: 'Database kernel engineers only', is_correct: false },
      { option_label: 'C', option_text: 'Only browser rendering engines', is_correct: false },
      { option_label: 'D', option_text: 'Only DNS administrators', is_correct: false },
    ],
  },

  // 7. GitHub Actions CI/CD Quickstart
  {
    id: 9061,
    resourceTitleKey: 'GitHub Actions CI/CD Quickstart',
    skillName: 'CI/CD Basics',
    question_text: 'Where are GitHub Actions workflow YAML files stored inside a repository?',
    explanation: 'GitHub Actions discovers workflows automatically inside the .github/workflows/ directory.',
    options: [
      { option_label: 'A', option_text: '.github/workflows/', is_correct: true },
      { option_label: 'B', option_text: 'src/actions/', is_correct: false },
      { option_label: 'C', option_text: 'public/ci/', is_correct: false },
      { option_label: 'D', option_text: 'node_modules/workflows/', is_correct: false },
    ],
  },
  {
    id: 9062,
    resourceTitleKey: 'GitHub Actions CI/CD Quickstart',
    skillName: 'CI/CD Basics',
    question_text: 'Which top-level YAML key specifies the events (like push or pull_request) that trigger a workflow?',
    explanation: 'The `on:` section defines which GitHub events start the CI/CD pipeline.',
    options: [
      { option_label: 'A', option_text: 'on:', is_correct: true },
      { option_label: 'B', option_text: 'runs-on:', is_correct: false },
      { option_label: 'C', option_text: 'steps:', is_correct: false },
      { option_label: 'D', option_text: 'env:', is_correct: false },
    ],
  },
  {
    id: 9063,
    resourceTitleKey: 'GitHub Actions CI/CD Quickstart',
    skillName: 'CI/CD Basics',
    question_text: 'Why is running automated tests on every pull_request valuable for QA?',
    explanation: 'Automated PR checks catch regressions before code is merged into the main branch.',
    options: [
      { option_label: 'A', option_text: 'It catches regressions early before defective changes merge to main', is_correct: true },
      { option_label: 'B', option_text: 'It eliminates code reviews entirely', is_correct: false },
      { option_label: 'C', option_text: 'It deploys untested drafts straight to production', is_correct: false },
      { option_label: 'D', option_text: 'It removes the need for unit tests', is_correct: false },
    ],
  },

  // 8. ISTQB Foundation Syllabus
  {
    id: 9071,
    resourceTitleKey: 'ISTQB Foundation Syllabus',
    skillName: 'Test Case Design',
    question_text: 'An age input accepts values from 18 to 65 inclusive. Which boundary values should be tested?',
    explanation: 'Boundary Value Analysis tests just below, at, and just above minimum and maximum limits (17, 18, 65, 66).',
    options: [
      { option_label: 'A', option_text: '17, 18, 65, 66', is_correct: true },
      { option_label: 'B', option_text: '25, 40, 55', is_correct: false },
      { option_label: 'C', option_text: '0, 100', is_correct: false },
      { option_label: 'D', option_text: '18, 30, 65', is_correct: false },
    ],
  },
  {
    id: 9072,
    resourceTitleKey: 'ISTQB Foundation Syllabus',
    skillName: 'Test Case Design',
    question_text: 'Which black-box technique works best when business rules combine multiple true/false conditions?',
    explanation: 'Decision tables systematically map combinations of input conditions to expected actions.',
    options: [
      { option_label: 'A', option_text: 'Decision table testing', is_correct: true },
      { option_label: 'B', option_text: 'Random clicking', is_correct: false },
      { option_label: 'C', option_text: 'CSS minification', is_correct: false },
      { option_label: 'D', option_text: 'Smoke rebooting', is_correct: false },
    ],
  },
  {
    id: 9073,
    resourceTitleKey: 'ISTQB Foundation Syllabus',
    skillName: 'Test Case Design',
    question_text: 'According to ISTQB testing principles, what does exhaustive testing mean?',
    explanation: 'Testing every possible input/precondition combination is impossible except in trivial cases, so risk-based testing is essential.',
    options: [
      { option_label: 'A', option_text: 'Exhaustive testing of all combinations is impossible for non-trivial systems', is_correct: true },
      { option_label: 'B', option_text: 'Exhaustive testing proves 100% absence of defects on large apps', is_correct: false },
      { option_label: 'C', option_text: 'Running one test case covers all branches', is_correct: false },
      { option_label: 'D', option_text: 'Only performance tests can find logic bugs', is_correct: false },
    ],
  },

  // 9. Software Testing & Defect Triage Concepts
  {
    id: 9081,
    resourceTitleKey: 'Software Testing & Defect Triage Concepts',
    skillName: 'Defect Reporting',
    question_text: 'What information helps a developer reproduce a reported defect fastest?',
    explanation: 'Clear preconditions, step-by-step actions, actual vs expected results, and logs/screenshots prevent back-and-forth.',
    options: [
      { option_label: 'A', option_text: 'Preconditions, exact reproduction steps, actual vs expected output, and logs', is_correct: true },
      { option_label: 'B', option_text: 'Only writing "broken button" as the title', is_correct: false },
      { option_label: 'C', option_text: 'Marking every single bug as P0 Urgent', is_correct: false },
      { option_label: 'D', option_text: 'Omitting browser and environment details', is_correct: false },
    ],
  },
  {
    id: 9082,
    resourceTitleKey: 'Software Testing & Defect Triage Concepts',
    skillName: 'Defect Reporting',
    question_text: 'A login screen crashes for all users right before release. How should severity and priority be set?',
    explanation: 'Total outage of a core flow blocks everyone and requires immediate fixing (Critical/High severity & High priority).',
    options: [
      { option_label: 'A', option_text: 'High/Critical severity, High priority', is_correct: true },
      { option_label: 'B', option_text: 'Low severity, Low priority', is_correct: false },
      { option_label: 'C', option_text: 'High severity, Won’t Fix', is_correct: false },
      { option_label: 'D', option_text: 'Cosmetic severity, Low priority', is_correct: false },
    ],
  },
  {
    id: 9083,
    resourceTitleKey: 'Software Testing & Defect Triage Concepts',
    skillName: 'Defect Reporting',
    question_text: 'What is the goal of a defect triage meeting?',
    explanation: 'Triage aligns QA, devs, and PMs on bug validity, severity, priority, owner, and target fix version.',
    options: [
      { option_label: 'A', option_text: 'Prioritize, verify impact, and assign ownership for incoming defects', is_correct: true },
      { option_label: 'B', option_text: 'Delete all open bugs before demo day', is_correct: false },
      { option_label: 'C', option_text: 'Replace automated unit tests', is_correct: false },
      { option_label: 'D', option_text: 'Approve database schema migrations', is_correct: false },
    ],
  },

  // 10. Exploratory Testing Guide
  {
    id: 9091,
    resourceTitleKey: 'Exploratory Testing Guide',
    skillName: 'Exploratory Testing',
    question_text: 'What gives session-based exploratory testing clear focus and structure?',
    explanation: 'A concise test charter defines the mission/scope of a time-boxed exploratory session.',
    options: [
      { option_label: 'A', option_text: 'A time-boxed test charter with live notes and debriefing', is_correct: true },
      { option_label: 'B', option_text: 'Clicking randomly with zero notes', is_correct: false },
      { option_label: 'C', option_text: 'Running only static lint checks', is_correct: false },
      { option_label: 'D', option_text: 'Avoiding edge cases entirely', is_correct: false },
    ],
  },
  {
    id: 9092,
    resourceTitleKey: 'Exploratory Testing Guide',
    skillName: 'Exploratory Testing',
    question_text: 'When does exploratory testing shine compared to scripted regression suites?',
    explanation: 'Exploratory testing excels at discovering unexpected edge cases, UX friction, and novel integration behaviors.',
    options: [
      { option_label: 'A', option_text: 'Uncovering unexpected edge cases and usability issues in new features', is_correct: true },
      { option_label: 'B', option_text: 'Repeating the exact same 1,000 API checks nightly', is_correct: false },
      { option_label: 'C', option_text: 'Generating code compilation binaries', is_correct: false },
      { option_label: 'D', option_text: 'Replacing CI pipelines completely', is_correct: false },
    ],
  },
  {
    id: 9093,
    resourceTitleKey: 'Exploratory Testing Guide',
    skillName: 'Exploratory Testing',
    question_text: 'Which heuristic helps generate exploratory test ideas across inputs, states, and flows?',
    explanation: 'Boundary values, invalid inputs, interrupts, and multi-tab state checks uncover subtle real-world bugs.',
    options: [
      { option_label: 'A', option_text: 'Testing empty inputs, rapid repeats, back-button flows, and boundary values', is_correct: true },
      { option_label: 'B', option_text: 'Testing only the happy path with one valid user', is_correct: false },
      { option_label: 'C', option_text: 'Ignoring network timeouts', is_correct: false },
      { option_label: 'D', option_text: 'Never clearing form fields', is_correct: false },
    ],
  },

  // 11. Python & Pytest Essentials
  {
    id: 9101,
    resourceTitleKey: 'Python & Pytest Essentials',
    skillName: 'Python / OOP Basics',
    question_text: 'In Python OOP, which method initializes a newly created class instance?',
    explanation: '__init__(self, ...) runs when instantiating a new object to set up instance attributes.',
    options: [
      { option_label: 'A', option_text: '__init__', is_correct: true },
      { option_label: 'B', option_text: '__start__', is_correct: false },
      { option_label: 'C', option_text: 'constructor()', is_correct: false },
      { option_label: 'D', option_text: 'newInstance()', is_correct: false },
    ],
  },
  {
    id: 9102,
    resourceTitleKey: 'Python & Pytest Essentials',
    skillName: 'Python / OOP Basics',
    question_text: 'Which pytest decorator runs one test function across several input/output pairs?',
    explanation: '@pytest.mark.parametrize avoids duplicating test functions for boundary and equivalence cases.',
    options: [
      { option_label: 'A', option_text: '@pytest.mark.parametrize', is_correct: true },
      { option_label: 'B', option_text: '@pytest.loop_inputs', is_correct: false },
      { option_label: 'C', option_text: '@staticmethod', is_correct: false },
      { option_label: 'D', option_text: '@property', is_correct: false },
    ],
  },
  {
    id: 9103,
    resourceTitleKey: 'Python & Pytest Essentials',
    skillName: 'Python / OOP Basics',
    question_text: 'What is the advantage of a Python set over a list when deduplicating extracted skill IDs?',
    explanation: 'Sets enforce uniqueness and provide O(1) average membership checks.',
    options: [
      { option_label: 'A', option_text: 'Automatic uniqueness and fast O(1) average membership lookups', is_correct: true },
      { option_label: 'B', option_text: 'Preserving duplicate items on purpose', is_correct: false },
      { option_label: 'C', option_text: 'Allowing SQL joins inside strings', is_correct: false },
      { option_label: 'D', option_text: 'Preventing iteration with for-loops', is_correct: false },
    ],
  },

  // 12. Agile Scrum Guide for QA
  {
    id: 9111,
    resourceTitleKey: 'Agile Scrum Guide for QA',
    skillName: 'Agile / Scrum QA',
    question_text: 'What does a shared "Definition of Done" (DoD) ensure at the end of a Scrum sprint?',
    explanation: 'The DoD defines agreed quality criteria (tests passed, reviewed, docs updated) before work is considered complete.',
    options: [
      { option_label: 'A', option_text: 'Every increment meets agreed quality and testing criteria before release', is_correct: true },
      { option_label: 'B', option_text: 'QA testing is skipped until next quarter', is_correct: false },
      { option_label: 'C', option_text: 'Developers never write unit tests', is_correct: false },
      { option_label: 'D', option_text: 'Sprint reviews are canceled', is_correct: false },
    ],
  },
  {
    id: 9112,
    resourceTitleKey: 'Agile Scrum Guide for QA',
    skillName: 'Agile / Scrum QA',
    question_text: 'When is the BEST time for QA Engineers to review acceptance criteria in Agile?',
    explanation: 'Shift-left QA reviews stories during backlog refinement/planning before coding starts.',
    options: [
      { option_label: 'A', option_text: 'During backlog refinement and sprint planning, before coding begins', is_correct: true },
      { option_label: 'B', option_text: 'Only after production release', is_correct: false },
      { option_label: 'C', option_text: 'Only during annual audits', is_correct: false },
      { option_label: 'D', option_text: 'After the retrospective closes', is_correct: false },
    ],
  },
  {
    id: 9113,
    resourceTitleKey: 'Agile Scrum Guide for QA',
    skillName: 'Agile / Scrum QA',
    question_text: 'Which Scrum ceremony focuses on inspecting team processes and improving QA collaboration next sprint?',
    explanation: 'The Sprint Retrospective identifies concrete process and collaboration improvements for upcoming sprints.',
    options: [
      { option_label: 'A', option_text: 'Sprint Retrospective', is_correct: true },
      { option_label: 'B', option_text: 'Daily Stand-up', is_correct: false },
      { option_label: 'C', option_text: 'Database Migration', is_correct: false },
      { option_label: 'D', option_text: 'Release Tagging', is_correct: false },
    ],
  },

  // 13. Stakeholder Communication in QA
  {
    id: 9121,
    resourceTitleKey: 'Stakeholder Communication in QA',
    skillName: 'Stakeholder Communication',
    question_text: 'When advising on a risky release deadline, how should QA communicate blockers to leadership?',
    explanation: 'Objective evidence, user impact, and risk options enable informed go/no-go decisions without blame.',
    options: [
      { option_label: 'A', option_text: 'Share factual evidence, customer impact, and open risk clearly so teams decide together', is_correct: true },
      { option_label: 'B', option_text: 'Hide failing test cases to avoid conflict', is_correct: false },
      { option_label: 'C', option_text: 'Promise zero bugs in production', is_correct: false },
      { option_label: 'D', option_text: 'Send only raw server stack traces with no summary', is_correct: false },
    ],
  },
  {
    id: 9122,
    resourceTitleKey: 'Stakeholder Communication in QA',
    skillName: 'Stakeholder Communication',
    question_text: 'Which element belongs at the top of an executive QA test summary report?',
    explanation: 'Decision-makers need scope, pass/fail overview, open high-severity risks, and release recommendation upfront.',
    options: [
      { option_label: 'A', option_text: 'Concise pass/fail metrics, tested scope, blocker risks, and known limits', is_correct: true },
      { option_label: 'B', option_text: '20 pages of debug timestamps', is_correct: false },
      { option_label: 'C', option_text: 'Personal opinions about teammate speed', is_correct: false },
      { option_label: 'D', option_text: 'Only passing screenshots while omitting failures', is_correct: false },
    ],
  },
  {
    id: 9123,
    resourceTitleKey: 'Stakeholder Communication in QA',
    skillName: 'Stakeholder Communication',
    question_text: 'Why should QA clearly label mocked or sample test evidence in stakeholder demos?',
    explanation: 'Transparency prevents stakeholders from mistaking demo fixtures for verified production readiness.',
    options: [
      { option_label: 'A', option_text: 'To prevent false confidence and keep readiness claims honest', is_correct: true },
      { option_label: 'B', option_text: 'Because mock tests never help during development', is_correct: false },
      { option_label: 'C', option_text: 'To make demos slower intentionally', is_correct: false },
      { option_label: 'D', option_text: 'To avoid explaining requirements', is_correct: false },
    ],
  },

  // 14. OWASP Testing Mindset & Security Checks
  {
    id: 9131,
    resourceTitleKey: 'OWASP Testing Mindset & Security Checks',
    skillName: 'Critical Thinking',
    question_text: 'What protects a web app most reliably against SQL injection attacks?',
    explanation: 'Parameterized queries / prepared statements separate SQL syntax from untrusted user data.',
    options: [
      { option_label: 'A', option_text: 'Parameterized queries / prepared statements', is_correct: true },
      { option_label: 'B', option_text: 'Checking input length only in frontend JavaScript', is_correct: false },
      { option_label: 'C', option_text: 'Hiding error pages with white text', is_correct: false },
      { option_label: 'D', option_text: 'Concatenating user strings directly into SQL', is_correct: false },
    ],
  },
  {
    id: 9132,
    resourceTitleKey: 'OWASP Testing Mindset & Security Checks',
    skillName: 'Critical Thinking',
    question_text: 'When testing authorization controls (Broken Access Control), what should a QA Engineer try?',
    explanation: 'Attempting to access another user’s resource ID or admin endpoint verifies server-side permission checks.',
    options: [
      { option_label: 'A', option_text: 'Requesting admin routes or another user’s ID with a standard student token', is_correct: true },
      { option_label: 'B', option_text: 'Checking only whether the button is visually hidden in CSS', is_correct: false },
      { option_label: 'C', option_text: 'Skipping API testing when UI looks fine', is_correct: false },
      { option_label: 'D', option_text: 'Testing only with the admin account', is_correct: false },
    ],
  },
  {
    id: 9133,
    resourceTitleKey: 'OWASP Testing Mindset & Security Checks',
    skillName: 'Critical Thinking',
    question_text: 'Why is input validation required on the server even when HTML forms already validate inputs?',
    explanation: 'Attackers can bypass browser forms using curl/Postman, so server-side validation is mandatory.',
    options: [
      { option_label: 'A', option_text: 'Client-side checks can be bypassed via direct API requests', is_correct: true },
      { option_label: 'B', option_text: 'Browsers ignore JavaScript completely', is_correct: false },
      { option_label: 'C', option_text: 'Server checks make CSS load faster', is_correct: false },
      { option_label: 'D', option_text: 'HTML validation encrypts passwords automatically', is_correct: false },
    ],
  },
];

const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;

export function normalizeQuestionStem(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function balanceQuizOptions(
  question: ResourceQuizQuestionSpec,
  roundSeed = 0,
): ResourceQuizQuestionSpec {
  const opts = question.options;
  const n = opts.length;
  if (n <= 1) return question;
  // Deterministic rotation based on question id + round seed so correct answers spread across A/B/C/D
  const safeSeed = Math.abs(Math.floor(roundSeed));
  const shift = ((question.id * 7) + Math.floor(question.id / 10) * 3 + safeSeed * 3) % n;
  const rotated = opts.map((_, idx) => {
    const src = opts[(idx - shift + n) % n];
    return {
      option_label: OPTION_LABELS[idx] ?? src.option_label,
      option_text: src.option_text,
      is_correct: src.is_correct,
    };
  });
  return {
    ...question,
    options: rotated,
  };
}

export function getBaseQuestionPoolForResource(
  resourceTitle: string,
  skillName: string,
): ResourceQuizQuestionSpec[] {
  const combined = [...RESOURCE_QUIZ_BANK, ...EXTRA_RESOURCE_QUIZ_BANK];
  const exact = combined.filter(
    (q) => q.resourceTitleKey.toLowerCase() === resourceTitle.toLowerCase(),
  );
  if (exact.length > 0) return exact;
  const bySkill = combined.filter(
    (q) => q.skillName.toLowerCase() === skillName.toLowerCase(),
  );
  if (bySkill.length > 0) return bySkill;
  return RESOURCE_QUIZ_BANK.slice(0, 6);
}

export function getQuizQuestionsForResource(
  resourceTitle: string,
  skillName: string,
): ResourceQuizQuestionSpec[] {
  return getBaseQuestionPoolForResource(resourceTitle, skillName)
    .slice(0, 3)
    .map((q) => balanceQuizOptions(q, 0));
}

export interface RawGeneratedQuizQuestion {
  question_text?: unknown;
  explanation?: unknown;
  options?: unknown;
}

export function validateGeneratedQuizQuestions(params: {
  rawItems: RawGeneratedQuizQuestion[];
  startingId: number;
  resourceTitle: string;
  skillName: string;
  existingQuestionStems: Set<string>;
  roundSeed?: number;
}): ResourceQuizQuestionSpec[] {
  const {
    rawItems,
    startingId,
    resourceTitle,
    skillName,
    existingQuestionStems,
    roundSeed = 1,
  } = params;

  const seenInBatch = new Set<string>();
  const accepted: ResourceQuizQuestionSpec[] = [];
  let nextId = startingId;

  for (const item of rawItems) {
    if (!item || typeof item !== 'object') continue;
    const questionText =
      typeof item.question_text === 'string' ? item.question_text.trim() : '';
    const explanation =
      typeof item.explanation === 'string' ? item.explanation.trim() : '';
    if (questionText.length < 10 || explanation.length < 5) continue;

    const stem = normalizeQuestionStem(questionText);
    if (!stem || existingQuestionStems.has(stem) || seenInBatch.has(stem)) continue;

    if (!Array.isArray(item.options) || item.options.length !== 4) continue;

    const parsedOpts: Array<{ option_label: string; option_text: string; is_correct: boolean }> = [];
    const seenOptTexts = new Set<string>();
    let validOpts = true;
    let correctCount = 0;

    item.options.forEach((rawOpt, idx) => {
      if (!rawOpt || typeof rawOpt !== 'object') {
        validOpts = false;
        return;
      }
      const optObj = rawOpt as { option_text?: unknown; is_correct?: unknown };
      const text =
        typeof optObj.option_text === 'string'
          ? optObj.option_text.trim().replace(/^[A-D][.):]\s+/i, '')
          : '';
      const isCorrect = optObj.is_correct === true;
      const optKey = text.toLowerCase();
      if (!text || seenOptTexts.has(optKey)) {
        validOpts = false;
        return;
      }
      seenOptTexts.add(optKey);
      if (isCorrect) correctCount += 1;
      parsedOpts.push({
        option_label: OPTION_LABELS[idx] ?? String(idx + 1),
        option_text: text,
        is_correct: isCorrect,
      });
    });

    if (!validOpts || parsedOpts.length !== 4 || correctCount !== 1) continue;

    seenInBatch.add(stem);
    const spec: ResourceQuizQuestionSpec = {
      id: nextId++,
      resourceTitleKey: resourceTitle,
      skillName,
      question_text: questionText,
      explanation,
      options: parsedOpts,
    };
    accepted.push(balanceQuizOptions(spec, roundSeed + accepted.length));
  }

  return accepted;
}

export function selectFreshQuizQuestions(params: {
  pool: ResourceQuizQuestionSpec[];
  seenStems: Set<string>;
  lastSessionIds?: Set<number>;
  count?: number;
  roundSeed?: number;
}): {
  selected: ResourceQuizQuestionSpec[];
  wrappedAround: boolean;
} {
  const { pool, seenStems, lastSessionIds = new Set(), count = 3, roundSeed = 0 } = params;
  if (pool.length === 0) return { selected: [], wrappedAround: false };

  const unseen = pool.filter((q) => !seenStems.has(normalizeQuestionStem(q.question_text)));
  const rotate = <T,>(items: T[], offset: number): T[] => {
    if (items.length <= 1) return [...items];
    const k = ((offset % items.length) + items.length) % items.length;
    return [...items.slice(k), ...items.slice(0, k)];
  };

  let picked: ResourceQuizQuestionSpec[] = [];
  let wrappedAround = false;

  if (unseen.length >= count) {
    picked = unseen.slice(0, count);
  } else {
    picked = [...unseen];
    wrappedAround = unseen.length === 0;
    const pickedIds = new Set(picked.map((q) => q.id));
    // Prefer questions not shown in the immediately previous session
    const seenNotLast = pool.filter((q) => !pickedIds.has(q.id) && !lastSessionIds.has(q.id));
    const rotatedFallback = rotate(seenNotLast, roundSeed);
    for (const q of rotatedFallback) {
      if (picked.length >= count) break;
      picked.push(q);
      pickedIds.add(q.id);
    }
    if (picked.length < count) {
      const remaining = rotate(
        pool.filter((q) => !pickedIds.has(q.id)),
        roundSeed,
      );
      for (const q of remaining) {
        if (picked.length >= count) break;
        picked.push(q);
        pickedIds.add(q.id);
      }
    }
  }

  return {
    selected: picked.map((q) => balanceQuizOptions(q, roundSeed)),
    wrappedAround,
  };
}

