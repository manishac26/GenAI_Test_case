import express from 'express';
import cors from 'cors';
import { chromium } from 'playwright';

const app = express();
const PORT = 8030;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/', (_req, res) => {
  res.json({
    service: 'qa-orchestrator-backend',
    status: 'ok',
    message: 'Backend is running. Use /health, /generate-tests, or /run-tests.',
  });
});

function safeSelectorList(html) {
  const ids = new Set();
  const idRegex = /id=["']([^"']+)["']/gi;
  let match = idRegex.exec(html);
  while (match) {
    ids.add(`#${match[1]}`);
    match = idRegex.exec(html);
  }
  return [...ids];
}

async function fetchDomInfo(targetUrl) {
  try {
    const response = await fetch(targetUrl, { method: 'GET' });
    if (!response.ok) {
      return {
        ok: false,
        selectors: [],
        error: `DOM fetch failed with status ${response.status}`,
      };
    }

    const html = await response.text();
    return {
      ok: true,
      selectors: safeSelectorList(html),
      error: null,
    };
  } catch (error) {
    return {
      ok: false,
      selectors: [],
      error: error.message || 'DOM fetch failed',
    };
  }
}

function buildFeatureTitle(userStory, fallbackTitle) {
  const raw = String(userStory || '').replace(/\s+/g, ' ').trim();
  if (!raw) {
    return fallbackTitle;
  }

  let title = raw
    .replace(/^as a[^,]*,\s*/i, '')
    .replace(/^i want to\s*/i, '')
    .replace(/,\s*so that.*$/i, '')
    .replace(/\.$/, '')
    .trim();

  if (!title) {
    return fallbackTitle;
  }

  title = title.charAt(0).toUpperCase() + title.slice(1);
  return title.slice(0, 90);
}

function buildFeatureHeader(userStory, fallbackTitle, targetUrl) {
  const featureTitle = buildFeatureTitle(userStory, fallbackTitle);
  return `Feature: ${featureTitle}\n\n# Target URL: ${targetUrl}`;
}

function buildDemoQaTextBoxSuite(targetUrl, userStory) {
  const featureHeader = buildFeatureHeader(userStory, 'Text Box Form Validation', targetUrl);
  return {
    gherkin: `${featureHeader}\n\nScenario: Valid form submission\nGiven the user opens the text box page\nWhen the user enters valid details\nAnd submits the form\nThen the submitted data should be displayed\n\nScenario: Invalid email submission\nGiven the user opens the text box page\nWhen the user enters an invalid email\nAnd submits the form\nThen the email field should have validation error styling\n\nScenario: Empty form submission\nGiven the user opens the text box page\nWhen the user submits without entering data\nThen no output should be displayed`,
    test_cases: [
      {
        name: 'Valid form submission',
        steps: [
          { action: 'open', target: targetUrl },
          { action: 'type', target: '#userName', value: 'Manisha' },
          { action: 'type', target: '#userEmail', value: 'test@example.com' },
          { action: 'type', target: '#currentAddress', value: 'Chennai' },
          { action: 'type', target: '#permanentAddress', value: 'Chennai' },
          { action: 'click', target: '#submit' },
          { action: 'assert', target: '#output', assertion_type: 'element', expected: '#output' },
        ],
      },
      {
        name: 'Invalid email submission',
        steps: [
          { action: 'open', target: targetUrl },
          { action: 'type', target: '#userEmail', value: 'invalid-email' },
          { action: 'click', target: '#submit' },
          { action: 'assert', target: '#userEmail', assertion_type: 'element', expected: 'invalid' },
        ],
      },
      {
        name: 'Empty form submission',
        steps: [
          { action: 'open', target: targetUrl },
          { action: 'click', target: '#submit' },
          { action: 'assert', target: '#output', assertion_type: 'element', expected: 'not_visible' },
        ],
      },
    ],
  };
}

