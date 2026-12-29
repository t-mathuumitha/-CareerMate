import type { ResourceQuizQuestionSpec } from './resourceQuizzes.ts';

/**
 * Additional curated QA Engineering questions per seeded resource so students
 * immediately receive unseen question sets when retaking quizzes or revisiting
 * resources, alongside unlimited fresh questions generated on demand via Gemini.
 */
export const EXTRA_RESOURCE_QUIZ_BANK: ResourceQuizQuestionSpec[] = [
  // 1. Postman Beginner Tutorials
  {
    id: 9201,
    resourceTitleKey: 'Postman Beginner Tutorials',
    skillName: 'Postman & Assertions',
    question_text: 'Which Postman script tab runs BEFORE an HTTP request is sent to prepare timestamps or dynamic auth headers?',
    explanation: 'The Pre-request script executes right before sending the request, making it ideal for generating dynamic variables or signatures.',
    options: [
      { option_label: 'A', option_text: 'Pre-request tab', is_correct: true },
      { option_label: 'B', option_text: 'Post-response tab', is_correct: false },
      { option_label: 'C', option_text: 'Visualize tab', is_correct: false },
      { option_label: 'D', option_text: 'Cookies tab', is_correct: false },
    ],
  },
  {
    id: 9202,
    resourceTitleKey: 'Postman Beginner Tutorials',
    skillName: 'Postman & Assertions',
    question_text: 'In Postman, how do you verify that an API response completed in under 500 milliseconds?',
    explanation: 'pm.response.responseTime holds the elapsed duration in milliseconds and can be asserted with pm.expect(...).to.be.below(500).',
    options: [
      { option_label: 'A', option_text: 'pm.expect(pm.response.responseTime).to.be.below(500)', is_correct: true },
      { option_label: 'B', option_text: 'pm.response.checkSpeed(500)', is_correct: false },
      { option_label: 'C', option_text: 'pm.request.timeout < 500', is_correct: false },
      { option_label: 'D', option_text: 'console.timeEnd(500)', is_correct: false },
    ],
  },
  {
    id: 9203,
    resourceTitleKey: 'Postman Beginner Tutorials',
    skillName: 'Postman & Assertions',
    question_text: 'Which file format does Postman Collection Runner support to drive repeated requests with multiple rows of test inputs?',
    explanation: 'Collection Runner accepts CSV or JSON data files so each iteration injects row values into request variables.',
    options: [
      { option_label: 'A', option_text: 'CSV or JSON data files', is_correct: true },
      { option_label: 'B', option_text: 'PNG screenshot bundles', is_correct: false },
      { option_label: 'C', option_text: 'MP4 screen recordings', is_correct: false },
      { option_label: 'D', option_text: 'CSS stylesheet files', is_correct: false },
    ],
  },

  // 2. REST API Testing Guide
  {
    id: 9211,
    resourceTitleKey: 'REST API Testing Guide',
    skillName: 'REST API Testing',
    question_text: 'Which HTTP method is defined as idempotent, meaning repeating the exact same request leaves the server state identical?',
    explanation: 'PUT (and GET/DELETE) are idempotent; repeating the same POST typically creates duplicate resources.',
    options: [
      { option_label: 'A', option_text: 'PUT', is_correct: true },
      { option_label: 'B', option_text: 'POST (creating a new order each call)', is_correct: false },
      { option_label: 'C', option_text: 'CONNECT', is_correct: false },
      { option_label: 'D', option_text: 'Non-deterministic PATCH append', is_correct: false },
    ],
  },
  {
    id: 9212,
    resourceTitleKey: 'REST API Testing Guide',
    skillName: 'REST API Testing',
    question_text: 'Which response status code should a QA tester expect when a client exceeds an API rate limit?',
    explanation: '429 Too Many Requests explicitly signals rate-limit throttling, often paired with a Retry-After header.',
    options: [
      { option_label: 'A', option_text: '429 Too Many Requests', is_correct: true },
      { option_label: 'B', option_text: '201 Created', is_correct: false },
      { option_label: 'C', option_text: '404 Not Found', is_correct: false },
      { option_label: 'D', option_text: '204 No Content', is_correct: false },
    ],
  },
  {
    id: 9213,
    resourceTitleKey: 'REST API Testing Guide',
    skillName: 'REST API Testing',
    question_text: 'When testing JSON schema contracts for a REST API, what catches breaking changes early?',
    explanation: 'Schema validation checks required field names, nested structure, and data types automatically against the OpenAPI contract.',
    options: [
      { option_label: 'A', option_text: 'Validating field names, required properties, and data types against the OpenAPI/JSON schema', is_correct: true },
      { option_label: 'B', option_text: 'Checking only that the HTTP body length is greater than zero', is_correct: false },
      { option_label: 'C', option_text: 'Comparing HTML page colors manually', is_correct: false },
      { option_label: 'D', option_text: 'Ignoring extra or renamed keys in responses', is_correct: false },
    ],
  },

  // 3. SQL for Testers Tutorial
  {
    id: 9221,
    resourceTitleKey: 'SQL for Testers Tutorial',
    skillName: 'SQL Queries',
    question_text: 'Which SQL keyword removes duplicate rows from a SELECT result set when inspecting unique user emails?',
    explanation: 'SELECT DISTINCT collapses identical rows so you can verify unique values or compare COUNT(DISTINCT email).',
    options: [
      { option_label: 'A', option_text: 'DISTINCT', is_correct: true },
      { option_label: 'B', option_text: 'ORDER', is_correct: false },
      { option_label: 'C', option_text: 'OFFSET', is_correct: false },
      { option_label: 'D', option_text: 'UNION ALL', is_correct: false },
    ],
  },
  {
    id: 9222,
    resourceTitleKey: 'SQL for Testers Tutorial',
    skillName: 'SQL Queries',
    question_text: 'Why do QA engineers wrap destructive test-data setup scripts in a database transaction?',
    explanation: 'Transactions allow rolling back test changes cleanly so the shared QA database stays consistent.',
    options: [
      { option_label: 'A', option_text: 'To roll back test mutations safely if a check fails or after the test finishes', is_correct: true },
      { option_label: 'B', option_text: 'To permanently disable foreign key constraints', is_correct: false },
      { option_label: 'C', option_text: 'To convert SQL tables into JSON files', is_correct: false },
      { option_label: 'D', option_text: 'To bypass database user authentication', is_correct: false },
    ],
  },
  {
    id: 9223,
    resourceTitleKey: 'SQL for Testers Tutorial',
    skillName: 'SQL Queries',
    question_text: 'Which query correctly counts how many quiz attempts belong to each student?',
    explanation: 'Grouping by student_id and counting rows produces one summary count per student.',
    options: [
      { option_label: 'A', option_text: 'SELECT student_id, COUNT(*) FROM quiz_attempts GROUP BY student_id', is_correct: true },
      { option_label: 'B', option_text: 'SELECT student_id, SUM(*) FROM quiz_attempts ORDER BY student_id', is_correct: false },
      { option_label: 'C', option_text: 'SELECT COUNT(*) FROM quiz_attempts WHERE student_id = *', is_correct: false },
      { option_label: 'D', option_text: 'SELECT student_id FROM quiz_attempts HAVING COUNT(*) = TRUE', is_correct: false },
    ],
  },

  // 4. Selenium WebDriver Getting Started
  {
    id: 9231,
    resourceTitleKey: 'Selenium WebDriver Getting Started',
    skillName: 'Selenium WebDriver',
    question_text: 'When a Selenium script needs to click an element located inside an embedded <iframe>, what must it do first?',
    explanation: 'WebDriver only searches the active document context, so driver.switchTo().frame(...) is required before locating elements inside the iframe.',
    options: [
      { option_label: 'A', option_text: 'Call driver.switchTo().frame(...) to enter the iframe context', is_correct: true },
      { option_label: 'B', option_text: 'Zoom the browser window to 200%', is_correct: false },
      { option_label: 'C', option_text: 'Clear browser cookies twice', is_correct: false },
      { option_label: 'D', option_text: 'Use an implicit sleep of 30 seconds', is_correct: false },
    ],
  },
  {
    id: 9232,
    resourceTitleKey: 'Selenium WebDriver Getting Started',
    skillName: 'Selenium WebDriver',
    question_text: 'What causes a StaleElementReferenceException in Selenium tests?',
    explanation: 'When the DOM re-renders or navigates after locating a WebElement, the cached reference becomes detached and must be re-located.',
    options: [
      { option_label: 'A', option_text: 'The DOM refreshed or replaced the element after it was originally located', is_correct: true },
      { option_label: 'B', option_text: 'The test suite has too many CSS files', is_correct: false },
      { option_label: 'C', option_text: 'The browser is running in headless mode', is_correct: false },
      { option_label: 'D', option_text: 'The computer clock is in a different timezone', is_correct: false },
    ],
  },
  {
    id: 9233,
    resourceTitleKey: 'Selenium WebDriver Getting Started',
    skillName: 'Selenium WebDriver',
    question_text: 'Which WebDriver method closes ALL browser windows and cleanly terminates the driver session?',
    explanation: 'driver.quit() ends the entire WebDriver session and closes every open tab/window, preventing orphaned processes.',
    options: [
      { option_label: 'A', option_text: 'driver.quit()', is_correct: true },
      { option_label: 'B', option_text: 'driver.minimize()', is_correct: false },
      { option_label: 'C', option_text: 'driver.navigate().back()', is_correct: false },
      { option_label: 'D', option_text: 'window.blur()', is_correct: false },
    ],
  },

  // 5. Cypress End-to-End Testing Docs
  {
    id: 9241,
    resourceTitleKey: 'Cypress End-to-End Testing Docs',
    skillName: 'Cypress',
    question_text: 'How do you wait cleanly for a stubbed network request defined with cy.intercept(...).as("getUsers")?',
    explanation: 'cy.wait("@getUsers") pauses the command queue until the aliased HTTP request resolves, removing flaky arbitrary delays.',
    options: [
      { option_label: 'A', option_text: 'cy.wait("@getUsers")', is_correct: true },
      { option_label: 'B', option_text: 'cy.wait(5000)', is_correct: false },
      { option_label: 'C', option_text: 'cy.reload("@getUsers")', is_correct: false },
      { option_label: 'D', option_text: 'cy.pause(true)', is_correct: false },
    ],
  },
  {
    id: 9242,
    resourceTitleKey: 'Cypress End-to-End Testing Docs',
    skillName: 'Cypress',
    question_text: 'What is the recommended role of cy.session() in large Cypress E2E test suites?',
    explanation: 'cy.session() caches and restores authenticated cookies/localStorage across tests so specs skip slow UI logins safely.',
    options: [
      { option_label: 'A', option_text: 'Caching and restoring login state across tests to speed up execution safely', is_correct: true },
      { option_label: 'B', option_text: 'Generating backend database schemas automatically', is_correct: false },
      { option_label: 'C', option_text: 'Disabling assertions on failed tests', is_correct: false },
      { option_label: 'D', option_text: 'Converting TypeScript specs into SQL scripts', is_correct: false },
    ],
  },
  {
    id: 9243,
    resourceTitleKey: 'Cypress End-to-End Testing Docs',
    skillName: 'Cypress',
    question_text: 'Why should Cypress tests avoid storing return values synchronously like `const btn = cy.get("button")`?',
    explanation: 'Cypress commands are queued asynchronously and do not return DOM elements synchronously; chain commands or use .then()/aliases.',
    options: [
      { option_label: 'A', option_text: 'Cypress commands are queued asynchronously and yield subjects through chaining', is_correct: true },
      { option_label: 'B', option_text: 'Variables named btn are reserved keywords in JavaScript', is_correct: false },
      { option_label: 'C', option_text: 'cy.get() only works inside CSS files', is_correct: false },
      { option_label: 'D', option_text: 'Cypress cannot locate button elements', is_correct: false },
    ],
  },

  // 6. Introduction to BDD with Cucumber
  {
    id: 9251,
    resourceTitleKey: 'Introduction to BDD with Cucumber',
    skillName: 'BDD / Cucumber',
    question_text: 'What is the purpose of a Background block inside a Gherkin .feature file?',
    explanation: 'Background steps run before every scenario in that feature file, removing repeated Given preconditions.',
    options: [
      { option_label: 'A', option_text: 'To share common Given preconditions executed before every scenario in the feature', is_correct: true },
      { option_label: 'B', option_text: 'To store CSS background colors for test reports', is_correct: false },
      { option_label: 'C', option_text: 'To run scenarios only once per year', is_correct: false },
      { option_label: 'D', option_text: 'To comment out broken tests silently', is_correct: false },
    ],
  },
  {
    id: 9252,
    resourceTitleKey: 'Introduction to BDD with Cucumber',
    skillName: 'BDD / Cucumber',
    question_text: 'How do Cucumber tags such as @smoke or @regression help QA teams in CI?',
    explanation: 'Tags let you filter and run targeted subsets (like fast @smoke tests on pull requests) without editing feature files.',
    options: [
      { option_label: 'A', option_text: 'They allow running targeted subsets of scenarios on demand in CI pipelines', is_correct: true },
      { option_label: 'B', option_text: 'They encrypt feature files in Git', is_correct: false },
      { option_label: 'C', option_text: 'They automatically fix failing assertions', is_correct: false },
      { option_label: 'D', option_text: 'They replace step definitions completely', is_correct: false },
    ],
  },
  {
    id: 9253,
    resourceTitleKey: 'Introduction to BDD with Cucumber',
    skillName: 'BDD / Cucumber',
    question_text: 'Why is declarative Gherkin ("When the student submits the quiz") preferred over imperative UI steps ("When I click #btn-42")?',
    explanation: 'Declarative scenarios focus on business behavior rather than brittle UI mechanics, staying readable when layouts evolve.',
    options: [
      { option_label: 'A', option_text: 'It documents business intent cleanly and resists brittle UI layout changes', is_correct: true },
      { option_label: 'B', option_text: 'It forces developers to hardcode pixel offsets', is_correct: false },
      { option_label: 'C', option_text: 'It skips running assertions altogether', is_correct: false },
      { option_label: 'D', option_text: 'It only works with SOAP APIs', is_correct: false },
    ],
  },

  // 7. GitHub Actions CI/CD Quickstart
  {
    id: 9261,
    resourceTitleKey: 'GitHub Actions CI/CD Quickstart',
    skillName: 'CI/CD Basics',
    question_text: 'How should sensitive tokens (such as staging API keys) be passed into a GitHub Actions QA job?',
    explanation: 'GitHub repository/environment Secrets inject masked values via ${{ secrets.NAME }} without committing credentials to Git.',
    options: [
      { option_label: 'A', option_text: 'Via GitHub Actions Secrets (${{ secrets.MY_KEY }})', is_correct: true },
      { option_label: 'B', option_text: 'Hardcoded directly inside the YAML file', is_correct: false },
      { option_label: 'C', option_text: 'Committed inside README.md', is_correct: false },
      { option_label: 'D', option_text: 'Emailed in plain text inside pull request titles', is_correct: false },
    ],
  },
  {
    id: 9262,
    resourceTitleKey: 'GitHub Actions CI/CD Quickstart',
    skillName: 'CI/CD Basics',
    question_text: 'Which GitHub Actions step saves Playwright screenshots or JUnit test reports for later inspection after a failure?',
    explanation: 'actions/upload-artifact preserves reports, traces, and failure screenshots so QA can debug CI failures easily.',
    options: [
      { option_label: 'A', option_text: 'actions/upload-artifact with if: always() or if: failure()', is_correct: true },
      { option_label: 'B', option_text: 'actions/delete-logs', is_correct: false },
      { option_label: 'C', option_text: 'git push --force', is_correct: false },
      { option_label: 'D', option_text: 'npm cache clean --force', is_correct: false },
    ],
  },
  {
    id: 9263,
    resourceTitleKey: 'GitHub Actions CI/CD Quickstart',
    skillName: 'CI/CD Basics',
    question_text: 'What does a `strategy.matrix` block let a QA workflow accomplish?',
    explanation: 'Matrix jobs run the same test suite across multiple OS, Node, or browser versions in parallel.',
    options: [
      { option_label: 'A', option_text: 'Run tests across multiple Node versions, browsers, or operating systems in parallel', is_correct: true },
      { option_label: 'B', option_text: 'Bypass pull request branch protection rules', is_correct: false },
      { option_label: 'C', option_text: 'Encrypt database backups', is_correct: false },
      { option_label: 'D', option_text: 'Disable all test timeouts', is_correct: false },
    ],
  },

  // 8. ISTQB Foundation Syllabus
  {
    id: 9271,
    resourceTitleKey: 'ISTQB Foundation Syllabus',
    skillName: 'Test Case Design',
    question_text: 'What is the main advantage of Equivalence Partitioning in test case design?',
    explanation: 'Grouping inputs that behave similarly lets testers cover valid and invalid classes thoroughly with fewer redundant cases.',
    options: [
      { option_label: 'A', option_text: 'It reduces redundant test cases by representing similar input groups with one test per partition', is_correct: true },
      { option_label: 'B', option_text: 'It eliminates the need to test invalid inputs', is_correct: false },
      { option_label: 'C', option_text: 'It automatically generates production code', is_correct: false },
      { option_label: 'D', option_text: 'It measures CPU clock speed only', is_correct: false },
    ],
  },
  {
    id: 9272,
    resourceTitleKey: 'ISTQB Foundation Syllabus',
    skillName: 'Test Case Design',
    question_text: 'Which white-box concept measures whether every conditional branch (true and false path) has been executed by tests?',
    explanation: 'Branch (decision) coverage checks that both true and false outcomes of each conditional statement are tested.',
    options: [
      { option_label: 'A', option_text: 'Branch (decision) coverage', is_correct: true },
      { option_label: 'B', option_text: 'Smoke coverage', is_correct: false },
      { option_label: 'C', option_text: 'Spellcheck coverage', is_correct: false },
      { option_label: 'D', option_text: 'Network latency coverage', is_correct: false },
    ],
  },
  {
    id: 9273,
    resourceTitleKey: 'ISTQB Foundation Syllabus',
    skillName: 'Test Case Design',
    question_text: 'What is the Pesticide Paradox in ISTQB testing principles?',
    explanation: 'Repeating the exact same tests endlessly stops finding new defects, so test suites must be refreshed and expanded regularly.',
    options: [
      { option_label: 'A', option_text: 'Running the exact same tests repeatedly eventually stops uncovering new defects', is_correct: true },
      { option_label: 'B', option_text: 'Automation scripts permanently break after 10 runs', is_correct: false },
      { option_label: 'C', option_text: 'Early testing always increases release costs', is_correct: false },
      { option_label: 'D', option_text: 'All bugs are evenly spread across every module', is_correct: false },
    ],
  },

  // 9. Software Testing & Defect Triage Concepts
  {
    id: 9281,
    resourceTitleKey: 'Software Testing & Defect Triage Concepts',
    skillName: 'Defect Reporting',
    question_text: 'Which bug lifecycle status is typically used when a developer fixes a defect and QA has NOT yet re-tested it?',
    explanation: 'After a developer resolves the issue, it moves to Ready for QA / Fixed (Pending Verification) until QA confirms the fix.',
    options: [
      { option_label: 'A', option_text: 'Fixed / Ready for QA Verification', is_correct: true },
      { option_label: 'B', option_text: 'Closed permanently without testing', is_correct: false },
      { option_label: 'C', option_text: 'Archived as Duplicate', is_correct: false },
      { option_label: 'D', option_text: 'Deleted from the tracker', is_correct: false },
    ],
  },
  {
    id: 9282,
    resourceTitleKey: 'Software Testing & Defect Triage Concepts',
    skillName: 'Defect Reporting',
    question_text: 'A typo appears on the main checkout banner right before a major public launch. How might severity and priority be classified?',
    explanation: 'A typo does not break functionality (Low severity) yet affects brand perception on launch day (High priority).',
    options: [
      { option_label: 'A', option_text: 'Low severity, High priority', is_correct: true },
      { option_label: 'B', option_text: 'Critical severity, Low priority', is_correct: false },
      { option_label: 'C', option_text: 'Out of scope, Never fix', is_correct: false },
      { option_label: 'D', option_text: 'Data-loss severity, Zero priority', is_correct: false },
    ],
  },
  {
    id: 9283,
    resourceTitleKey: 'Software Testing & Defect Triage Concepts',
    skillName: 'Defect Reporting',
    question_text: 'Why should QA avoid reporting two unrelated bugs inside a single ticket?',
    explanation: 'Separate tickets let developers fix, review, close, and re-test each issue independently without blocking one another.',
    options: [
      { option_label: 'A', option_text: 'Each issue can be prioritized, fixed, verified, and tracked independently', is_correct: true },
      { option_label: 'B', option_text: 'Bug trackers only allow one sentence per ticket', is_correct: false },
      { option_label: 'C', option_text: 'Combining bugs reduces total defect visibility on purpose', is_correct: false },
      { option_label: 'D', option_text: 'Developers cannot assign owners to single bugs', is_correct: false },
    ],
  },

  // 10. Exploratory Testing Guide
  {
    id: 9291,
    resourceTitleKey: 'Exploratory Testing Guide',
    skillName: 'Exploratory Testing',
    question_text: 'What should a tester record during a time-boxed exploratory testing session?',
    explanation: 'Recording areas explored, bugs spotted, open questions, and test data notes creates useful evidence for the debrief.',
    options: [
      { option_label: 'A', option_text: 'Areas covered, risks observed, defects found, and follow-up questions', is_correct: true },
      { option_label: 'B', option_text: 'Only a single pass/fail checkmark with no detail', is_correct: false },
      { option_label: 'C', option_text: 'Passwords in shared public screenshots', is_correct: false },
      { option_label: 'D', option_text: 'Nothing at all until next quarter', is_correct: false },
    ],
  },
  {
    id: 9292,
    resourceTitleKey: 'Exploratory Testing Guide',
    skillName: 'Exploratory Testing',
    question_text: 'What is the purpose of "bug hunting with personas" in exploratory testing?',
    explanation: 'Stepping into realistic user personas (e.g., slow mobile connection, keyboard-only user) surfaces overlooked UX and edge-case bugs.',
    options: [
      { option_label: 'A', option_text: 'To test realistic user behaviors like accessibility needs, low bandwidth, or novice mistakes', is_correct: true },
      { option_label: 'B', option_text: 'To bypass staging authentication permanently', is_correct: false },
      { option_label: 'C', option_text: 'To avoid testing error messages', is_correct: false },
      { option_label: 'D', option_text: 'To rename UI labels inside CSS', is_correct: false },
    ],
  },
  {
    id: 9293,
    resourceTitleKey: 'Exploratory Testing Guide',
    skillName: 'Exploratory Testing',
    question_text: 'What happens in a debrief meeting right after a session-based exploratory charter finishes?',
    explanation: 'The tester reviews findings with the lead/dev to decide which bugs to log, which risks remain, and whether another charter is needed.',
    options: [
      { option_label: 'A', option_text: 'Reviewing session notes, risks discovered, and deciding next test charters or defect fixes', is_correct: true },
      { option_label: 'B', option_text: 'Deleting all exploratory notes immediately', is_correct: false },
      { option_label: 'C', option_text: 'Disabling automated regression tests', is_correct: false },
      { option_label: 'D', option_text: 'Skipping defect reproduction steps', is_correct: false },
    ],
  },

  // 11. Python & Pytest Essentials
  {
    id: 9301,
    resourceTitleKey: 'Python & Pytest Essentials',
    skillName: 'Python / OOP Basics',
    question_text: 'In pytest, what is the primary purpose of a `@pytest.fixture` function?',
    explanation: 'Fixtures provide clean, reusable setup and teardown dependencies (like API clients or seeded test records) to test functions.',
    options: [
      { option_label: 'A', option_text: 'Providing reusable setup and teardown data or clients across multiple tests', is_correct: true },
      { option_label: 'B', option_text: 'Disabling Python syntax checking', is_correct: false },
      { option_label: 'C', option_text: 'Formatting Markdown documentation', is_correct: false },
      { option_label: 'D', option_text: 'Installing operating system updates', is_correct: false },
    ],
  },
  {
    id: 9302,
    resourceTitleKey: 'Python & Pytest Essentials',
    skillName: 'Python / OOP Basics',
    question_text: 'How do you assert in pytest that calling a helper function raises a ValueError?',
    explanation: 'Using `with pytest.raises(ValueError):` passes only if the expected exception is thrown inside the block.',
    options: [
      { option_label: 'A', option_text: 'with pytest.raises(ValueError):', is_correct: true },
      { option_label: 'B', option_text: 'assert ValueError == True', is_correct: false },
      { option_label: 'C', option_text: 'try: fn() except: pass', is_correct: false },
      { option_label: 'D', option_text: 'pytest.ignore(ValueError)', is_correct: false },
    ],
  },
  {
    id: 9303,
    resourceTitleKey: 'Python & Pytest Essentials',
    skillName: 'Python / OOP Basics',
    question_text: 'Which Python OOP principle lets a base TestPage class share common helpers across LoginPage and DashboardPage?',
    explanation: 'Inheritance enables subclasses to reuse common WebDriver helpers defined once in a shared base page object.',
    options: [
      { option_label: 'A', option_text: 'Inheritance', is_correct: true },
      { option_label: 'B', option_text: 'Hardcoding globals', is_correct: false },
      { option_label: 'C', option_text: 'Copy-pasting modules', is_correct: false },
      { option_label: 'D', option_text: 'Recursion depth overflow', is_correct: false },
    ],
  },

  // 12. Agile Scrum Guide for QA
  {
    id: 9311,
    resourceTitleKey: 'Agile Scrum Guide for QA',
    skillName: 'Agile / Scrum QA',
    question_text: 'What distinguishes Acceptance Criteria (AC) from the Definition of Done (DoD)?',
    explanation: 'AC are specific functional conditions for a single user story; DoD is a shared quality checklist applying to every backlog item.',
    options: [
      { option_label: 'A', option_text: 'AC are specific to one story; DoD applies uniformly to every completed increment', is_correct: true },
      { option_label: 'B', option_text: 'DoD only applies to bug fixes, never features', is_correct: false },
      { option_label: 'C', option_text: 'AC are written only after production release', is_correct: false },
      { option_label: 'D', option_text: 'They are always completely identical documents', is_correct: false },
    ],
  },
  {
    id: 9312,
    resourceTitleKey: 'Agile Scrum Guide for QA',
    skillName: 'Agile / Scrum QA',
    question_text: 'What does "Three Amigos" collaboration refer to in Agile QA?',
    explanation: 'Product, Development, and QA align on examples and acceptance criteria together before implementation begins.',
    options: [
      { option_label: 'A', option_text: 'Product, Developer, and QA aligning on story behavior and edge cases together before coding', is_correct: true },
      { option_label: 'B', option_text: 'Running three identical production servers', is_correct: false },
      { option_label: 'C', option_text: 'Assigning every bug to three managers', is_correct: false },
      { option_label: 'D', option_text: 'Testing only on three weekdays per month', is_correct: false },
    ],
  },
  {
    id: 9313,
    resourceTitleKey: 'Agile Scrum Guide for QA',
    skillName: 'Agile / Scrum QA',
    question_text: 'How can QA best contribute during a Daily Stand-up meeting?',
    explanation: 'Highlighting testing progress, environment blockers, and stories ready for verification keeps the team unblocked.',
    options: [
      { option_label: 'A', option_text: 'Flag test environment blockers, dependencies, and readiness risks concisely', is_correct: true },
      { option_label: 'B', option_text: 'Read every single test step aloud for 45 minutes', is_correct: false },
      { option_label: 'C', option_text: 'Wait until the final sprint day to report blockers', is_correct: false },
      { option_label: 'D', option_text: 'Skip stand-ups whenever automation exists', is_correct: false },
    ],
  },

  // 13. Stakeholder Communication in QA
  {
    id: 9321,
    resourceTitleKey: 'Stakeholder Communication in QA',
    skillName: 'Stakeholder Communication',
    question_text: 'How should QA frame a recommendation to delay a release when a P1 payment defect remains open?',
    explanation: 'Linking the open defect to measurable user/business impact and offering mitigation options helps leadership make clear trade-offs.',
    options: [
      { option_label: 'A', option_text: 'State the concrete business/user impact and present clear options (fix now vs. feature-flag workaround)', is_correct: true },
      { option_label: 'B', option_text: 'Refuse to share reproduction evidence', is_correct: false },
      { option_label: 'C', option_text: 'Blame individual engineers in front of executives', is_correct: false },
      { option_label: 'D', option_text: 'Say everything is green and hope users skip checkout', is_correct: false },
    ],
  },
  {
    id: 9322,
    resourceTitleKey: 'Stakeholder Communication in QA',
    skillName: 'Stakeholder Communication',
    question_text: 'What makes a quality metric (like pass rate) misleading when presented without context?',
    explanation: 'A 100% pass rate on only 5 smoke tests hides major untested risk; always pair pass rates with scope and open severity counts.',
    options: [
      { option_label: 'A', option_text: 'Showing a pass percentage without stating tested scope, skipped tests, or critical open bugs', is_correct: true },
      { option_label: 'B', option_text: 'Displaying the date of the test run', is_correct: false },
      { option_label: 'C', option_text: 'Listing which environment was tested', is_correct: false },
      { option_label: 'D', option_text: 'Noting known limitations clearly', is_correct: false },
    ],
  },
  {
    id: 9323,
    resourceTitleKey: 'Stakeholder Communication in QA',
    skillName: 'Stakeholder Communication',
    question_text: 'When writing async QA status updates for distributed teams, what style is most effective?',
    explanation: 'Short scannable bullet summaries with status, blockers, owner, and next check-in time respect teammates’ time across zones.',
    options: [
      { option_label: 'A', option_text: 'Concise summary first, open blockers, owners, and clear next steps', is_correct: true },
      { option_label: 'B', option_text: 'Unstructured paragraphs copying raw terminal dumps', is_correct: false },
      { option_label: 'C', option_text: 'Vague messages like "working on stuff"', is_correct: false },
      { option_label: 'D', option_text: 'Posting updates in unrelated channels with no link to tickets', is_correct: false },
    ],
  },

  // 14. OWASP Testing Mindset & Security Checks
  {
    id: 9331,
    resourceTitleKey: 'OWASP Testing Mindset & Security Checks',
    skillName: 'Critical Thinking',
    question_text: 'Which test helps verify a web application resists Cross-Site Scripting (XSS) in user-generated fields?',
    explanation: 'Submitting safe HTML/script payloads confirms user input is properly escaped/encoded instead of executed in the browser.',
    options: [
      { option_label: 'A', option_text: 'Entering harmless encoded script/HTML payloads and verifying they render as plain text, not executable code', is_correct: true },
      { option_label: 'B', option_text: 'Checking only the favicon color', is_correct: false },
      { option_label: 'C', option_text: 'Submitting only single-word alphabetic names', is_correct: false },
      { option_label: 'D', option_text: 'Disabling HTTPS locally', is_correct: false },
    ],
  },
  {
    id: 9332,
    resourceTitleKey: 'OWASP Testing Mindset & Security Checks',
    skillName: 'Critical Thinking',
    question_text: 'Why should password and API-token errors return generic messages like "Invalid credentials"?',
    explanation: 'Specific messages ("Email exists, wrong password") let attackers enumerate valid accounts on login endpoints.',
    options: [
      { option_label: 'A', option_text: 'To prevent attackers from enumerating valid registered email addresses', is_correct: true },
      { option_label: 'B', option_text: 'To make QA debugging impossible', is_correct: false },
      { option_label: 'C', option_text: 'Because HTTP forbids detailed strings', is_correct: false },
      { option_label: 'D', option_text: 'To speed up CSS rendering', is_correct: false },
    ],
  },
  {
    id: 9333,
    resourceTitleKey: 'OWASP Testing Mindset & Security Checks',
    skillName: 'Critical Thinking',
    question_text: 'What should a QA Engineer verify after a user clicks "Log Out"?',
    explanation: 'Replaying the old session token/cookie against a protected endpoint ensures the server invalidates or clears access properly.',
    options: [
      { option_label: 'A', option_text: 'Protected API calls no longer succeed with the cleared/revoked session token', is_correct: true },
      { option_label: 'B', option_text: 'Only that the login page background image loaded', is_correct: false },
      { option_label: 'C', option_text: 'That the browser tab stays permanently frozen', is_correct: false },
      { option_label: 'D', option_text: 'That localStorage keeps the admin password in plain text', is_correct: false },
    ],
  },
];
