import { computeContentHash } from './domain.ts';
import { CareerMateStore, hashPassword } from './store.ts';

export const SAMPLE_STUDENT_EMAIL = 'nimali@university.ac.lk';
export const SAMPLE_ADMIN_EMAIL = 'admin@careermate.edu';

interface QuestionSpec {
  category: string;
  skill: string;
  type: 'objective' | 'scenario_based';
  level: 'basic' | 'intermediate' | 'advanced';
  scenario?: string;
  q: string;
  options: Array<[string, string, boolean]>;
  exp: string;
}

const QUESTION_BANK: QuestionSpec[] = [
  // 1. Manual Testing (5)
  {
    category: 'manual-testing',
    skill: 'Test Case Design',
    type: 'objective',
    level: 'basic',
    q: 'A password length field accepts 8 to 20 characters inclusive. Which set represents valid boundary values to test?',
    options: [
      ['A', '7, 8, 20, 21', true],
      ['B', '1, 10, 100', false],
      ['C', '8, 12, 16', false],
      ['D', '0, 5, 25', false],
    ],
    exp: 'Boundary value analysis tests immediately below, at, and above minimum and maximum edges (7, 8, 20, 21).',
  },
  {
    category: 'manual-testing',
    skill: 'Test Case Design',
    type: 'objective',
    level: 'intermediate',
    q: 'Which black-box technique reduces redundant tests by grouping inputs expected to behave identically?',
    options: [
      ['A', 'Equivalence partitioning', true],
      ['B', 'Fuzz mutation only', false],
      ['C', 'Code coverage profiling', false],
      ['D', 'Load soaking', false],
    ],
    exp: 'Equivalence partitioning divides inputs into classes where one representative validates the whole partition.',
  },
  {
    category: 'manual-testing',
    skill: 'Defect Reporting',
    type: 'scenario_based',
    level: 'intermediate',
    scenario: 'A checkout coupon fails only when currency is switched to LKR after adding two discounted items.',
    q: 'Which element is MOST critical to make the bug report immediately reproducible for engineers?',
    options: [
      ['A', 'Exact preconditions, ordered reproduction steps, expected vs actual results, and environment logs', true],
      ['B', 'A one-line summary stating checkout is broken', false],
      ['C', 'Assigning severity Critical without steps', false],
      ['D', 'Retesting on production before logging', false],
    ],
    exp: 'Clear preconditions, ordered steps, actual vs expected output, and logs make defects actionable.',
  },
  {
    category: 'manual-testing',
    skill: 'Defect Reporting',
    type: 'objective',
    level: 'basic',
    q: 'A typo appears in a rarely visited Help footer, while core payments work normally. How are severity and priority usually rated?',
    options: [
      ['A', 'Low severity, Low priority', true],
      ['B', 'Critical severity, High priority', false],
      ['C', 'High severity, Low availability', false],
      ['D', 'Urgent priority automatically', false],
    ],
    exp: 'Minor cosmetic text issues with minimal business impact map to low severity and low priority.',
  },
  {
    category: 'manual-testing',
    skill: 'Exploratory Testing',
    type: 'objective',
    level: 'intermediate',
    q: 'What defines structured session-based exploratory testing compared to ad-hoc clicking?',
    options: [
      ['A', 'Testing guided by a time-boxed charter, contemporaneous notes, and debriefing', true],
      ['B', 'Executing automated nightly smoke suites', false],
      ['C', 'Skipping defect documentation', false],
      ['D', 'Testing without learning product requirements', false],
    ],
    exp: 'Session-based exploratory testing uses explicit test charters, timed sessions, and captured observations.',
  },
  // 2. Automation Testing (5 — keeping CI/CD Basics unassessed for realistic baseline!)
  {
    category: 'automation-testing',
    skill: 'Selenium WebDriver',
    type: 'objective',
    level: 'basic',
    q: 'Why should Selenium tests avoid hardcoded Thread.sleep delays in favor of explicit WebDriverWait conditions?',
    options: [
      ['A', 'Explicit waits poll until an expected state occurs, reducing flakiness and wasted execution time', true],
      ['B', 'Explicit waits disable browser JavaScript', false],
      ['C', 'Thread.sleep bypasses authentication', false],
      ['D', 'Explicit waits remove the need for locators', false],
    ],
    exp: 'Explicit waits wait only as long as necessary until visibility or clickability holds.',
  },
  {
    category: 'automation-testing',
    skill: 'Selenium WebDriver',
    type: 'scenario_based',
    level: 'intermediate',
    scenario: 'Sixteen UI tests fail whenever a single login button ID changes across releases.',
    q: 'Which automation design pattern best isolates locator updates to one maintainable class?',
    options: [
      ['A', 'Page Object Model (POM)', true],
      ['B', 'Duplicating XPath selectors inside every test', false],
      ['C', 'Record-and-playback scripts', false],
      ['D', 'Disabling headless mode', false],
    ],
    exp: 'POM encapsulates page locators and interactions so UI changes are updated in one place.',
  },
  {
    category: 'automation-testing',
    skill: 'Cypress',
    type: 'objective',
    level: 'intermediate',
    q: "How does Cypress handle built-in DOM assertions like .should('be.visible')?",
    options: [
      ['A', 'Cypress automatically retries commands and assertions until timeout before failing', true],
      ['B', 'Cypress requires manual while-loops around every click', false],
      ['C', 'Cypress evaluates assertions only on SSR HTML', false],
      ['D', 'Cypress executes assertions synchronously outside the browser', false],
    ],
    exp: 'Automatic command queueing and retry-ability reduce timing race conditions in SPAs.',
  },
  {
    category: 'automation-testing',
    skill: 'Cypress',
    type: 'objective',
    level: 'intermediate',
    q: 'Which attribute best stabilizes UI automation selectors against CSS styling refactors?',
    options: [
      ['A', 'Dedicated data-testid / data-cy attributes', true],
      ['B', 'Auto-generated Tailwind utility class chains', false],
      ['C', 'Deep positional XPath with div[4]/span[2]', false],
      ['D', 'Dynamic computed colors', false],
    ],
    exp: 'Dedicated test attributes decouple automation from visual layout and styling changes.',
  },
  {
    category: 'automation-testing',
    skill: 'BDD / Cucumber',
    type: 'objective',
    level: 'basic',
    q: 'In Gherkin feature files, what do the keywords Given, When, and Then represent?',
    options: [
      ['A', 'Precondition context, user action/event, and expected observable outcome', true],
      ['B', 'Database schema, SQL index, and foreign key', false],
      ['C', 'Build stage, deploy stage, and rollback', false],
      ['D', 'Unit mock, stub, and spy', false],
    ],
    exp: 'Given establishes preconditions, When triggers behavior, and Then asserts expected outcomes.',
  },
  // 3. API Testing (5)
  {
    category: 'api-testing',
    skill: 'REST API Testing',
    type: 'scenario_based',
    level: 'intermediate',
    scenario: 'A REST API returns 200 OK with an empty body when a client calls GET /orders/9999, an order ID that does not exist.',
    q: 'What is the most appropriate expected HTTP behaviour for this request?',
    options: [
      ['A', '200 OK with an empty list', false],
      ['B', '404 Not Found with a clear error message', true],
      ['C', '500 Internal Server Error', false],
      ['D', '302 Redirect to the orders list', false],
    ],
    exp: 'Missing single-resource lookups should return 404 Not Found rather than silent 200 OK.',
  },
  {
    category: 'api-testing',
    skill: 'REST API Testing',
    type: 'objective',
    level: 'basic',
    q: 'Which HTTP status code specifically indicates an authenticated student lacks permission to open an Admin endpoint?',
    options: [
      ['A', '401 Unauthorized', false],
      ['B', '403 Forbidden', true],
      ['C', '409 Conflict', false],
      ['D', '204 No Content', false],
    ],
    exp: '401 covers missing/invalid credentials; 403 indicates valid authentication without required authorization.',
  },
  {
    category: 'api-testing',
    skill: 'REST API Testing',
    type: 'objective',
    level: 'intermediate',
    q: 'Which HTTP methods are defined as idempotent when repeated with the same payload and resource URI?',
    options: [
      ['A', 'GET and PUT', true],
      ['B', 'POST and CONNECT', false],
      ['C', 'POST only', false],
      ['D', 'TRACE and POST', false],
    ],
    exp: 'Repeating identical GET or PUT requests produces the same resource state, unlike non-idempotent POST.',
  },
  {
    category: 'api-testing',
    skill: 'Postman & Assertions',
    type: 'objective',
    level: 'basic',
    q: 'Where do automated response assertions live inside a Postman request execution lifecycle?',
    options: [
      ['A', 'In the Tests / Post-response script tab using pm.test() and pm.expect()', true],
      ['B', 'Inside DNS resolver settings', false],
      ['C', 'Inside binary image attachments', false],
      ['D', 'Only inside CSS stylesheets', false],
    ],
    exp: 'Postman post-response scripts execute assertions right after receiving the HTTP response.',
  },
  {
    category: 'api-testing',
    skill: 'Postman & Assertions',
    type: 'scenario_based',
    level: 'intermediate',
    scenario: 'Your QA suite must reuse an auth token from POST /login across 25 downstream Postman collection requests.',
    q: 'Which approach avoids manually copy-pasting tokens before each run?',
    options: [
      ['A', 'Parse JSON in the login Tests script and save it via pm.environment.set()', true],
      ['B', 'Commit plain tokens into GitHub README', false],
      ['C', 'Disable authentication checks on all endpoints', false],
      ['D', 'Hardcode an expired static string', false],
    ],
    exp: 'Storing dynamic tokens in environment/collection variables keeps Newman and collection runs automated.',
  },
  // 4. Programming (5)
  {
    category: 'programming',
    skill: 'Python / OOP Basics',
    type: 'objective',
    level: 'basic',
    q: 'In pytest, what is the primary purpose of using a @pytest.fixture?',
    options: [
      ['A', 'Provide reusable, isolated setup and teardown dependencies to test functions', true],
      ['B', 'Suppress failing assertions silently', false],
      ['C', 'Compile Python into browser HTML', false],
      ['D', 'Skip database rollbacks', false],
    ],
    exp: 'Pytest fixtures keep test setup/teardown modular and cleanly scoped across tests.',
  },
  {
    category: 'programming',
    skill: 'Python / OOP Basics',
    type: 'objective',
    level: 'intermediate',
    q: 'What is the key difference between a Python list and a Python dict when storing skill weights by skill ID?',
    options: [
      ['A', 'Dicts provide O(1) average key-value lookup by skill ID, whereas lists index by sequential position', true],
      ['B', 'Lists enforce unique hash keys automatically', false],
      ['C', 'Dicts cannot hold floating-point decimals', false],
      ['D', 'Lists store unordered key-value pairs', false],
    ],
    exp: 'Hash-mapped dictionaries allow direct key lookup without linear scanning.',
  },
  {
    category: 'programming',
    skill: 'Python / OOP Basics',
    type: 'scenario_based',
    level: 'intermediate',
    scenario: 'A weighted average function throws ZeroDivisionError when evaluating a student with zero assessed skills.',
    q: "What is the cleanest defensive fix matching CareerMate's rule?",
    options: [
      ['A', "Guard empty denominator (sum(Wi) == 0) and return None ('Not Yet Assessed'), never 0%", true],
      ['B', 'Divide by 1 and return 0% skill match', false],
      ['C', 'Catch Exception and return 100%', false],
      ['D', 'Force unassessed skills to score 50%', false],
    ],
    exp: 'Zero evidence must return None / Not Yet Assessed rather than manufacturing misleading zero scores.',
  },
  {
    category: 'programming',
    skill: 'Python / OOP Basics',
    type: 'objective',
    level: 'basic',
    q: 'Which OOP principle lets different document parsers (PDF, DOCX) share a common extract_text() interface?',
    options: [
      ['A', 'Polymorphism', true],
      ['B', 'Global mutable state', false],
      ['C', 'Circular inheritance', false],
      ['D', 'SQL denormalization', false],
    ],
    exp: 'Polymorphism allows callers to invoke a uniform method across distinct parser implementations.',
  },
  {
    category: 'programming',
    skill: 'Python / OOP Basics',
    type: 'objective',
    level: 'intermediate',
    q: 'Which decorator allows parameterized multi-case inputs inside one clean pytest test function?',
    options: [
      ['A', '@pytest.mark.parametrize', true],
      ['B', '@staticmethod', false],
      ['C', '@property', false],
      ['D', '@lru_cache', false],
    ],
    exp: '@pytest.mark.parametrize runs one test body cleanly across multiple boundary inputs and expected outputs.',
  },
  // 5. Database Testing (5)
  {
    category: 'database-testing',
    skill: 'SQL Queries',
    type: 'scenario_based',
    level: 'intermediate',
    scenario: 'You need to count how many failed test executions exist per test suite in PostgreSQL.',
    q: 'Which SQL query returns the number of failed test executions for each test suite?',
    options: [
      ['A', "SELECT suite_id, COUNT(*) FROM executions WHERE status = 'FAILED' GROUP BY suite_id;", true],
      ['B', 'SELECT COUNT(suite_id) FROM executions ORDER BY status;', false],
      ['C', "SELECT * FROM executions HAVING status = 'FAILED';", false],
      ['D', 'SELECT suite_id FROM executions GROUP BY status;', false],
    ],
    exp: "Filtering WHERE status = 'FAILED' before GROUP BY suite_id accurately counts failed rows per suite.",
  },
  {
    category: 'database-testing',
    skill: 'SQL Queries',
    type: 'objective',
    level: 'basic',
    q: 'Which SQL constraint stops a student_answers row from pointing to a non-existent attempt_id?',
    options: [
      ['A', 'FOREIGN KEY constraint', true],
      ['B', 'ORDER BY clause', false],
      ['C', 'LIMIT offset', false],
      ['D', 'LIKE pattern', false],
    ],
    exp: 'Foreign keys guarantee referential integrity between child rows and existing parent primary/unique keys.',
  },
  {
    category: 'database-testing',
    skill: 'SQL Queries',
    type: 'objective',
    level: 'intermediate',
    q: "How does LEFT JOIN behave when matching all skills against a student's assessed skill_assessment_results?",
    options: [
      ['A', 'Keeps every skill row and fills NULL for missing assessment columns instead of dropping unassessed skills', true],
      ['B', 'Drops unassessed skills silently', false],
      ['C', 'Replaces NULL scores with 0 automatically', false],
      ['D', 'Deletes unmatched rows from skills', false],
    ],
    exp: 'LEFT JOIN retains all skills while leaving unmatched assessment scores NULL cleanly.',
  },
  {
    category: 'database-testing',
    skill: 'SQL Queries',
    type: 'objective',
    level: 'intermediate',
    q: 'Why should database verification tests check CHECK constraints in PostgreSQL directly as well as Pydantic schemas?',
    options: [
      ['A', 'PostgreSQL CHECK constraints protect data integrity even against direct SQL or script writes', true],
      ['B', 'Pydantic runs inside browser CSS', false],
      ['C', 'CHECK constraints slow down SELECT 1', false],
      ['D', 'Alembic ignores Pydantic models', false],
    ],
    exp: 'Defense-in-depth enforces invariants at both API validation and PostgreSQL storage layers.',
  },
  {
    category: 'database-testing',
    skill: 'SQL Queries',
    type: 'objective',
    level: 'basic',
    q: 'What does a UNIQUE index on lower(email) prevent in PostgreSQL?',
    options: [
      ['A', 'Duplicate accounts differing only by uppercase/lowercase letters', true],
      ['B', 'Inserting two different students with unique emails', false],
      ['C', 'Storing timestamps in UTC', false],
      ['D', 'Updating user passwords', false],
    ],
    exp: 'A functional unique index on lower(email) rejects case-variant duplicate registrations.',
  },
  // 6. Testing Methodologies (5)
  {
    category: 'testing-methodologies',
    skill: 'Agile / Scrum QA',
    type: 'objective',
    level: 'basic',
    q: 'What is the main goal of regression testing before releasing a new sprint increment?',
    options: [
      ['A', 'Verify previously working features remain unbroken after recent code changes', true],
      ['B', 'Skip writing acceptance tests for new stories', false],
      ['C', 'Delete historical bug logs', false],
      ['D', 'Replace unit tests entirely with manual smoke checks', false],
    ],
    exp: 'Regression testing guards existing capabilities against unintended side effects.',
  },
  {
    category: 'testing-methodologies',
    skill: 'Agile / Scrum QA',
    type: 'objective',
    level: 'basic',
    q: 'In the Software Testing Life Cycle (STLC), when should test conditions and edge cases ideally start being identified?',
    options: [
      ['A', 'Early during requirements & acceptance criteria analysis', true],
      ['B', 'Only after production deployment', false],
      ['C', 'After all bugs are closed', false],
      ['D', 'Only when a customer reports an incident', false],
    ],
    exp: 'Shift-left testing finds ambiguity during requirements analysis before defects enter code.',
  },
  {
    category: 'testing-methodologies',
    skill: 'Agile / Scrum QA',
    type: 'scenario_based',
    level: 'intermediate',
    scenario: 'Two hours remain before sprint demo; payment authentication was refactored while static About page text changed.',
    q: 'How should risk-based testing prioritize remaining execution?',
    options: [
      ['A', 'Prioritize high-risk payment and authentication workflows before low-risk UI copy checks', true],
      ['B', 'Spend both hours reviewing footer typography first', false],
      ['C', 'Run tests alphabetically regardless of risk', false],
      ['D', 'Mark untested modules as Passed', false],
    ],
    exp: 'Risk-based prioritization targets areas with highest failure probability and business severity.',
  },
  {
    category: 'testing-methodologies',
    skill: 'Agile / Scrum QA',
    type: 'objective',
    level: 'basic',
    q: "How does Verification differ from Validation in QA standards (ISTQB)?",
    options: [
      ['A', "Verification checks conformance to specifications ('building it right'); Validation checks stakeholder fit ('building the right product')", true],
      ['B', 'Validation only compiles syntax', false],
      ['C', 'Verification only runs in production', false],
      ['D', 'They are strictly identical synonyms', false],
    ],
    exp: 'Verification evaluates against specs; validation ensures fitness for real user needs.',
  },
  {
    category: 'testing-methodologies',
    skill: 'Agile / Scrum QA',
    type: 'objective',
    level: 'intermediate',
    q: 'Why does the Test Pyramid place many fast unit tests at its base and fewer end-to-end UI tests at the top?',
    options: [
      ['A', 'Unit tests execute fast and isolate logic cheaply, while broad UI suites cost more to run and maintain', true],
      ['B', 'UI tests cannot detect integration flows', false],
      ['C', 'Unit tests replace database migrations', false],
      ['D', 'End-to-end tests are disallowed in Agile', false],
    ],
    exp: 'A balanced pyramid delivers quick feedback at the base while reserving E2E tests for key user journeys.',
  },
  // 7. Professional Skills (5)
  {
    category: 'professional-skills',
    skill: 'Stakeholder Communication',
    type: 'scenario_based',
    level: 'intermediate',
    scenario: 'A product owner pushes to ship tonight despite two unresolved high-severity checkout crashes.',
    q: 'How should a QA Engineer communicate release status professionally?',
    options: [
      ['A', 'Present factual failure evidence, customer risk, and reproducible impact so leadership makes an informed go/no-go decision', true],
      ['B', 'Hide the crash logs to avoid conflict', false],
      ['C', 'Declare an unofficial pass guarantee', false],
      ['D', 'Blame developers publicly during stand-up', false],
    ],
    exp: 'Objective risk communication empowers stakeholders without hidden defects or blame.',
  },
  {
    category: 'professional-skills',
    skill: 'Stakeholder Communication',
    type: 'objective',
    level: 'basic',
    q: 'What makes a sprint QA test summary report clear for both developers and non-technical stakeholders?',
    options: [
      ['A', 'Concise pass/fail counts, open blocker severity, tested scope, and known limitations', true],
      ['B', 'Raw 40MB stack traces with zero summary', false],
      ['C', 'Assuming untested features work cleanly', false],
      ['D', 'Omitting environment versions', false],
    ],
    exp: 'Clear test summaries separate observed scope from open risks and limitations.',
  },
  {
    category: 'professional-skills',
    skill: 'Critical Thinking',
    type: 'scenario_based',
    level: 'intermediate',
    scenario: 'An assessment endpoint returns intermittent timeouts every fifth submission under concurrency.',
    q: 'What is the strongest next investigative step?',
    options: [
      ['A', 'Inspect logs, DB lock/transaction behavior, and isolate a repeatable minimal load test', true],
      ['B', 'Close the issue as Cannot Reproduce immediately', false],
      ['C', 'Increase frontend timeout to 10 minutes', false],
      ['D', 'Delete every fifth database row', false],
    ],
    exp: 'Systematic root-cause isolation diagnoses race conditions or connection/lock contention.',
  },
  {
    category: 'professional-skills',
    skill: 'Critical Thinking',
    type: 'objective',
    level: 'intermediate',
    q: 'Why should a QA Engineer challenge ambiguous acceptance criteria before implementation starts?',
    options: [
      ['A', 'Resolving edge cases early avoids rework, conflicting assumptions, and escaped defects', true],
      ['B', 'Ambiguity improves test coverage automatically', false],
      ['C', 'Developers prefer discovering missing edge cases after release', false],
      ['D', 'Acceptance criteria are unrelated to test design', false],
    ],
    exp: 'Clarifying edge cases upstream aligns developers, QA, and stakeholders from day one.',
  },
  {
    category: 'professional-skills',
    skill: 'Critical Thinking',
    type: 'objective',
    level: 'basic',
    q: 'Why must QA test reports distinguish sample/mocked test fixtures from real verified production evidence?',
    options: [
      ['A', 'Evidence transparency prevents false confidence and ensures stakeholders judge real readiness accurately', true],
      ['B', 'Mock data always outperforms real evidence', false],
      ['C', 'Production monitoring is unnecessary when mocks pass', false],
      ['D', 'Real evidence should stay hidden', false],
    ],
    exp: 'Ethical engineering distinguishes synthetic test fixtures from real evidence.',
  },
];

