# Irrigating AI-Readiness & SEO PR Guard (GitHub Action)

CI pull-request guard that prevents silent regressions in `/llms.txt`, AI crawler `robots.txt` rules (`GPTBot`, `OAI-SearchBot`, `ClaudeBot`, `PerplexityBot`), OpenGraph tags, and Schema.org JSON-LD on documentation and marketing deployments.

## Quickstart Workflow

```yaml
name: AI-Readiness & SEO Guard
on:
  pull_request:
    branches: [main]

jobs:
  ai-seo-guard:
    runs-on: ubuntu-latest
    steps:
      - uses: SgtClickClack/irrigating-ai-readiness-seo-guard@v1
        with:
          url: ${{ secrets.PREVIEW_OR_PROD_URL }}
          api_key: ${{ secrets.IRRIGATING_API_KEY }}
          min_ai_score: '70'
          require_llms_txt: 'true'
          require_open_graph: 'true'
          require_json_ld: 'false'
          fail_on_blocked_bots: 'GPTBot,OAI-SearchBot,ClaudeBot,PerplexityBot'
          github_token: ${{ secrets.GITHUB_TOKEN }}
```

## Inputs

| Input | Default | Description |
| :--- | :--- | :--- |
| `url` | Required | Preview or production URL to audit |
| `api_key` | Required | Irrigating Intelligence API key |
| `min_ai_score` | `70` | Minimum AI-Readiness score (`0-100`) |
| `require_llms_txt` | `true` | Fail if `/llms.txt` is missing |
| `require_open_graph` | `true` | Fail if OpenGraph tags are missing |
| `require_json_ld` | `false` | Fail if Schema.org JSON-LD is missing |
| `fail_on_blocked_bots` | `GPTBot,OAI-SearchBot,ClaudeBot,PerplexityBot` | AI crawlers that must stay allowed |
| `github_token` | `''` | Optional token to post a PR scorecard comment |

## Pricing & API Keys
- **Free Sandbox:** [Get 100 Free API Calls (No Card)](https://irrigatingintelligence.com/apis#free-key)
- **Starter Credit Pack:** [$5 One-Time (2,500 calls)](https://buy.stripe.com/14AfZgbupeLber31GO24006)
- **Starter Plan:** [$19/mo (10,000 calls/mo)](https://buy.stripe.com/28E9ASfKFauV4Qtbho24000)
- **Pro Plan:** [$49/mo (50,000 calls/mo)](https://buy.stripe.com/00w14m2XT7iJ2Ilbho24001)
- **Integrations Hub:** https://irrigatingintelligence.com/integrations

Licensed under MIT.