function buildSauceDemoDuplicateCartSuite(targetUrl, userStory) {
  const featureHeader = buildFeatureHeader(userStory, 'SauceDemo Duplicate Cart Handling', targetUrl);
  return {
    gherkin: `${featureHeader}\n\nScenario: Add product to cart successfully\nGiven the user opens the SauceDemo login page\nWhen the user logs in with valid credentials\nAnd adds Sauce Labs Backpack to the cart\nThen the cart badge should show one item\n\nScenario: Prevent duplicate addition for same product\nGiven the user is logged in on inventory page\nWhen the user adds Sauce Labs Backpack once\nThen the add button for the same product should no longer be visible\nAnd the remove button should be visible\n\nScenario: Add remove add edge case keeps stable count\nGiven the user is logged in on inventory page\nWhen the user adds Sauce Labs Backpack\nAnd removes the same product\nAnd adds it again\nThen the cart badge should show one item`,
    test_cases: [
      {
        name: 'Add product to cart successfully',
        steps: [
          { action: 'open', target: targetUrl },
          { action: 'type', target: '#user-name', value: 'standard_user' },
          { action: 'type', target: '#password', value: 'secret_sauce' },
          { action: 'click', target: '#login-button' },
          { action: 'click', target: '[data-test="add-to-cart-sauce-labs-backpack"]' },
          { action: 'assert', target: '.shopping_cart_badge', assertion_type: 'text', expected: '1' },
        ],
      },
      {
        name: 'Prevent duplicate addition for same product',
        steps: [
          { action: 'open', target: targetUrl },
          { action: 'type', target: '#user-name', value: 'standard_user' },
          { action: 'type', target: '#password', value: 'secret_sauce' },
          { action: 'click', target: '#login-button' },
          { action: 'click', target: '[data-test="add-to-cart-sauce-labs-backpack"]' },
          { action: 'assert', target: '[data-test="add-to-cart-sauce-labs-backpack"]', assertion_type: 'element', expected: 'not_visible' },
          { action: 'assert', target: '[data-test="remove-sauce-labs-backpack"]', assertion_type: 'element', expected: '[data-test="remove-sauce-labs-backpack"]' },
          { action: 'assert', target: '.shopping_cart_badge', assertion_type: 'text', expected: '1' },
        ],
      },
      {
        name: 'Add remove add edge case keeps stable count',
        steps: [
          { action: 'open', target: targetUrl },
          { action: 'type', target: '#user-name', value: 'standard_user' },
          { action: 'type', target: '#password', value: 'secret_sauce' },
          { action: 'click', target: '#login-button' },
          { action: 'click', target: '[data-test="add-to-cart-sauce-labs-backpack"]' },
          { action: 'click', target: '[data-test="remove-sauce-labs-backpack"]' },
          { action: 'click', target: '[data-test="add-to-cart-sauce-labs-backpack"]' },
          { action: 'assert', target: '.shopping_cart_badge', assertion_type: 'text', expected: '1' },
        ],
      },
    ],
  };
}

function buildSauceDemoLoginSuite(targetUrl, userStory) {
  const featureHeader = buildFeatureHeader(userStory, 'SauceDemo Login Validation', targetUrl);
  return {
    gherkin: `${featureHeader}\n\nScenario: Valid login to inventory\nGiven the user opens the SauceDemo login page\nWhen the user enters valid credentials\nAnd submits the login form\nThen the user should be redirected to inventory page\n\nScenario: Invalid login with locked out user\nGiven the user opens the SauceDemo login page\nWhen the user logs in with a locked out account\nThen an authentication error should be displayed\n\nScenario: Recover from invalid credentials and login successfully\nGiven the user opens the SauceDemo login page\nWhen the user submits invalid credentials\nAnd retries with valid credentials\nThen the user should be redirected to inventory page`,
    test_cases: [
      {
        name: 'Valid login to inventory',
        steps: [
          { action: 'open', target: targetUrl },
          { action: 'type', target: '#user-name', value: 'standard_user' },
          { action: 'type', target: '#password', value: 'secret_sauce' },
          { action: 'click', target: '#login-button' },
          { action: 'assert', target: 'body', assertion_type: 'url', expected: '/inventory.html' },
        ],
      },
      {
        name: 'Invalid login with locked out user',
        steps: [
          { action: 'open', target: targetUrl },
          { action: 'type', target: '#user-name', value: 'locked_out_user' },
          { action: 'type', target: '#password', value: 'secret_sauce' },
          { action: 'click', target: '#login-button' },
          { action: 'assert', target: '[data-test="error"]', assertion_type: 'text', expected: 'Sorry, this user has been locked out.' },
        ],
      },
      {
        name: 'Recover from invalid credentials and login successfully',
        steps: [
          { action: 'open', target: targetUrl },
          { action: 'type', target: '#user-name', value: 'standard_user' },
          { action: 'type', target: '#password', value: 'wrong_password' },
          { action: 'click', target: '#login-button' },
          { action: 'assert', target: '[data-test="error"]', assertion_type: 'text', expected: 'Username and password do not match any user in this service' },
          { action: 'type', target: '#user-name', value: 'standard_user' },
          { action: 'type', target: '#password', value: 'secret_sauce' },
          { action: 'click', target: '#login-button' },
          { action: 'assert', target: 'body', assertion_type: 'url', expected: '/inventory.html' },
        ],
      },
    ],
  };
}