export function seedStore(store: CareerMateStore): void {
  if (store.careerRoles.length > 0) return;

  // 1. Career Roles
  const rolesData: Array<[string, string, string, 'active' | 'planned', boolean, number]> = [
    [
      'qa-engineer',
      'QA Engineer',
      'Quality Assurance Engineers ensure software reliability through test design, defect reporting, API verification, SQL checks, and test automation.',
      'active',
      true,
      1,
    ],
    [
      'software-engineer',
      'Software Engineer',
      'Planned future IT career role pathway (architecture ready; not yet enabled for assessments).',
      'planned',
      false,
      2,
    ],
    [
      'business-analyst',
      'Business Analyst',
      'Planned future IT career role pathway (architecture ready; not yet enabled for assessments).',
      'planned',
      false,
      3,
    ],
    [
      'devops-engineer',
      'DevOps Engineer',
      'Planned future IT career role pathway (architecture ready; not yet enabled for assessments).',
      'planned',
      false,
      4,
    ],
  ];

  for (const [slug, title, desc, status, isActive, order] of rolesData) {
    store.careerRoles.push({
      id: store.nextId(),
      slug,
      title,
      description: desc,
      status,
      is_active: isActive,
      display_order: order,
    });
  }
  const qaRole = store.careerRoles[0];

  // 2. Categories
  const categoriesData: Array<[string, string, 'technical' | 'professional', string, number]> = [
    ['Manual Testing', 'manual-testing', 'technical', 'Core test case design, defect triage, and exploratory testing.', 1],
    ['Automation Testing', 'automation-testing', 'technical', 'Browser automation frameworks, BDD, and CI/CD pipelines.', 2],
    ['API Testing', 'api-testing', 'technical', 'HTTP contract validation, Postman, status codes, and payloads.', 3],
    ['Programming', 'programming', 'technical', 'Scripting fundamentals, OOP, and maintainable test helper code.', 4],
    ['Database Testing', 'database-testing', 'technical', 'SQL verification, joins, constraints, and data integrity checks.', 5],
    ['Testing Methodologies', 'testing-methodologies', 'technical', 'Agile/Scrum QA practices, SDLC/STLC, and risk-based planning.', 6],
    ['Professional Skills', 'professional-skills', 'professional', 'Stakeholder communication, root-cause thinking, and collaboration.', 7],
  ];

  const catBySlug = new Map<string, number>();
  for (const [name, slug, catType, desc, order] of categoriesData) {
    const id = store.nextId();
    store.categories.push({
      id,
      career_role_id: qaRole.id,
      name,
      slug,
      category_type: catType,
      description: desc,
      display_order: order,
    });
    catBySlug.set(slug, id);
  }

  // 3. Skills + Synonyms
  const skillsData: Array<[string, string, 'technical' | 'professional', string, number, string[]]> = [
    ['Test Case Design', 'manual-testing', 'technical', 'intermediate', 85, ['test case writing', 'test cases', 'equivalence partitioning', 'boundary value analysis']],
    ['Defect Reporting', 'manual-testing', 'technical', 'intermediate', 80, ['bug reporting', 'bug tracking', 'jira defects', 'defect lifecycle']],
    ['Exploratory Testing', 'manual-testing', 'technical', 'basic', 75, ['charter testing', 'adhoc testing', 'session based testing']],
    ['Selenium WebDriver', 'automation-testing', 'technical', 'intermediate', 80, ['selenium', 'webdriver', 'browser automation']],
    ['Cypress', 'automation-testing', 'technical', 'intermediate', 75, ['cypress io', 'cypress testing', 'e2e cypress']],
    ['BDD / Cucumber', 'automation-testing', 'technical', 'basic', 65, ['cucumber', 'gherkin', 'behavior driven development', 'bdd']],
    ['CI/CD Basics', 'automation-testing', 'technical', 'basic', 60, ['ci/cd', 'jenkins', 'github actions', 'continuous integration']],
    ['REST API Testing', 'api-testing', 'technical', 'intermediate', 80, ['api testing', 'rest api', 'http testing', 'json schema validation']],
    ['Postman & Assertions', 'api-testing', 'technical', 'intermediate', 75, ['postman', 'postman collections', 'newman']],
    ['Python / OOP Basics', 'programming', 'technical', 'intermediate', 70, ['python', 'object oriented programming', 'pytest', 'scripting']],
    ['SQL Queries', 'database-testing', 'technical', 'intermediate', 75, ['sql', 'postgresql', 'database validation', 'sql joins']],
    ['Agile / Scrum QA', 'testing-methodologies', 'technical', 'intermediate', 75, ['agile', 'scrum', 'sprint testing', 'stlc', 'regression testing']],
    ['Stakeholder Communication', 'professional-skills', 'professional', 'intermediate', 75, ['communication', 'collaboration', 'teamwork', 'cross functional']],
    ['Critical Thinking', 'professional-skills', 'professional', 'intermediate', 75, ['analytical thinking', 'root cause analysis', 'problem solving', 'attention to detail']],
  ];

  const skillByName = new Map<string, number>();
  for (const [name, catSlug, stype, level, targetPct, synonyms] of skillsData) {
    const id = store.nextId();
    store.skills.push({
      id,
      career_role_id: qaRole.id,
      category_id: catBySlug.get(catSlug)!,
      name,
      normalized_name: name.toLowerCase(),
      skill_type: stype,
      description: `Starter QA competency benchmark for ${name}.`,
      target_competency_level: level,
      target_score_pct: targetPct,
      is_active: true,
    });
    skillByName.set(name, id);
    for (const syn of synonyms) {
      store.synonyms.push({
        id: store.nextId(),
        skill_id: id,
        career_role_id: qaRole.id,
        synonym: syn,
        normalized_synonym: syn.trim().toLowerCase(),
        source: 'manual',
      });
    }
  }

  // 4. Users (Admin + Sample Student)
  const nowIso = new Date().toISOString();
  const adminUser = {
    id: store.nextId(),
    full_name: 'CareerMate Admin',
    email: SAMPLE_ADMIN_EMAIL,
    password_hash: hashPassword('AdminPass123!'),
    role: 'admin' as const,
    is_active: true,
    is_sample_data: true,
    last_login_at: nowIso,
    created_at: new Date(Date.now() - 86_400_000 * 40).toISOString(),
  };
  store.users.push(adminUser);
  store.preferences.push({
    user_id: adminUser.id,
    theme_mode: 'light',
    email_notifications: true,
    assessment_reminders: true,
    roadmap_reminders: true,
  });

  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  const studentUser = {
    id: store.nextId(),
    full_name: 'Nimali Perera',
    email: SAMPLE_STUDENT_EMAIL,
    password_hash: hashPassword('StudentPass123!'),
    role: 'student' as const,
    is_active: true,
    is_sample_data: true,
    last_login_at: nowIso,
    created_at: new Date(Date.now() - 86_400_000 * 21).toISOString(),
  };
  store.users.push(studentUser);
  store.profiles.push({
    id: store.nextId(),
    user_id: studentUser.id,
    selected_career_role_id: qaRole.id,
    university_name: 'University of Vavuniya',
    degree_program: 'BSc (Hons) in Information and Communication Technology',
    academic_year: 'Year 3',
    student_id_number: '2022/ICTS/129',
    phone: '+94 77 123 4567',
    bio: 'Sample student profile demonstrating the QA Engineer readiness workflow.',
    avatar_url: null,
    xp_total: 0,
    current_level: 1,
    streak_days: 4,
    last_activity_date: yesterday,
    onboarding_completed: true,
  });
  store.preferences.push({
    user_id: studentUser.id,
    theme_mode: 'light',
    email_notifications: true,
    assessment_reminders: true,
    roadmap_reminders: true,
  });

  // 5. 36 Illustrative Job Descriptions + Real Extraction + Weights
  const jdArchetypes = [
    'Required: Strong hands-on experience in Test Case Design, Defect Reporting, REST API Testing, Postman, and SQL Queries. Agile Scrum workflow and Stakeholder Communication required. Selenium WebDriver is preferred.',
    'Must have Test Case Design, Selenium WebDriver, and Regression Testing in Agile Scrum teams. Hands-on REST API Testing, SQL joins, and Defect Reporting essential. CI/CD Basics with GitHub Actions is a plus.',
    'Essential skills: Test Case Design, Defect Reporting, Exploratory Testing, Postman collections, and SQL Queries. Experience with Cypress e2e testing and Critical Thinking required.',
    'Required: Automation Testing with Selenium WebDriver and Cypress, REST API Testing assertions, Python scripting, and Agile STLC practices. BDD / Cucumber and Jenkins nice to have.',
    'Looking for QA Engineer proficient in Manual Testing (Test Case Design, Defect Reporting, Exploratory Testing), SQL Queries for database validation, REST API Testing, and Stakeholder Communication.',
    'Must have solid experience in Test Case Design, Defect Reporting, Agile Scrum QA, REST API Testing, Postman, SQL Queries, and Selenium WebDriver. Preferred: Cypress and BDD / Cucumber.',
  ];

  const refDateMs = new Date('2026-12-01T00:00:00Z').getTime();
  for (let idx = 1; idx <= 36; idx++) {
    let textBody: string;
    let pendingDemo = false;
    if (idx === 35) {
      textBody = `[Illustrative Sample JD #35] QA Engineer — Required: Test Case Design, REST API Testing, SQL Queries, Defect Reporting. Hands-on experience with Cypres and Selenium WebDriver required. Stakeholder Communication essential.`;
      pendingDemo = true;
    } else if (idx === 36) {
      textBody = `[Illustrative Sample JD #36] Junior QA Engineer — Must have Test Case Design, Exploratory Testing, Postman, Agile, and Critical Thinking. CI/CD Basics preferred.`;
      pendingDemo = true;
    } else {
      textBody = `[Illustrative Sample JD #${String(idx).padStart(2, '0')}] Quality Assurance Engineer — ${jdArchetypes[(idx - 1) % jdArchetypes.length]}`;
    }

    const pubDate = new Date(refDateMs - idx * 3 * 86_400_000).toISOString().slice(0, 10);
    const jd = {
      id: store.nextId(),
      career_role_id: qaRole.id,
      uploaded_by: adminUser.id,
      job_title: idx % 3 === 0 ? 'Software QA Automation Engineer' : 'QA Engineer',
      company: `Illustrative QA Employer ${String(idx).padStart(2, '0')}`,
      location: 'Remote / Sri Lanka (Sample Dataset)',
      published_or_collected_date: pubDate,
      source_platform: 'Illustrative Sample Dataset',
      source_url: null,
      original_text: textBody,
      cleaned_text: textBody,
      file_name: null,
      file_type: 'pasted_text',
      content_hash: computeContentHash(textBody),
      is_sample_data: true,
      processing_status: 'pending',
      created_at: new Date(refDateMs - idx * 86_400_000).toISOString(),
    };
    store.jobDescriptions.push(jd);
    store.runExtractionForJd(jd, !pendingDemo, pendingDemo ? null : adminUser.id);
  }
  store.recalculateRoleWeights(qaRole.id, true, adminUser.id, '2026-12-01');

  // 6. 35 QA Questions & Options
  QUESTION_BANK.forEach((item, idx) => {
    const qId = store.nextId();
    store.questions.push({
      id: qId,
      career_role_id: qaRole.id,
      category_id: catBySlug.get(item.category)!,
      skill_id: skillByName.get(item.skill)!,
      question_type: item.type,
      competency_level: item.level,
      scenario_text: item.scenario ?? null,
      question_text: item.q,
      explanation: item.exp,
      points: 1,
      display_order: idx + 1,
      is_active: true,
      created_by: adminUser.id,
      updated_at: new Date(Date.now() - 86_400_000 * 10).toISOString(),
    });
    item.options.forEach(([label, textVal, isCorr], optIdx) => {
      store.options.push({
        id: store.nextId(),
        question_id: qId,
        option_label: label,
        option_text: textVal,
        is_correct: isCorr,
        display_order: optIdx + 1,
      });
    });
  });

  // 7. 14 Curated Learning Resources
  const resourcesSpec: Array<[string, string, string, string, string, string, string, string]> = [
    ['Postman Beginner Tutorials', 'Postman Learning Center', 'tutorial', 'https://learning.postman.com/docs/getting-started/overview/', 'beginner', '2 hrs', 'Postman & Assertions', 'Learn to send HTTP requests, inspect payloads, and write automated test assertions.'],
    ['REST API Testing Guide', 'MDN Web Docs', 'documentation', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status', 'beginner', '1.5 hrs', 'REST API Testing', 'Master HTTP methods, status codes, headers, and API response contract testing.'],
    ['SQL for Testers Tutorial', 'PostgreSQL Official Docs', 'documentation', 'https://www.postgresql.org/docs/current/tutorial.html', 'beginner', '3 hrs', 'SQL Queries', 'Practice SELECT, JOIN, GROUP BY, and relational constraint verification queries.'],
    ['Selenium WebDriver Getting Started', 'Selenium.dev', 'documentation', 'https://www.selenium.dev/documentation/webdriver/', 'intermediate', '4 hrs', 'Selenium WebDriver', 'Official guide to browser locators, explicit waits, and Page Object Model patterns.'],
    ['Cypress End-to-End Testing Docs', 'Cypress.io', 'documentation', 'https://docs.cypress.io/app/get-started/why-cypress', 'intermediate', '3 hrs', 'Cypress', 'Write reliable end-to-end assertions with automatic retry and network stubbing.'],
    ['Introduction to BDD with Cucumber', 'Cucumber.io', 'documentation', 'https://cucumber.io/docs/guides/10-minute-tutorial/', 'beginner', '2 hrs', 'BDD / Cucumber', 'Author readable Gherkin scenarios and connect them cleanly to step definitions.'],
    ['GitHub Actions CI/CD Quickstart', 'GitHub Docs', 'documentation', 'https://docs.github.com/en/actions/get-started/quickstart', 'beginner', '2 hrs', 'CI/CD Basics', 'Understand automated CI test workflows running verification on every commit.'],
    ['ISTQB Foundation Syllabus', 'ISTQB Official', 'documentation', 'https://istqb.org/certifications/certified-tester-foundation-level-ctfl-v4-0/', 'beginner', '3 hrs', 'Test Case Design', 'Learn equivalence partitioning, boundary value analysis, and decision table techniques.'],
    ['Software Testing & Defect Triage Concepts', 'Atlassian', 'article', 'https://www.atlassian.com/continuous-delivery/software-testing/types-of-software-testing', 'beginner', '1 hr', 'Defect Reporting', 'Understand structured testing layers, defect triage workflows, and diagnostic evidence.'],
    ['Exploratory Testing Guide', 'MartinFowler.com', 'article', 'https://martinfowler.com/bliki/ExploratoryTesting.html', 'beginner', '1.5 hrs', 'Exploratory Testing', 'Design time-boxed test charters to uncover subtle integration edge cases.'],
    ['Python & Pytest Essentials', 'Python.org Docs', 'tutorial', 'https://docs.python.org/3/tutorial/classes.html', 'intermediate', '4 hrs', 'Python / OOP Basics', 'Strengthen functions, OOP design, data structures, and pytest helper utilities.'],
    ['Agile Scrum Guide for QA', 'ScrumGuides.org', 'documentation', 'https://scrumguides.org/scrum-guide.html', 'beginner', '1.5 hrs', 'Agile / Scrum QA', 'Align verification milestones, definitions of done, and sprint ceremonies.'],
    ['Stakeholder Communication in QA', 'Atlassian Team Playbook', 'article', 'https://www.atlassian.com/team-playbook', 'beginner', '1 hr', 'Stakeholder Communication', 'Present test coverage and release risk constructively with engineering peers.'],
    ['OWASP Testing Mindset & Security Checks', 'OWASP Foundation', 'documentation', 'https://owasp.org/projects/web-security-testing-guide', 'intermediate', '2.5 hrs', 'Critical Thinking', 'Apply structured root-cause investigation and security boundary checks.'],
  ];

  for (const [title, provider, rtype, url, diff, dur, skillName, desc] of resourcesSpec) {
    const skillId = skillByName.get(skillName)!;
    const skill = store.skills.find((s) => s.id === skillId)!;
    store.resources.push({
      id: store.nextId(),
      skill_id: skillId,
      category_id: skill.category_id,
      title,
      provider,
      resource_type: rtype,
      external_url: url,
      difficulty_level: diff,
      estimated_duration: dur,
      description: desc,
      availability_status: 'available',
      created_by: adminUser.id,
    });
  }

  // 8. Seed baseline completed QA assessment + roadmap for sample student Nimali Perera
  const weakSkills = new Set(['Cypress', 'SQL Queries', 'Selenium WebDriver']);
  const missingSkills = new Set(['BDD / Cucumber']);
  const activeQuestions = store.questions
    .filter((q) => q.career_role_id === qaRole.id && q.is_active)
    .sort((a, b) => a.display_order - b.display_order);

  const attempt = {
    id: store.nextId(),
    user_id: studentUser.id,
    career_role_id: qaRole.id,
    category_id: null,
    status: 'in_progress' as const,
    started_at: new Date(Date.now() - 36 * 60_000).toISOString(),
    submitted_at: null,
    duration_seconds: 1840,
    total_questions: activeQuestions.length,
    answered_count: activeQuestions.length,
    question_ids: activeQuestions.map((q) => q.id),
  };
  store.attempts.push(attempt);

  activeQuestions.forEach((q, idx) => {
    const opts = store.options.filter((o) => o.question_id === q.id);
    const correctOpt = opts.find((o) => o.is_correct) ?? opts[0];
    const wrongOpt = opts.find((o) => !o.is_correct) ?? opts[0];
    const skillName = store.skills.find((s) => s.id === q.skill_id)?.name ?? '';

    let chosen = correctOpt;
    if (missingSkills.has(skillName)) {
      chosen = wrongOpt;
    } else if (weakSkills.has(skillName)) {
      chosen = idx % 2 === 0 ? wrongOpt : correctOpt;
    } else {
      chosen = idx % 4 !== 0 || q.category_id === activeQuestions[0].category_id ? correctOpt : wrongOpt;
    }

    store.answers.push({
      attempt_id: attempt.id,
      question_id: q.id,
      selected_option_id: chosen.id,
      time_spent_seconds: 55,
    });
  });

  store.gradeAndFinalizeAttempt(attempt);
  const roadmap = store.generateOrRefreshRoadmap(studentUser.id, qaRole.id);
  const firstActivity = roadmap
    ? store.roadmapActivities.find((a) => a.roadmap_id === roadmap.id)
    : undefined;
  if (firstActivity) {
    store.updateActivityProgress(
      studentUser.id,
      firstActivity.id,
      'completed',
      100,
      'Completed sample starter module.',
    );
  }

  // 9. Seed 2 helpful sample study notes for Nimali Perera
  const postmanRes = store.resources.find((r) => r.title === 'Postman Beginner Tutorials');
  const sqlRes = store.resources.find((r) => r.title === 'SQL for Testers Tutorial');
  if (postmanRes) {
    store.createStudyNote(studentUser.id, {
      title: 'Postman Post-response Assertions Cheat Sheet',
      content:
        '• Always verify HTTP status first with pm.response.to.have.status(200).\n• Parse JSON cleanly via const data = pm.response.json().\n• Save auth tokens into environment variables so the same collection works across dev and staging.\n• Next step: practice running the collection using Newman CLI.',
      resource_id: postmanRes.id,
      skill_id: postmanRes.skill_id,
      progress_tag: 'practicing',
      tags: ['postman', 'assertions', 'api'],
      is_pinned: true,
    });
  }
  if (sqlRes) {
    store.createStudyNote(studentUser.id, {
      title: 'SQL Joins & NULL Checks Revision',
      content:
        '• Use LEFT JOIN when checking missing child records (e.g., students with zero quiz attempts).\n• HAVING filters GROUP BY aggregates like COUNT(*) > 1.\n• Remember: use IS NULL instead of = NULL.\n• Need to practice 5 more duplicate-email verification queries before retaking the quiz.',
      resource_id: sqlRes.id,
      skill_id: sqlRes.skill_id,
      progress_tag: 'needs_review',
      tags: ['sql', 'joins', 'revision'],
      is_pinned: false,
    });
  }
}
