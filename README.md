# Brave Search Extension for pi-coding-agent

A powerful extension for the **pi** coding agent that enables web search using Brave's privacy-first search engine API.

## Tools

This extension provides four tools for the agent:

| Tool | Description |
|------|-------------|
| **`brave_search`** | Core web search. Search billions of web pages from Brave's independent index. |
| **`brave_news`** | Real-time news search from thousands of trusted sources worldwide. |
| **`brave_summarize`** | AI-generated summaries backed by real-time web search and verifiable sources. |
| **`brave_extract`** | Extract content descriptions from URLs. |

## Features

- 🌐 **Web Search** - Search using Brave's independent index (not Google/Bing)
- 📰 **News Search** - Real-time news from trusted sources
- 🤖 **AI Summaries** - LLM-optimized answers with source citations
- 🔒 **Privacy-First** - Built with privacy at the core, no user tracking
- 💼 **Enterprise Ready** - SOC 2 Type II compliant
- ⚡ **Fast & Reliable** - Best-in-class latencies and 99.9% uptime

## Why Brave Search?

| Feature | Brave | Others |
|---------|-------|--------|
| Independent Index | ✅ Yes (20B+ pages) | ❌ Built on Google/Bing |
| Privacy-First | ✅ No tracking | ❌ User profiling |
| SOC 2 Compliance | ✅ Type II attested | Varies |
| Free Tier | ✅ 2,000 queries/month | Varies |

## Installation

### 1. Clone or Download the Extension

```bash
# Clone the repository
git clone https://github.com/waf3l/brave-search-pi-extension.git ~/.pi/agent/extensions/brave-search
```

### 2. Get a Brave API Key

1. Sign up at [api.search.brave.com](https://api.search.brave.com/)
2. Subscribe to a plan (Free tier: 2,000 queries/month)
3. Generate your API key from the dashboard

### 3. Configure the API Key

**Option A: Environment Variable (Recommended)**
```bash
# Add to your shell profile (~/.zshrc, ~/.bashrc, ~/.profile)
export BRAVE_API_KEY="BSAxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
```

**Option B: Local .env File**
```bash
# Create .env file in the extension directory
echo 'BRAVE_API_KEY="BSAxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"' > ~/.pi/agent/extensions/brave-search/.env
```

### 4. Install as pi Package (Optional)

```bash
pi install ~/.pi/agent/extensions/brave-search
```

### 5. Reload pi

Inside your pi session, reload to activate the extension:

```
/reload
```

You should see: **"Brave Search tools are ready!"** ✅

## Usage Examples

Once the extension is loaded, you can use natural language:

```
"Search Brave for the latest features in .NET 9"
"Use brave_news to find recent news about AI regulations"
"Get a Brave AI summary about Kubernetes security"
"Use brave_extract to check this URL: https://example.com"
```

### Tool Parameters

#### `brave_search`
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `query` | string | required | Search query (max 400 chars) |
| `count` | number | 10 | Results count (1-20) |
| `offset` | number | 0 | Pagination offset (0-9) |
| `country` | string | "US" | Country code (US, GB, PL, etc.) |
| `search_lang` | string | "en" | Language code |
| `safesearch` | "off" \| "moderate" \| "strict" | "moderate" | SafeSearch level |
| `freshness` | "pd" \| "d" \| "w" \| "m" \| "y" | - | Page age filter |

#### `brave_news`
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `query` | string | required | Search query |
| `count` | number | 10 | Results count (1-20) |
| `offset` | number | 0 | Pagination offset |
| `country` | string | "US" | Country code |
| `search_lang` | string | "en" | Language code |

#### `brave_summarize`
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `query` | string | required | Search query |
| `summary` | boolean | true | Include AI summary |
| `extra_context` | string | - | Additional context |

#### `brave_extract`
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `urls` | string[] | required | URLs to extract from |
| `query` | string | - | Focus extraction topic |

## API Reference

### Base URL
```
https://api.search.brave.com/res/v1/
```

### Authentication
```bash
curl "https://api.search.brave.com/res/v1/web/search?q=your+query" \
  -H "Accept: application/json" \
  -H "Accept-Encoding: gzip" \
  -H "X-Subscription-Token: YOUR_API_KEY"
```

### Endpoints
| Endpoint | Description |
|----------|-------------|
| `/web/search` | Core web search |
| `/news/search` | News articles |
| `/summarizer/search` | AI summaries |
| `/images/search` | Image search (future) |
| `/videos/search` | Video search (future) |

## Troubleshooting

### "BRAVE_API_KEY is missing" warning

1. **Check environment variable:**
   ```bash
   echo $BRAVE_API_KEY
   ```

2. **Check .env file exists:**
   ```bash
   cat ~/.pi/agent/extensions/brave-search/.env
   ```

3. **Restart terminal** and reload pi with `/reload`

### API Errors

- Verify your API key is valid at [api.search.brave.com](https://api.search.brave.com/)
- Check your API key has remaining quota
- Ensure you're using the correct key format (`BSA-xxx`)
- Free tier limited to 1 query/second

### Rate Limiting

The free tier allows:
- 2,000 queries per month
- 1 query per second

For higher limits, consider upgrading to a paid plan.

## Development

### Project Structure
```
brave-search-pi-extension/
├── extensions/
│   └── brave-search.ts    # Main extension code
├── package.json            # pi package manifest
└── README.md
```

### Running from Source

```bash
pi -e ./extensions/brave-search.ts
```

## Comparison: Brave vs Tavily

| Feature | Brave Search | Tavily |
|---------|--------------|--------|
| Independent Index | ✅ Yes | ❌ Google-based |
| Free Tier | 2,000/month | Limited |
| LLM Context Mode | Via summarizer | Built-in |
| News API | ✅ Dedicated | Via topic param |
| Image Search | ✅ Available | ❌ |
| Privacy Focus | ✅ Core feature | Standard |

---

Built with ❤️ for the pi-coding-agent community

**Author:** [waf3l](https://github.com/waf3l)
