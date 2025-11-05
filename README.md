# SEO Article Validator

AI-powered Chrome extension for validating SEO compliance in Liputan6 CMS articles using Google Gemini 2.5 Flash.

## Overview

This tool helps Liputan6 editors ensure their articles meet SEO standards **before publishing**. It analyzes articles from both the CMS backend (editing forms) and published articles, providing actionable feedback with ready-to-use suggestions in Bahasa Indonesia.

### What It Does

- ✅ **Validates 15 SEO Rules** across 5 categories (Title, Synopsis, Content, Hashtags, Metadata)
- 🚫 **Blocks Publication** for critical SEO violations (8 blocking rules)
- ⚠️ **Warns About Issues** that can be improved (7 warning rules)
- 🤖 **AI-Powered Analysis** using Google Gemini 2.5 Flash (single API call)
- 💡 **Provides Copyable Suggestions** with character counts ready to paste
- 🎯 **Content Type Aware** - Different criteria for Timeless vs Trending content

### Validation Categories & Weights

| Category | Weight | Key Rules |
|----------|--------|-----------|
| **Title** | 25% | Max 100 chars, keyword in first 3 words |
| **Synopsis** | 20% | Max 160 chars, contains keyword, unique from body |
| **Content** | 35% | First paragraph has keyword, heading hierarchy, length |
| **Hashtags** | 10% | Minimum 5 tags, relevant, contains keyword |
| **Metadata** | 10% | SEO-friendly URL, keyword in URL |

## Project Structure

```
seo-validator/
├── api/                   # 🐍 Python Flask API (Gemini AI integration)
│   ├── main.py           # Flask server with /analyze endpoint
│   ├── rules/            # Rule definitions & AI evaluator
│   └── README.md         # 📘 Detailed API documentation
│
├── ext/                   # 🔌 Chrome Extension (Manifest V3)
│   ├── popup.js/html/css # Main UI
│   ├── content.js        # Content extraction
│   ├── background.js     # Service worker
│   ├── report/           # Full report page
│   └── README.md         # 📘 Detailed extension documentation
│
├── refferences/           # Sample CMS forms & published articles
├── GETTING_STARTED.md    # 🚀 Beginner setup guide
└── PRD-CMS-Auto-validation-SEO-Guidelines.md  # Product requirements
```

## Quick Start

### Prerequisites

- **Python 3.11+** - For API server
- **Google Chrome** - For extension
- **Gemini API Key** - Get from [Google AI Studio](https://aistudio.google.com/app/api-keys)

### 1. Setup and Run API

**📘 See [api/README.md](api/README.md) for detailed API documentation**

### 2. Install Chrome Extension

**📘 See [ext/README.md](ext/README.md) for detailed extension documentation**

### 3. Usage

1. Navigate to Liputan6 CMS form or published article
2. Click extension icon
3. Review article preview
4. Click "Analyze Article"
5. Wait 20-60 seconds
6. View results and copy suggestions

## Architecture Overview

### System Flow

```
┌─────────────────┐
│  Chrome Browser │
│   (Editor opens │
│   CMS/Article)  │
└────────┬────────┘
         │
         ↓
┌────────────────────────────────────────┐
│     Chrome Extension (ext/)            │
│  ┌──────────┐  ┌──────────┐           │
│  │content.js│→ │ popup.js │           │
│  │ Extract  │  │ Show UI  │           │
│  └──────────┘  └────┬─────┘           │
│                     │                  │
│  ┌──────────────────▼─────────┐       │
│  │   background.js            │       │
│  │   (Service Worker)         │       │
│  │   - Acquire Lock           │       │
│  │   - Send to API            │       │
│  │   - Store Results          │       │
│  └──────────┬─────────────────┘       │
└─────────────┼─────────────────────────┘
              │ HTTP POST
              ↓
┌─────────────────────────────────────────┐
│     Flask API (api/)                    │
│  ┌──────────────────────────────┐      │
│  │  main.py: /analyze endpoint  │      │
│  └──────────┬───────────────────┘      │
│             │                           │
│  ┌──────────▼──────────────────────┐   │
│  │  rules/ai_evaluator.py         │   │
│  │  - Build prompt with all rules │   │
│  │  - Call Gemini 2.5 Flash      │   │
│  │  - Parse structured response   │   │
│  └──────────┬──────────────────────┘   │
└─────────────┼──────────────────────────┘
              ↓
    ┌─────────────────────┐
    │  Google Gemini AI   │
    │  (2.5 Flash Model)  │
    │  - Evaluates 15 rules│
    │  - Returns JSON     │
    └─────────────────────┘
```

### Key Design Patterns

1. **Single AI Call**: All 15 rules evaluated in one Gemini request (cost: ~$0.13/analysis)
2. **Lock Mechanism**: Prevents concurrent analyses (6-minute timeout)
3. **Structured Output**: Pydantic schemas ensure consistent AI responses
4. **Persistent Storage**: Results cached in Chrome storage
5. **Event-Driven**: Background worker handles async operations

## Content Type Detection

The AI automatically detects content type and applies appropriate word count criteria:

| Type | Indicators | Word Count | Examples |
|------|------------|------------|----------|
| **Timeless** | "Cara", "Tips", "Panduan", how-to | 800-1500 (max 2000) | Cara Investasi Bitcoin, 10 Tips Diet |
| **Trending** | "Hari Ini", "Terkini", dates, news | 200-700 (max 1000) | Kecelakaan di Jakarta Hari Ini |

## Rule Summary

**📘 See [api/README.md](api/README.md) for complete rule rule summary**

## Tech Stack

| Component | Technology |
|-----------|------------|
| **API Backend** | Python 3.11, Flask, Google Gemini 2.5 Flash |
| **Data Validation** | Pydantic 2.10 for structured output |
| **Extension** | Chrome Manifest V3, Vanilla JavaScript |
| **Storage** | Chrome Storage API (local) |
| **Deployment** | Google Cloud Functions (API), Chrome Web Store (extension) |



## Documentation

| Document | Purpose |
|----------|---------|
| **[GETTING_STARTED.md](GETTING_STARTED.md)** | Beginner-friendly setup guide |
| **[api/README.md](api/README.md)** | Complete API documentation (endpoints, rules, development) |
| **[ext/README.md](ext/README.md)** | Complete extension documentation (components, usage, debugging) |
| **[PRD-CMS-Auto-validation-SEO-Guidelines.md](PRD-CMS-Auto-validation-SEO-Guidelines.md)** | Product requirements document |
| **[api/PRD_IMPLEMENTATION.md](api/PRD_IMPLEMENTATION.md)** | Implementation notes and compliance matrix |
| **refferences/** | Sample HTML files (CMS forms & published articles) |



## Performance & Cost

### Analysis Performance

- **Average time**: 20-60 seconds per analysis
- **Timeout**: 6 minutes maximum
- **Concurrent analyses**: 1 (lock mechanism)

### Cost Estimation (Gemini 2.5 Flash)

- **Per analysis**: ~$0.13 USD
- **Monthly (1,000 analyses)**: ~$130 USD
- **Input tokens**: ~3,000 (rules + article)
- **Output tokens**: ~1,500 (analysis)

**📘 See [api/README.md#performance](api/README.md#performance) for optimization tips**