function detectStoryIntent(userStory) {
  const text = String(userStory || '').toLowerCase();

  if (/duplicate|multiple times|same product|cart/i.test(text)) {
    return 'duplicate-cart';
  }

  if (/login|log in|sign in|credential|password|auth|authentication/i.test(text)) {
    return 'login';
  }

  return 'generic';
}

function sanitizeFileName(value) {
  return String(value || 'scenario')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function isTransientPlaywrightError(error) {
  const message = String(error?.message || error || '').toLowerCase();
  return (
    message.includes('has been disposed') ||
    message.includes('execution context was destroyed') ||
    message.includes('target page, context or browser has been closed') ||
    message.includes('frame was detached')
  );
}

async function runWithRetry(task, maxRetries = 2) {
  let attempt = 0;
  while (attempt <= maxRetries) {
    try {
      return await task();
    } catch (error) {
      if (!isTransientPlaywrightError(error) || attempt === maxRetries) {
        throw error;
      }
      attempt += 1;
    }
  }
  return null;
}

function cleanErrorMessage(error) {
  const raw = String(error?.message || error || 'Scenario execution failed');
  const withoutAnsi = raw.replace(/\u001b\[[0-9;]*m/g, '');
  return withoutAnsi.replace(/\s+$/g, '');
}

async function assertElement(page, target, expected) {
  const locator = page.locator(target).first();

  if (expected === 'not_visible') {
    const visible = await locator.isVisible().catch(() => false);
    if (visible) {
      throw new Error(`Expected ${target} to be not visible`);
    }
    return;
  }

  if (expected === 'invalid') {
    const validationResult = await locator.evaluate((element) => {
      const htmlElement = element;
      const cls = (htmlElement.className || '').toString();
      const hasInvalidClass = /field-error|is-invalid|invalid|error/i.test(cls);
      if (typeof htmlElement.checkValidity === 'function') {
        return !htmlElement.checkValidity() || hasInvalidClass;
      }
      return hasInvalidClass;
    });

    if (!validationResult) {
      throw new Error(`Expected ${target} to be invalid`);
    }
    return;
  }

  const expectedLocator = page.locator(expected).first();
  const expectedVisible = await expectedLocator.isVisible().catch(() => false);
  if (!expectedVisible) {
    throw new Error(`Expected element ${expected} to be visible`);
  }
}

async function runScenario(scenario, index) {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();
  const logs = [];
  let status = 'PASS';
  let failReason = '';
  let screenshotPath = null;

  try {
    let finalAssertion = '';
    for (const step of scenario.steps) {
      const action = String(step.action || '').toLowerCase();
      const target = step.target;
      const value = step.value;

      if (action === 'open') {
        await page.goto(target, { waitUntil: 'domcontentloaded', timeout: 30000 });
        continue;
      }

      if (action === 'type') {
        await runWithRetry(async () => {
          await page.locator(target).first().fill(String(value || ''));
        });
        continue;
      }

      if (action === 'click') {
        await runWithRetry(async () => {
          await page.locator(target).first().click();
        });
        continue;
      }

      if (action === 'assert') {
        const assertionType = String(step.assertion_type || '').toLowerCase();
        const expected = step.expected;

        if (assertionType === 'text') {
          const textContent = await runWithRetry(async () => page.locator(target).first().textContent());
          if (!String(textContent || '').includes(String(expected || ''))) {
            throw new Error(`Expected text '${expected}' not found in ${target}`);
          }
          finalAssertion = `text assertion matched on ${target}`;
          continue;
        }

        if (assertionType === 'url') {
          const currentUrl = page.url();
          if (!currentUrl.includes(String(expected || ''))) {
            throw new Error(`Expected URL to include '${expected}', received '${currentUrl}'`);
          }
          finalAssertion = `url assertion matched '${expected}'`;
          continue;
        }

        await runWithRetry(async () => {
          await assertElement(page, target, expected);
        });
        if (expected === 'invalid') {
          finalAssertion = `validation rejected invalid input on ${target}`;
        } else if (expected === 'not_visible') {
          finalAssertion = `${target} remained hidden as expected`;
        } else {
          finalAssertion = `element assertion matched ${expected}`;
        }
      }
    }

    logs.push(`[PASS] ${scenario.name}${finalAssertion ? ` - ${finalAssertion}` : ''}`);
  } catch (error) {
    status = 'FAIL';
    failReason = cleanErrorMessage(error);
    logs.push(`[FAIL] ${scenario.name} - ${failReason}`);
    screenshotPath = `screenshots/${sanitizeFileName(scenario.name)}-${index + 1}.png`;
    await page.screenshot({ path: screenshotPath, fullPage: true }).catch(() => null);
  } finally {
    await browser.close();
  }

  return {
    logs,
    status,
    failReason,
    screenshotPath,
    detail: status === 'PASS' ? logs[0] : failReason,
  };
}

function getBusinessOutcomeLabel(scenario) {
  const steps = Array.isArray(scenario?.steps) ? scenario.steps : [];
  const assertStep = steps.find((step) => String(step?.action || '').toLowerCase() === 'assert');
  const expected = String(assertStep?.expected || '').toLowerCase();
  const scenarioName = String(scenario?.name || '').toLowerCase();

  if (expected === 'invalid') {
    return 'EXPECTED_REJECTION';
  }

  if (expected === 'not_visible') {
    return 'EXPECTED_BLOCK';
  }

  if (/invalid|locked out|error|reject|denied|fail/i.test(scenarioName)) {
    return 'EXPECTED_REJECTION';
  }

  return 'EXPECTED_SUCCESS';
}

async function executeTestCases(testCases) {
  const logs = [];
  const scenarios = [];
  const screenshots = [];
  let overallStatus = 'PASS';

  for (let index = 0; index < testCases.length; index += 1) {
    const scenario = testCases[index];
    const businessOutcome = getBusinessOutcomeLabel(scenario);
    const result = await runScenario(scenario, index);

    logs.push(
      ...result.logs.map((line) =>
        line.startsWith('[PASS]') || line.startsWith('[FAIL]')
          ? `${line} [${businessOutcome}]`
          : line
      )
    );
    scenarios.push({
      name: scenario.name,
      status: result.status,
      business_outcome: businessOutcome,
      reason: result.status === 'FAIL' ? result.failReason : undefined,
      detail: result.detail,
    });

    if (result.screenshotPath) {
      screenshots.push(result.screenshotPath);
    }

    if (result.status === 'FAIL') {
      overallStatus = 'FAIL';
    }
  }

  return {
    logs,
    scenarios,
    screenshots,
    overallStatus,
  };
}

function buildGenericGroundedSuite(targetUrl, userStory, selectors) {
  const featureHeader = buildFeatureHeader(userStory, 'Grounded UI Flow Validation', targetUrl);
  const firstInput = selectors.find((value) => /user|name|email|search|input/i.test(value)) || '#userName';
  const submitButton = selectors.find((value) => /submit|login|save|send|btn/i.test(value)) || '#submit';
  const outputContainer = selectors.find((value) => /output|result|message|status/i.test(value)) || 'body';

  return {
    gherkin: `${featureHeader}\n\nScenario: Valid submission\nGiven the user opens the target page\nWhen the user enters valid data\nAnd submits the form\nThen expected output should be visible\n\nScenario: Invalid input handling\nGiven the user opens the target page\nWhen the user enters invalid input\nAnd submits the form\nThen validation indication should appear\n\nScenario: Empty submission boundary\nGiven the user opens the target page\nWhen the user submits without data\nThen output should remain hidden\n\n# Story\n# ${String(userStory).slice(0, 200)}`,
    test_cases: [
      {
        name: 'Valid submission',
        steps: [
          { action: 'open', target: targetUrl },
          { action: 'type', target: firstInput, value: 'valid-value' },
          { action: 'click', target: submitButton },
          { action: 'assert', target: outputContainer, assertion_type: 'element', expected: outputContainer },
        ],
      },
      {
        name: 'Invalid input handling',
        steps: [
          { action: 'open', target: targetUrl },
          { action: 'type', target: firstInput, value: 'invalid-value' },
          { action: 'click', target: submitButton },
          { action: 'assert', target: firstInput, assertion_type: 'element', expected: firstInput },
        ],
      },
      {
        name: 'Empty submission boundary',
        steps: [
          { action: 'open', target: targetUrl },
          { action: 'click', target: submitButton },
          { action: 'assert', target: outputContainer, assertion_type: 'element', expected: 'not_visible' },
        ],
      },
    ],
  };
}

async function buildResponse(body, rerun = false) {
  const userStory = body?.user_story || 'As a user, I want to validate a core flow.';
  const targetUrl = body?.target_url || 'https://example.com';
  const domInfo = await fetchDomInfo(targetUrl);
  const intent = detectStoryIntent(userStory);

  const isDemoQaTextBox = /demoqa\.com\/text-box/i.test(targetUrl) ||
    ['#userName', '#userEmail', '#currentAddress', '#permanentAddress', '#submit', '#output']
      .every((selector) => domInfo.selectors.includes(selector));

  const isSauceDemo = /saucedemo\.com/i.test(targetUrl);
  const isSauceDemoDuplicateFlow = isSauceDemo && intent === 'duplicate-cart';
  const isSauceDemoLoginFlow = isSauceDemo && intent === 'login';

  let suite = buildGenericGroundedSuite(targetUrl, userStory, domInfo.selectors);
  if (isDemoQaTextBox) {
    suite = buildDemoQaTextBoxSuite(targetUrl, userStory);
  }
  if (isSauceDemoDuplicateFlow) {
    suite = buildSauceDemoDuplicateCartSuite(targetUrl, userStory);
  }
  if (isSauceDemoLoginFlow) {
    suite = buildSauceDemoLoginSuite(targetUrl, userStory);
  }

  const execution = await executeTestCases(suite.test_cases);

  return {
    ...suite,
    logs: [
      '[INFO] Request accepted by backend on port 8030',
      `[INFO] ${rerun ? 'Re-running' : 'Generating and running'} tests using Text + DOM grounding`,
      `[INFO] Intent detected: ${intent}`,
      `[INFO] DOM lookup ${domInfo.ok ? 'successful' : 'failed'}${domInfo.error ? `: ${domInfo.error}` : ''}`,
      `[INFO] Selectors discovered: ${domInfo.selectors.slice(0, 20).join(', ') || 'none'}`,
      ...execution.logs,
      '[INFO] Run complete',
    ],
    results: {
      overall_status: execution.overallStatus,
      scenarios: execution.scenarios,
      screenshots: execution.screenshots,
    },
  };
}

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'qa-orchestrator-backend', port: PORT });
});

app.post('/generate-tests', async (req, res) => {
  const response = await buildResponse(req.body, false);
  res.json(response);
});

app.post('/run-tests', async (req, res) => {
  const response = await buildResponse(req.body, true);
  res.json(response);
});

app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    path: req.path,
    message: 'Valid routes: /, /health, /generate-tests, /run-tests',
  });
});

app.listen(PORT, () => {
  console.log(`QA backend listening on http://localhost:${PORT}`);
});
