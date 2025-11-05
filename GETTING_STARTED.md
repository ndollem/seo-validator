# Getting Started

Simple guide to run the SEO Article Validator.

## Prerequisites

- Python 3.11+
- Google Chrome
- Gemini API key from https://aistudio.google.com/app/api-keys

## Step 1: Setup API

```bash
# Go to api folder
cd api

# Create virtual environment
python -m venv venv

# Activate it
source venv/bin/activate  # Mac/Linux
# or
venv\Scripts\activate  # Windows

# Install dependencies
pip install -r requirements.txt

# Create .env file
cp env.example .env

# Edit .env and add your GEMINI_API_KEY
# (The one you already created)
```

## Step 2: Run API

```bash
# Make sure you're in api folder with venv activated
python main.py

# You should see:
# * Running on http://0.0.0.0:8080
```

## Step 3: Load Extension

1. Open Chrome
2. Go to `chrome://extensions/`
3. Enable "Developer mode" (toggle top-right)
4. Click "Load unpacked"
5. Select the `ext` folder

## Step 4: Test It

1. Go to any article page (try Medium, dev.to, etc.)
2. Click the extension icon in Chrome toolbar
3. It will analyze the article and show results

## Troubleshooting

**API won't start?**
- Check Python version: `python --version` (must be 3.11+)
- Make sure GEMINI_API_KEY is in .env file
- Check if port 8080 is available

**Extension not working?**
- Check Chrome DevTools console (F12)
- Make sure API is running on port 8080
- Check if article was detected on the page

**CORS errors?**
- API should allow chrome-extension:// origins by default
- Check ALLOWED_ORIGINS in .env

## What's Next?

The current setup uses an **AI-powered rule system**:
- All SEO rules in `api/rules/rule_definitions.py`
- Single AI call evaluates all rules (cost-efficient!)
- Easy to add new rules - just edit the definition file

### Adding New Rules

Edit `api/rules/rule_definitions.py` and add a new `RuleDefinition`:

```python
CONTENT_RULES.append(
    RuleDefinition(
        id="your_rule_id",
        name="Rule Name",
        category="content",
        description="What this checks",
        weight=0.2,
        check_type="check_type",
        criteria={"key": "value"},
        importance="high",
        ai_instructions="Tell AI what to check..."
    )
)
```

See `api/RULES_GUIDE.md` for complete documentation.

**Keep it simple and expand as you go!** 🚀

