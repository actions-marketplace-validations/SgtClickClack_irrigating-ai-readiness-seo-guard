import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildMarkdownSummary, evaluateAudit } from '../src/evaluate.mjs';

const goodAi = {
  aiReadinessScore: 90,
  llmsTxt: { present: true },
  sitemap: { present: true },
  robotsTxt: {
    aiBotAccess: {
      GPTBot: 'allowed',
      'OAI-SearchBot': 'allowed',
      ClaudeBot: 'allowed',
      PerplexityBot: 'allowed',
    },
  },
};
const goodSeo = {
  seo: { title: 'Irrigating Intelligence', hasOpenGraph: true, hasJsonLd: true },
};

const passRes = evaluateAudit({
  aiData: goodAi,
  seoData: goodSeo,
  config: {
    minAiScore: 70,
    requireLlmsTxt: true,
    requireOpenGraph: true,
    requireJsonLd: true,
    failOnBlockedBots: 'GPTBot,ClaudeBot',
  },
});
assert.equal(passRes.passed, true);
assert.equal(passRes.failures.length, 0);

const mdPass = buildMarkdownSummary({
  url: 'https://irrigatingintelligence.com',
  evaluation: passRes,
  aiData: goodAi,
  seoData: goodSeo,
});
assert.ok(mdPass.includes('PASS'));
assert.ok(mdPass.includes('90 / 100'));

const failRes = evaluateAudit({
  aiData: {
    aiReadinessScore: 45,
    llmsTxt: { present: false },
    sitemap: { present: false },
    robotsTxt: { aiBotAccess: { GPTBot: 'blocked', ClaudeBot: 'allowed' } },
  },
  seoData: {
    seo: { hasOpenGraph: false, hasJsonLd: false },
  },
  config: {
    minAiScore: 70,
    requireLlmsTxt: true,
    requireOpenGraph: true,
    requireJsonLd: true,
    failOnBlockedBots: 'GPTBot,ClaudeBot',
  },
});
assert.equal(failRes.passed, false);
assert.equal(failRes.failures.length, 5);
assert.deepEqual(failRes.metrics.blockedBots, ['GPTBot']);

const root = path.resolve(import.meta.dirname, '..');
const actionYml = fs.readFileSync(path.join(root, 'action.yml'), 'utf8');
assert.ok(actionYml.includes("using: 'node24'"), 'action.yml must use node24');
assert.ok(actionYml.includes("icon: 'shield'"), 'action.yml must include Feather branding icon');
assert.ok(actionYml.includes("color: 'green'"), 'action.yml must include branding color');
assert.ok(!fs.existsSync(path.join(root, '.github', 'workflows')), 'Marketplace action repo should not ship .github/workflows');

const SECRET_RE = new RegExp('(?:rk|sk)_' + 'live_');
for (const rel of ['action.yml', 'src/evaluate.mjs', 'dist/index.js', 'README.md', 'MARKETPLACE_LISTING.md']) {
  const txt = fs.readFileSync(path.join(root, rel), 'utf8');
  assert.ok(!txt.includes('\u2014') && !txt.includes('\u2013'), `Dash tell in ${rel}`);
  assert.ok(!SECRET_RE.test(txt), `Secret leak in ${rel}`);
}

console.log('ALL_ACTION_TESTS_PASSED');
