# SEO Validator API

Flask-based REST API that uses Google Gemini 2.5 Flash to evaluate article SEO compliance based on Liputan6 editorial standards.

## Overview

This API receives article data (title, content, meta description, tags, etc.) and returns a comprehensive SEO analysis with:

- **Overall Score** (0-100)
- **Content Type Detection** (Timeless vs Trending)
- **5 Category Scores** with detailed feedback
- **15 Rule Evaluations** (8 blocking, 7 warning)
- **Actionable Suggestions** in Bahasa Indonesia

### Key Features

- 🤖 **Single AI Call**: All 15 rules evaluated in one Gemini request (cost-efficient)
- 📊 **Structured Output**: Pydantic schemas ensure consistent AI responses
- 🔒 **Blocking Rules**: Critical SEO violations prevent publication
- 🎯 **Content-Aware**: Different criteria for Timeless vs Trending content
- 🇮🇩 **Bahasa Indonesia**: All feedback in Indonesian for editors
- ⚡ **Fast Processing**: Average analysis time 20-60 seconds

## Architecture

```
api/
├── main.py                    # Flask app & endpoints
├── rules/                     # Rule evaluation system
│   ├── __init__.py           # Module exports
│   ├── rule_definitions.py   # 15 SEO rules with AI instructions
│   ├── ai_evaluator.py       # Gemini API integration & prompt builder
│   └── response_schema.py    # Pydantic schemas for structured output
├── requirements.txt           # Python dependencies
├── env.example               # Environment variables template
└── README.md                 # This file
```

## Installation

### Prerequisites

