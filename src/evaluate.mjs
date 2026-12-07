export function parseBool(raw, fallback = false) {
  if (raw === undefined || raw === null || String(raw).trim() === '') return fallback;
  const s = String(raw).trim().toLowerCase();
  return s === 'true' || s === '1' || s === 'yes';
}

export function evaluateAudit({ aiData = {}, seoData = {}, config = {} }) {
  const minAiScore = Math.max(0, Math.min(100, Number(config.minAiScore ?? 70) || 0));
  const requireLlmsTxt = Boolean(config.requireLlmsTxt ?? true);
  const requireOpenGraph = Boolean(config.requireOpenGraph ?? true);
  const requireJsonLd = Boolean(config.requireJsonLd ?? false);
  const watchBots = Array.isArray(config.failOnBlockedBots)
    ? config.failOnBlockedBots.map((b) => String(b).trim()).filter(Boolean)
    : String(config.failOnBlockedBots || '')
        .split(',')
        .map((b) => b.trim())
        .filter(Boolean);

  const aiScore = Number(aiData.aiReadinessScore ?? 0);
  const hasLlmsTxt = Boolean(aiData.llmsTxt?.present);
  const hasSitemap = Boolean(aiData.sitemap?.present);
  const botAccess = aiData.robotsTxt?.aiBotAccess || {};
  const blockedBots = watchBots.filter((bot) => {
    const matchedKey = Object.keys(botAccess).find((k) => k.toLowerCase() === bot.toLowerCase());
    return matchedKey ? botAccess[matchedKey] === 'blocked' : false;
  });

  const seo = seoData.seo || {};
  const hasOpenGraph = Boolean(seo.hasOpenGraph);
  const hasJsonLd = Boolean(seo.hasJsonLd);

  const failures = [];
  if (aiScore < minAiScore) {
    failures.push(`AI-Readiness score ${aiScore}/100 is below minimum ${minAiScore}/100.`);
  }
  if (requireLlmsTxt && !hasLlmsTxt) {
    failures.push('Required /llms.txt file is missing or returning HTML.');
  }
  if (requireOpenGraph && !hasOpenGraph) {
    failures.push('Required OpenGraph (og:*) metadata is missing.');
  }
  if (requireJsonLd && !hasJsonLd) {
    failures.push('Required Schema.org JSON-LD block is missing.');
  }
  if (blockedBots.length > 0) {
    failures.push(`Blocked required AI crawler(s) in robots.txt: ${blockedBots.join(', ')}.`);
  }

  return {
    passed: failures.length === 0,
    failures,
    metrics: {
      aiScore,
      minAiScore,
      hasLlmsTxt,
      hasSitemap,
      hasOpenGraph,
      hasJsonLd,
      blockedBots,
      title: seo.title || null,
    },
  };
}

export function buildMarkdownSummary({ url, evaluation, aiData = {}, seoData = {} }) {
  const m = evaluation.metrics;
  const badge = evaluation.passed ? 'PASS' : 'FAIL';
  const lines = [
    `## Irrigating AI-Readiness & SEO PR Guard: ${badge}`,
    '',
    `- **Target URL:** ${url}`,
    `- **AI-Readiness Score:** ${m.aiScore} / 100 (minimum ${m.minAiScore})`,
    `- **/llms.txt:** ${m.hasLlmsTxt ? 'Present' : 'Missing'}`,
    `- **/sitemap.xml:** ${m.hasSitemap ? 'Present' : 'Missing'}`,
    `- **OpenGraph Tags:** ${m.hasOpenGraph ? 'Present' : 'Missing'}`,
    `- **Schema.org JSON-LD:** ${m.hasJsonLd ? 'Present' : 'Missing'}`,
    `- **Blocked Watched AI Bots:** ${m.blockedBots.length ? m.blockedBots.join(', ') : 'None'}`,
    '',
  ];

  if (!evaluation.passed) {
    lines.push('### Regression Failures');
    for (const f of evaluation.failures) {
      lines.push(`- ${f}`);
    }
    lines.push('');
  } else if (Array.isArray(aiData.recommendations) && aiData.recommendations.length > 0) {
    lines.push('### Advisory Notes');
    for (const r of aiData.recommendations.slice(0, 4)) {
      lines.push(`- ${r}`);
    }
    lines.push('');
  }

  if (seoData.seo?.title) {
    lines.push(`Page Title: \`${seoData.seo.title}\``);
  }
  lines.push('', 'Powered by [Irrigating Intelligence](https://irrigatingintelligence.com/integrations)');
  return lines.join('\n');
}
