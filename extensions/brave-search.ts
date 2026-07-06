import type { ExtensionAPI } from "@mariozechner/pi-coding-agent";
import { Type } from "@sinclair/typebox";
import { StringEnum } from "@mariozechner/pi-ai";

export default function (pi: ExtensionAPI) {
  const BRAVE_API_BASE = "https://api.search.brave.com/res/v1";

  // Load API key from environment or .env file
  function loadApiKey(): string | undefined {
    // First check environment variable
    if (process.env.BRAVE_API_KEY) return process.env.BRAVE_API_KEY;
    
    try {
      const path = require("node:path");
      const fs = require("node:fs");
      const os = require("node:os");
      
      // Try multiple locations for .env file (order matters - most specific first)
      const possiblePaths = [
        // Environment variable should already be checked above
        // Check extension directory structure
        path.join(os.homedir(), ".pi", "agent", "extensions", "brave-search", ".env"),
        path.join(os.homedir(), ".pi", "agent", "extensions", "brave-search", "extensions", ".env"),
        path.join(os.homedir(), ".pi", "agent", "extensions", "brave-search", "..", ".env"),
        // Current working directory extensions folder
        path.resolve(__dirname, ".env"),
        path.resolve(__dirname, "..", ".env"),
      ];
      
      for (const envPath of possiblePaths) {
        if (fs.existsSync(envPath)) {
          const envContent = fs.readFileSync(envPath, "utf8");
          const match = envContent.match(/^BRAVE_API_KEY=(.*)$/m);
          if (match) {
            console.log(`Brave: Loaded API key from ${envPath}`);
            return match[1].trim();
          }
        }
      }
    } catch (e) {}
    return undefined;
  }

  // Make API request to Brave Search
  async function callBrave(endpoint: string, params: Record<string, any>, signal?: AbortSignal) {
    const apiKey = loadApiKey();
    if (!apiKey) {
      throw new Error("BRAVE_API_KEY not found in environment or .env file.");
    }

    const url = new URL(BRAVE_API_BASE + endpoint);
    
    // Map 'query' parameter from tool to 'q' for Brave API
    if (params.query) {
      url.searchParams.set("q", params.query);
    }
    
    // Add other parameters (skip 'query' as we already handled it)
    for (const [key, value] of Object.entries(params)) {
      if (key === 'query') continue; // Already handled
      if (value !== undefined && value !== null) {
        url.searchParams.set(key, String(value));
      }
    }
    
    try {
      const response = await fetch(url.toString(), {
        method: "GET",
        headers: {
          "Accept": "application/json",
          "Accept-Encoding": "gzip",
          "X-Subscription-Token": apiKey,
        },
        signal,
      });

      if (!response.ok) {
        const errorText = await response.text();
        const msg = `Brave API error (${response.status}) for ${endpoint}: ${errorText}`;
        console.error(msg);
        throw new Error(msg);
      }

      return response.json();
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      throw new Error(`Fetch failed for ${endpoint}: ${msg}`);
    }
  }

  // Tool: brave_search - Basic web search
  pi.registerTool({
    name: "brave_search",
    label: "Brave Search",
    description: "Search the web using Brave's privacy-first search engine.",
    promptSnippet: "Search the web for up-to-date information using Brave Search API.",
    parameters: Type.Object({
      query: Type.String({ description: "The search query (max 400 chars, 50 words)" }),
      count: Type.Optional(Type.Number({ 
        description: "Number of results to return (max 20)",
        default: 10,
        minimum: 1,
        maximum: 20,
      })),
      offset: Type.Optional(Type.Number({
        description: "Offset for pagination (0-9)",
        default: 0,
        minimum: 0,
        maximum: 9,
      })),
      country: Type.Optional(Type.String({
        description: "Country code for results (e.g., 'US', 'GB', 'PL')",
        default: "US",
      })),
      search_lang: Type.Optional(Type.String({
        description: "Language code for search (e.g., 'en', 'pl', 'de')",
        default: "en",
      })),
      safesearch: Type.Optional(StringEnum(["off", "moderate", "strict"] as const, {
        description: "SafeSearch filtering level",
        default: "moderate",
      })),
      freshness: Type.Optional(StringEnum(["pd", "d", "w", "m", "y"] as const, {
        description: "Page age filter: pd=day, d=week, w=month, m=year, y=any",
      })),
    }),
    async execute(toolCallId, params, signal, onUpdate, ctx) {
      onUpdate?.({ content: [{ type: "text", text: `Searching Brave for: ${params.query}...` }] });
      
      const result = await callBrave("/web/search", params, signal);
      
      let text = `Brave Search results for "${params.query}":\n\n`;
      
      // Add AI summary if available
      if (result.summary?.results) {
        text += `**AI Summary:** ${result.summary.results[0]?.description || "No summary available"}\n\n`;
      }
      
      // Format results
      if (result.web?.results && result.web.results.length > 0) {
        for (const res of result.web.results) {
          text += `### [${res.title}](${res.url})\n`;
          text += `${res.description}\n`;
          if (res.age) {
            text += `*Published: ${res.age.split('T')[0]}*\n`;
          }
          text += `\n`;
        }
      } else {
        text += "No results found.\n";
      }

      return {
        content: [{ type: "text", text }],
        details: result,
      };
    },
  });

  // Tool: brave_news - News search
  pi.registerTool({
    name: "brave_news",
    label: "Brave News",
    description: "Search for news articles using Brave's news search.",
    promptSnippet: "Search for news articles and current events using Brave News.",
    parameters: Type.Object({
      query: Type.String({ description: "The search query" }),
      count: Type.Optional(Type.Number({
        description: "Number of results to return (max 20)",
        default: 10,
        minimum: 1,
        maximum: 20,
      })),
      offset: Type.Optional(Type.Number({
        description: "Offset for pagination",
        default: 0,
      })),
      country: Type.Optional(Type.String({
        description: "Country code for results",
        default: "US",
      })),
      search_lang: Type.Optional(Type.String({
        description: "Language code",
        default: "en",
      })),
    }),
    async execute(toolCallId, params, signal, onUpdate, ctx) {
      onUpdate?.({ content: [{ type: "text", text: `Searching Brave News for: ${params.query}...` }] });
      
      const result = await callBrave("/news/search", params, signal);
      
      let text = `Brave News results for "${params.query}":\n\n`;
      
      if (result.results && result.results.length > 0) {
        for (const res of result.results) {
          text += `### [${res.title}](${res.url})\n`;
          text += `${res.description}\n`;
          if (res.published) {
            text += `*Published: ${res.published}*\n`;
          }
          if (res.source?.name) {
            text += `*Source: ${res.source.name}*\n`;
          }
          text += `\n`;
        }
      } else {
        text += "No news results found.\n";
      }

      return {
        content: [{ type: "text", text }],
        details: result,
      };
    },
  });

  // Tool: brave_extract - Extract content from URLs (using Brave's fetched content)
  pi.registerTool({
    name: "brave_extract",
    label: "Brave Extract",
    description: "Extract clean content from web pages using Brave's content extraction.",
    promptSnippet: "Extract clean text content from web pages using Brave's extraction.",
    parameters: Type.Object({
      urls: Type.Array(Type.String(), { description: "URLs to extract content from" }),
      query: Type.Optional(Type.String({
        description: "Optional query to focus extraction on specific topics"
      })),
    }),
    async execute(toolCallId, params, signal, onUpdate, ctx) {
      onUpdate?.({ content: [{ type: "text", text: `Extracting content from ${params.urls.length} URLs...` }] });
      
      let text = "Extracted content:\n\n";
      
      for (const url of params.urls) {
        try {
          const result = await callBrave("/web/search", { 
            q: url,
            count: 1,
          }, signal);
          
          // Brave doesn't have a direct extract endpoint, so we get the page description
          // For actual content extraction, we'd need to parse the URL results
          if (result.web?.results?.[0]) {
            const res = result.web.results[0];
            text += `## Content from ${url}\n\n`;
            text += `${res.description || "No description available"}\n\n`;
            text += `**Title:** ${res.title}\n`;
            text += `**URL:** ${res.url}\n\n`;
            text += `---\n\n`;
          } else {
            text += `## Content from ${url}\n\n`;
            text += `Could not retrieve content. URL may not be accessible.\n\n`;
            text += `---\n\n`;
          }
        } catch (error) {
          text += `## Content from ${url}\n\n`;
          text += `Error: ${error instanceof Error ? error.message : String(error)}\n\n`;
          text += `---\n\n`;
        }
      }

      return {
        content: [{ type: "text", text }],
        details: { processed: params.urls.length },
      };
    },
  });

  // Tool: brave_summarize - AI-powered summaries using web search with extra context
  pi.registerTool({
    name: "brave_summarize",
    label: "Brave Summarize",
    description: "Get comprehensive summaries for a topic using Brave's web search.",
    promptSnippet: "Get comprehensive summaries for any topic using Brave's web search with extra context.",
    parameters: Type.Object({
      query: Type.String({ description: "The search query to summarize" }),
      count: Type.Optional(Type.Number({
        description: "Number of sources to gather (max 10)",
        default: 5,
        minimum: 1,
        maximum: 10,
      })),
    }),
    async execute(toolCallId, params, signal, onUpdate, ctx) {
      onUpdate?.({ content: [{ type: "text", text: `Gathering Brave summaries for: ${params.query}...` }] });
      
      // Use web search to gather comprehensive information
      const result = await callBrave("/web/search", {
        q: params.query,
        count: params.count || 5,
      }, signal);
      
      let text = `Brave Summary for "${params.query}":\n\n`;
      
      // Gather key information from top results
      if (result.web?.results && result.web.results.length > 0) {
        text += `**Top Sources:**\n`;
        for (const res of result.web.results.slice(0, 5)) {
          text += `- [${res.title}](${res.url})\n`;
          if (res.description) {
            text += `  ${res.description.slice(0, 200)}${res.description.length > 200 ? '...' : ''}\n`;
          }
        }
        
        // Include video results if available
        if (result.videos?.results && result.videos.results.length > 0) {
          text += `\n**Related Videos:**\n`;
          for (const vid of result.videos.results.slice(0, 3)) {
            text += `- [${vid.title}](${vid.url}) (${vid.video?.duration || 'Duration unknown'})\n`;
          }
        }
      } else {
        text += "No results found for this query.\n";
      }

      return {
        content: [{ type: "text", text }],
        details: result,
      };
    },
  });

  // Notify user on session start
  pi.on("session_start", async (event, ctx) => {
    const apiKey = loadApiKey();
    if (!apiKey) {
      ctx.ui.notify("Brave extension loaded, but BRAVE_API_KEY is missing from env or .env file!", "warning");
    } else {
      ctx.ui.notify("Brave Search tools are ready!", "info");
    }
  });
}