- Python 3.11 or higher
- pip (Python package manager)
- Gemini API key from [Google AI Studio](https://aistudio.google.com/app/api-keys)

### Setup Steps

```bash
# 1. Navigate to API directory
cd api

# 2. Create virtual environment
python -m venv venv

# 3. Activate virtual environment
# On macOS/Linux:
source venv/bin/activate
# On Windows:
venv\Scripts\activate

# 4. Install dependencies
pip install -r requirements.txt

# 5. Create environment file
cp env.example .env

# 6. Edit .env and add your Gemini API key
nano .env  # or use your preferred editor
```

### Environment Configuration

Edit `.env` file:

```env
# Required - Get from https://aistudio.google.com/app/api-keys
GEMINI_API_KEY=your_actual_gemini_api_key_here

# Optional - API Configuration
PORT=8080
DEBUG=True
ENVIRONMENT=development

# Optional - Security
JWT_SECRET=your_jwt_secret_here
JWT_ALGORITHM=HS256
JWT_EXPIRATION_HOURS=24

# Optional - CORS
ALLOWED_ORIGINS=http://localhost:8080,chrome-extension://*
```

## Running the API

### Development Mode

```bash
# Make sure virtual environment is activated
source venv/bin/activate  # or venv\Scripts\activate on Windows

# Run the server
python main.py

# Server will start on http://0.0.0.0:8080
```

You should see:

```
============================================================
🚀 Starting SEO Validator API Server
🌐 Host: 0.0.0.0:8080
🔍 Debug mode: True
🤖 AI Model: gemini-2.5-flash
============================================================
🔧 Initializing Gemini AI client...
✓ Gemini client initialized
🔧 Initializing AI Rule Evaluator...
✓ AI Rule Evaluator ready
📋 Loaded 15 total rules across 5 categories
```

### Production Mode

```bash
# Set production environment
export DEBUG=False
export ENVIRONMENT=production

# Use production WSGI server (e.g., Gunicorn)
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:8080 main:app
```

## API Endpoints

### 1. Health Check

**GET** `/health`

Check API status and configuration.

**Response:**
```json
{
  "status": "healthy",
  "version": "1.0.0",
  "model": "gemini-2.5-flash"
}
```

**Example:**
```bash
curl http://localhost:8080/health
```

---

### 2. Analyze Article

**POST** `/analyze`

Main endpoint for SEO analysis.

**Request Body:**
```json
{
  "url": "https://example.com/article",
  "title": "Bukan Lagi Spekulasi, Institusi Gunakan Bitcoin",
  "content": "Full article content...",
  "metaDescription": "Dengan pasokan tetap...",
  "headings": [
    {"level": "h1", "text": "Title"},
    {"level": "h2", "text": "Section 1"},
    {"level": "h3", "text": "Subsection"}
  ],
  "images": [
    {"src": "image.jpg", "alt": "Alt text"}
  ],
  "tags": ["Bitcoin", "Kripto", "Investasi"],
  "primary_keyword": "Bitcoin"
}
```

**Response:** (200 OK)
```json
{
  "success": true,
  "url": "https://example.com/article",
  "overall_score": 75,
  "content_type": "Timeless",
  "summary": "Artikel ini memiliki struktur SEO yang baik...",
  "categories": {
    "title": {
      "score": 85,
      "status": "Excellent",
      "issues": ["Judul terlalu panjang"],
      "instructions": ["Persingkat judul menjadi 50-70 karakter"],
      "examples": ["Bitcoin Kini Jadi Pilihan Institusi (45 karakter)"],
      "rule_details": [
        {
          "rule_id": "title_length_prd",
          "score": 90,
          "passed": true,
          "severity": "success",
          "issues": [],
          "instructions": [],
          "examples": [],
          "reasoning": "Judul memiliki panjang optimal 65 karakter"
        }
      ]
    },
    "synopsis": { /* ... */ },
    "content": { /* ... */ },
    "hashtags": { /* ... */ },
    "metadata": { /* ... */ }
  },
  "quick_wins": [
    "Tambahkan 2 tag lagi untuk mencapai minimum 5 tag",
    "Pindahkan keyword 'Bitcoin' ke 3 kata pertama di judul",
    "Persingkat meta description menjadi maksimal 160 karakter"
  ]
}
```

**Error Response:** (400/500)
```json
{
  "error": "Judul atau konten artikel tidak ditemukan",
  "success": false
}
```

**Example:**
```bash
curl -X POST http://localhost:8080/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Article",
    "content": "Article content...",
    "metaDescription": "Description",
    "tags": ["tag1", "tag2"],
    "primary_keyword": "test"
  }'
```

---

### 3. Get All Rules

**GET** `/rules`

Retrieve all registered SEO rules with their metadata.

**Response:**
```json
{
  "title": [
    {
      "id": "title_length_prd",
      "name": "Title Length (PRD)",
      "description": "Title must be maximum 100 characters",
      "weight": 0.5,
      "importance": "critical",
      "enabled": true,
      "check_type": "length",
      "criteria": {
        "max": 100,
        "optimal_min": 50,
        "optimal_max": 70
      }
    }
  ],
  "synopsis": [ /* ... */ ],
  "content": [ /* ... */ ],
  "hashtags": [ /* ... */ ],
  "metadata": [ /* ... */ ]
}
```

**Example:**
```bash
curl http://localhost:8080/rules
```

---

### 4. Authentication (Demo)

**POST** `/auth/login`

Demo authentication endpoint (not yet implemented).

**Request:**
```json
{
  "email": "demo@example.com",
  "password": "demo"
}
```

**Response:**
```json
{
  "token": "demo_token",
  "message": "Authentication to be implemented"
}
```

## SEO Rules Reference

### Rule Categories & Weights

| Category | Weight | Focus Area |
|----------|--------|------------|
| Title | 25% | Title optimization |
| Synopsis | 20% | Meta description |
| Content | 35% | Body content quality |
| Hashtags | 10% | Tag relevance |
| Metadata | 10% | URL & technical SEO |

### All 15 Rules

#### 🔴 Blocking Rules (8 rules - Prevent Publish)

| Rule ID | Category | Description | Criteria |
|---------|----------|-------------|----------|
| `title_length_prd` | Title | Max 100 characters | Optimal: 50-70 chars |
| `title_keyword_first3_prd` | Title | Keyword in first 3 words | Must appear in words 1-3 |
| `synopsis_length_prd` | Synopsis | Max 160 characters | Optimal: 120-160 chars |
| `synopsis_keyword_prd` | Synopsis | Contains keyword | Must include primary keyword |
| `synopsis_uniqueness_prd` | Synopsis | Unique from body | No exact paragraph match |
| `content_p1_keyword_prd` | Content | First paragraph keyword | P1 must contain keyword |
| `content_heading_hierarchy_prd` | Content | H1-H6 hierarchy | Chronological order |
| `hashtags_minimum_prd` | Hashtags | Minimum 5 tags | At least 5 tags required |

#### ⚠️ Warning Rules (7 rules - Can Publish)

| Rule ID | Category | Description | Criteria |
|---------|----------|-------------|----------|
| `content_length_adaptive_prd` | Content | Adaptive word count | Timeless: 800-1500, Trending: 200-700 |
| `content_readability` | Content | Content readability | Clear structure, varied sentences |
| `hashtags_relevance` | Hashtags | Tag relevance | Tags match article topic |
| `hashtags_keyword` | Hashtags | Keyword in tags | Primary keyword present in tags |
| `metadata_url_friendly` | Metadata | SEO-friendly URL | Lowercase, hyphens, no special chars |
| `metadata_url_keyword` | Metadata | Keyword in URL | URL contains primary keyword |

### Content Type Detection

The AI automatically detects content type to apply appropriate word count criteria:

**Timeless (Evergreen Content)**:
- **Indicators**: "Cara", "Tips", "Panduan", how-to format, instructional
- **Word Count**: 800-1500 optimal (max 2000)
- **Examples**: 
  - "Cara Investasi Bitcoin untuk Pemula"
  - "10 Tips Menurunkan Berat Badan"
  - "Panduan Lengkap SEO untuk Website"

**Trending (News/Current Events)**:
- **Indicators**: "Hari Ini", "Terkini", "Update", dates, breaking news
- **Word Count**: 200-700 optimal (max 1000)
- **Examples**:
  - "Kecelakaan di Jakarta Hari Ini"
  - "Hasil Pemilu 2025 Terbaru"
  - "Update Gempa Terkini"

## How It Works

### 1. Request Flow

```
Chrome Extension → POST /analyze → Flask Handler
                                         ↓
                                   Validate Input
                                         ↓
                                   AIRuleEvaluator
                                         ↓
                                   Build Prompt
                                         ↓
                               Gemini 2.5 Flash API
                                         ↓
                              Structured JSON Response
                                         ↓
                                Format & Return
```

### 2. AI Evaluation Process

**Single Prompt Includes:**
1. All article data (title, content, meta, tags, etc.)
2. Content type detection instructions
3. All 15 rule definitions with criteria
4. Scoring guidelines
5. Response format schema (Pydantic)

**AI Evaluates:**
- Each rule individually (score, passed, issues, suggestions, reasoning)
- Category aggregates (weighted scores, status, combined issues/suggestions)
- Overall score (category-weighted average)
- Content type classification
- Quick wins (top 3 improvements)

**Response Formatting:**
- Pydantic schema validation ensures structure
- All text in Bahasa Indonesia
- Copyable examples with character counts
- Separated instructions vs examples

### 3. Rule Evaluation Logic

Each rule evaluation includes:

```python
{
  "rule_id": "title_length_prd",
  "score": 0-100,           # Numeric score
  "passed": true/false,     # Pass/fail status
  "severity": "error|warning|success",
  "issues": [],             # Problems found
  "instructions": [],       # How to fix (narrative)
  "examples": [],           # Ready-to-use alternatives
  "reasoning": "..."        # AI's explanation
}
```

**Severity Mapping:**
- `"error"` → Blocking (prevents publish)
- `"warning"` → Non-blocking (can publish)
- `"success"` → Rule passed

## Response Schema Details

### Category Status Values

| Status | Score Range | Meaning |
|--------|-------------|---------|
| `"Excellent"` | 80-100 | Exceptional SEO quality |
| `"Good"` | 60-79 | Solid SEO, minor improvements |
| `"Fair"` | 40-59 | Needs improvement |
| `"Poor"` | 0-39 | Major issues, requires fixes |

### Suggestions Format

**Instructions** (narrative guidance):
```json
"instructions": [
  "Persingkat judul menjadi 50-70 karakter untuk SEO optimal",
  "Pastikan keyword muncul di 3 kata pertama"
]
```

**Examples** (copyable alternatives):
```json
"examples": [
  "Bitcoin Kini Jadi Pilihan Institusi untuk Lindung Nilai (52 karakter)",
  "Bitcoin: Strategi Lindung Nilai Institusi Keuangan Global (58 karakter)"
]
```

For tags:
```json
"examples": [
  "Bitcoin, Kripto, Investasi, Keuangan, Aset Digital, Institusi, Lindung Nilai"
]
```

## Development

### Adding New Rules

1. Edit `rules/rule_definitions.py`:

```python
from rules.rule_definitions import RuleDefinition, CONTENT_RULES

CONTENT_RULES.append(
    RuleDefinition(
        id="my_new_rule",
        name="My New Rule",
        category="content",  # title|synopsis|content|hashtags|metadata
        description="Brief description",
        weight=0.2,          # Weight within category (sum to ~1.0)
        enabled=True,
        check_type="custom",
        criteria={
            "threshold": 80,
            "min_count": 3
        },
        importance="high",   # critical|high|medium
        ai_instructions="""
        Detailed instructions for AI on:
        - What to check
        - How to score (0-100 scale)
        - When to use severity="error" vs "warning"
        - What suggestions to provide
        - Format for examples
        """
    )
)
```

2. Update category weights if needed in `CATEGORY_WEIGHTS`

3. Test with sample article

### Modifying AI Behavior

Edit `rules/ai_evaluator.py`:

**Prompt Template** (`_build_batch_prompt`):
- Modify content type detection logic
- Adjust scoring guidance
- Change response format instructions

**Response Formatting** (`_format_response`):
- Customize output structure
- Add computed fields
- Filter/transform data

### Testing

```bash
# Run API in one terminal
python main.py

# Test with curl in another terminal
curl -X POST http://localhost:8080/analyze \
  -H "Content-Type: application/json" \
  -d @test_article.json

# Or use Python requests
python test_api.py
```

**Sample Test Script** (`test_api.py`):

```python
import requests
import json

url = "http://localhost:8080/analyze"

article = {
    "title": "Bukan Lagi Spekulasi, Institusi Gunakan Bitcoin",
    "content": "Bitcoin kini menjadi pilihan...",
    "metaDescription": "Dengan pasokan tetap...",
    "tags": ["Bitcoin", "Kripto", "Investasi", "Keuangan", "Mata Uang"],
    "primary_keyword": "Bitcoin"
}

response = requests.post(url, json=article)
result = response.json()

print(f"Overall Score: {result['overall_score']}")
print(f"Content Type: {result['content_type']}")
print(f"Summary: {result['summary']}")
```

## Troubleshooting

### Common Issues

**1. API won't start**
```bash
# Check Python version
python --version  # Must be 3.11+

# Check if port is in use
lsof -i :8080  # macOS/Linux
netstat -ano | findstr :8080  # Windows

# Verify dependencies
pip list | grep -E "flask|google-genai|pydantic"
```

**2. Gemini API errors**
```bash
# Verify API key is set
echo $GEMINI_API_KEY  # Should not be empty

# Test API key manually
curl -H "x-goog-api-key: YOUR_KEY" \
  https://generativelanguage.googleapis.com/v1beta/models
```

**3. Slow response times**
- Normal: 20-60 seconds for analysis
- If > 2 minutes: Check internet connection
- If timeout: Increase timeout in `ai_evaluator.py`

**4. Incorrect analysis**
- Review article data sent to API
- Check AI prompt in `ai_evaluator.py`
- Verify rule definitions match PRD
- Test with simpler article first

### Debug Mode

Enable detailed logging:

```python
# In main.py
logging.basicConfig(
    level=logging.DEBUG,  # Change to DEBUG
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
```

View logs:
```bash
python main.py 2>&1 | tee api.log
```

## Deployment

### Google Cloud Functions

```bash
# Install gcloud CLI
# https://cloud.google.com/sdk/docs/install

# Authenticate
gcloud auth login

# Set project
gcloud config set project YOUR_PROJECT_ID

# Deploy function
gcloud functions deploy seo-validator \
  --runtime python311 \
  --trigger-http \
  --allow-unauthenticated \
  --entry-point main \
  --set-env-vars GEMINI_API_KEY=your_key \
  --memory 512MB \
  --timeout 540s \
  --region asia-southeast2

# Get function URL
gcloud functions describe seo-validator
```

### Docker Deployment

Create `Dockerfile`:

```dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8080

CMD ["python", "main.py"]
```

Build and run:
```bash
docker build -t seo-validator-api .
docker run -p 8080:8080 -e GEMINI_API_KEY=your_key seo-validator-api
```

## Performance

### Typical Response Times

- Health check: < 100ms
- Get rules: < 50ms
- Analyze article: 20-60 seconds (depends on Gemini API)

### Cost Estimation

**Gemini 2.5 Flash Pricing** (as of 2025):
- Input: ~$0.000015 per 1K tokens
- Output: ~$0.00006 per 1K tokens

**Per Analysis**:
- Average input: ~3,000 tokens (rules + article)
- Average output: ~1,500 tokens (analysis)
- Cost per analysis: ~$0.13 USD

**Monthly estimate** (1000 analyses):
- Cost: ~$130 USD/month

### Optimization Tips

1. **Reduce prompt size**: Remove verbose instructions
2. **Cache rules**: Don't rebuild rule text every request
3. **Batch requests**: If analyzing multiple articles
4. **Use Gemini Flash**: Already optimized for cost/speed

## API Reference Summary

| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/health` | GET | No | Health check |
| `/analyze` | POST | No* | Analyze article |
| `/rules` | GET | No | Get all rules |
| `/auth/login` | POST | No | Login (demo) |

\* Authentication planned for production

## Support & Resources

- **PRD Document**: `../PRD-CMS-Auto-validation-SEO-Guidelines.md`
- **Implementation Notes**: `PRD_IMPLEMENTATION.md`
- **Gemini Documentation**: https://ai.google.dev/docs
- **Flask Documentation**: https://flask.palletsprojects.com/