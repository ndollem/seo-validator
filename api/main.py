"""
SEO Article Validator API
AI-powered rule-based SEO analysis with Gemini 2.5 Flash
"""
import os
import logging
from google import genai
from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
from rules import AIRuleEvaluator, ALL_RULES

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    datefmt='%Y-%m-%d %H:%M:%S'
)
logger = logging.getLogger(__name__)

# Initialize Flask app
app = Flask(__name__)

# Configure CORS
CORS(app, resources={
    r"/*": {
        "origins": os.getenv('ALLOWED_ORIGINS', '*').split(','),
        "methods": ["GET", "POST", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"]
    }
})

# Initialize Gemini client with API key
logger.info("🔧 Initializing Gemini AI client...")
client = genai.Client(api_key=os.getenv('GEMINI_API_KEY'))
logger.info("✓ Gemini client initialized")

# Initialize AI Rule Evaluator
logger.info("🔧 Initializing AI Rule Evaluator...")
ai_evaluator = AIRuleEvaluator(client)
logger.info("✓ AI Rule Evaluator ready")

# Log loaded rules
total_rules = len(ALL_RULES)
logger.info(f"📋 Loaded {total_rules} total rules across 5 categories")


@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'version': '1.0.0',
        'model': 'gemini-2.5-flash'
    }), 200


@app.route('/analyze', methods=['POST'])
def analyze():
    """Analyze article for SEO using AI-powered rules - SINGLE AI CALL"""
    try:
        data = request.get_json()
        
        logger.info("="*60)
        logger.info("📥 Received analyze request")
        logger.info(f"Title: {data.get('title', 'N/A')[:100]}...")
        logger.info(f"Content: {data.get('content')}")
        logger.info(f"Content length: {len(data.get('content', ''))} chars")
        logger.info(f"Meta description length: {len(data.get('metaDescription', ''))} chars")
        logger.info(f"Tags: {len(data.get('tags', []))} tags")
        logger.info(f"Primary keyword: {data.get('primary_keyword', 'N/A')}")
        
        if not data or 'title' not in data or 'content' not in data:
            logger.warning("⚠️ Missing required fields (title or content)")
            return jsonify({'error': 'Judul atau konten artikel tidak ditemukan'}), 400
        
        # Single AI call evaluates ALL rules
        logger.info("🤖 Starting AI evaluation...")
        result = ai_evaluator.evaluate_all(data)
        
        logger.info(f"✅ Analysis completed successfully")
        logger.info(f"📊 Overall Score: {result.get('overall_score', 'N/A')}")
        logger.info(f"📝 Summary: {result.get('summary', 'N/A')[:100]}...")
        logger.info("="*60)
        print(result)
        logger.info("="*60)
        
        return jsonify(result), 200
        
    except Exception as e:
        logger.error(f"❌ Error during analysis: {str(e)}", exc_info=True)
        return jsonify({
            'error': f'Terjadi kesalahan saat menganalisis artikel: {str(e)}',
            'success': False
        }), 500


@app.route('/rules', methods=['GET'])
def get_rules():
    """Get all registered rules"""
    rules_info = {}
    for category, rules in ALL_RULES.items():
        rules_info[category] = [
            {
                'id': r.id,
                'name': r.name,
                'description': r.description,
                'weight': r.weight,
                'importance': r.importance,
                'enabled': r.enabled,
                'check_type': r.check_type,
                'criteria': r.criteria
            }
            for r in rules
        ]
    return jsonify(rules_info), 200


@app.route('/auth/login', methods=['POST'])
def login():
    """Simple login endpoint (to be implemented)"""
    data = request.get_json()
    print(f"Login payload: {data}")
    
    # TODO: Implement proper authentication
    return jsonify({
        'token': 'demo_token',
        'message': 'Authentication to be implemented'
    }), 200


# Entry point for Google Cloud Functions
def main(request):
    """Cloud Function entry point"""
    with app.request_context(request.environ):
        return app.full_dispatch_request()


# For local development
if __name__ == '__main__':
    port = int(os.getenv('PORT', 8080))
    debug = os.getenv('DEBUG', 'False').lower() == 'true'
    
    logger.info("="*60)
    logger.info("🚀 Starting SEO Validator API Server")
    logger.info(f"🌐 Host: 0.0.0.0:{port}")
    logger.info(f"🔍 Debug mode: {debug}")
    logger.info(f"🤖 AI Model: gemini-2.5-flash")
    logger.info("="*60)
    
    app.run(host='0.0.0.0', port=port, debug=debug)

