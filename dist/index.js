import fs from 'node:fs';
import { buildMarkdownSummary, evaluateAudit, parseBool } from '../src/evaluate.mjs';

function getInput(name, fallback = '') {
  const envKey = `INPUT_${name.replace(/ /g, '_').toUpperCase()}`;
  const val = process.env[envKey];
  return val !== undefined && val !== '' ? val.trim() : fallback;
}

function setOutput(name, value) {
  const outFile = process.env.GITHUB_OUTPUT;
  if (!outFile) return;
  fs.appendFileSync(outFile, `${name}=${String(value)}\n`, 'utf8');
}

function appendStepSummary(markdown) {
  const summaryFile = process.env.GITHUB_STEP_SUMMARY;
  if (!summaryFile) return;
  fs.appendFileSync(summaryFile, `${markdown}\n`, 'utf8');
}

async function postPrComment({ token, markdown }) {
  const eventPath = process.env.GITHUB_EVENT_PATH;
  const repo = process.env.GITHUB_REPOSITORY;
  if (!token || !eventPath || !repo || !fs.existsSync(eventPath)) return;

  try {
    const ev = JSON.parse(fs.readFileSync(eventPath, 'utf8'));
    const prNumber = ev?.pull_request?.number;
    if (!prNumber) return;

    await fetch(`https://api.github.com/repos/${repo}/issues/${prNumber}/comments`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
        'User-Agent': 'Irrigating-AI-SEO-Guard/1.0',
      },
      body: JSON.stringify({ body: markdown }),
      signal: AbortSignal.timeout(6000),
    });
  } catch {
    // Non-fatal if PR comment permissions are restricted
  }
}

async function main() {
  const url = getInput('url');
  const apiKey = getInput('api_key');
  const apiBase = getInput('api_base', 'https://irrigatingintelligence.com').replace(/\/+$/, '');
  const minAiScore = Number(getInput('min_ai_score', '70'));
  const requireLlmsTxt = parseBool(getInput('require_llms_txt', 'true'), true);
  const requireOpenGraph = parseBool(getInput('require_open_graph', 'true'), true);
  const requireJsonLd = parseBool(getInput('require_json_ld', 'false'), false);
  const failOnBlockedBots = getInput(
    'fail_on_blocked_bots',
    'GPTBot,OAI-SearchBot,ClaudeBot,PerplexityBot'
  );
  const githubToken = getInput('github_token', '');

  if (!url) {
    console.error('::error::Input "url" is required.');
    process.exit(1);
  }
  if (!apiKey) {
    console.error('::error::Input "api_key" is required. Grab a free 100-call key at https://irrigatingintelligence.com/apis#free-key');
    process.exit(1);
  }

  const headers = { 'X-API-Key': apiKey };
  const [aiRes, seoRes] = await Promise.all([
    fetch(`${apiBase}/api/ai-readiness?url=${encodeURIComponent(url)}`, {
      headers,
      signal: AbortSignal.timeout(15_000),
    }),
    fetch(`${apiBase}/api/seo-meta?url=${encodeURIComponent(url)}`, {
      headers,
      signal: AbortSignal.timeout(15_000),
    }),
  ]);

  const aiData = await aiRes.json().catch(() => ({}));
  const seoData = await seoRes.json().catch(() => ({}));

  if (!aiRes.ok) {
    console.error(`::error::/api/ai-readiness returned HTTP ${aiRes.status}: ${aiData.error || 'Unknown error'}`);
    process.exit(1);
  }
  if (!seoRes.ok) {
    console.error(`::error::/api/seo-meta returned HTTP ${seoRes.status}: ${seoData.error || 'Unknown error'}`);
    process.exit(1);
  }

  const evaluation = evaluateAudit({
    aiData,
    seoData,
    config: {
      minAiScore,
      requireLlmsTxt,
      requireOpenGraph,
      requireJsonLd,
      failOnBlockedBots,
    },
  });

  const m = evaluation.metrics;
  setOutput('ai_score', m.aiScore);
  setOutput('has_llms_txt', m.hasLlmsTxt);
  setOutput('has_open_graph', m.hasOpenGraph);
  setOutput('has_json_ld', m.hasJsonLd);
  setOutput('blocked_bots', m.blockedBots.join(','));
  setOutput('passed', evaluation.passed);

  const markdown = buildMarkdownSummary({ url, evaluation, aiData, seoData });
  appendStepSummary(markdown);
  await postPrComment({ token: githubToken, markdown });

  console.log(markdown);

  if (!evaluation.passed) {
    for (const msg of evaluation.failures) {
      console.error(`::error::${msg}`);
    }
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(`::error::${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
