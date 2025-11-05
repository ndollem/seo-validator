"""
AI-powered rule evaluator using Gemini - SINGLE REQUEST
Evaluates all rules in one API call for cost efficiency
Updated for PRD-aligned rules with content type detection
"""
from typing import Dict, Any, List
import logging
import time
from google import genai
from .rule_definitions import ALL_RULES, CATEGORY_WEIGHTS
from .response_schema import SEOAnalysisResult

# Configure logger
logger = logging.getLogger(__name__)


class AIRuleEvaluator:
    """Evaluates ALL rules in a single AI request"""
    
    def __init__(self, client: genai.Client):
        self.client = client
    
    def evaluate_all(self, article_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Evaluate ALL rules in a SINGLE AI call
        
        Args:
            article_data: Dictionary containing article information
            
        Returns:
            Dictionary with complete analysis results
        """
        start_time = time.time()
        
        logger.info("="*60)
        logger.info("Starting AI evaluation")
        logger.info(f"Article: {article_data.get('title', 'No title')[:50]}...")
        logger.info(f"Content length: {len(article_data.get('content', ''))} chars")
        logger.info(f"Tags: {len(article_data.get('tags', []))} tags")
        
        # Build comprehensive prompt with all rules
        logger.info("Building comprehensive prompt with all rules...")
        prompt_start = time.time()
        prompt = self._build_batch_prompt(article_data)
        prompt_time = time.time() - prompt_start
        logger.info(f"✓ Prompt built in {prompt_time:.2f}s (length: {len(prompt)} chars)")
        
        # Single AI call evaluates everything
        logger.info("Sending request to Gemini AI...")
        logger.info("⏳ Waiting for AI response (this may take 10-60 seconds)...")
        ai_start = time.time()
        
        response = self.client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt,
            config={
                'response_mime_type': 'application/json',
                'response_schema': SEOAnalysisResult,
                'temperature': 0.3,
            }
        )
        
        ai_time = time.time() - ai_start
        logger.info(f"✓ AI response received in {ai_time:.2f}s")
        
        # Parse structured response
        logger.info("Parsing AI response...")
        parse_start = time.time()
        result: SEOAnalysisResult = response.parsed
        parse_time = time.time() - parse_start
        logger.info(f"✓ Response parsed in {parse_time:.2f}s")
        logger.info(f"Overall score: {result.overall_score}")
        logger.info(f"Content type: {result.content_type}")
        
        # Transform to API response format
        logger.info("Formatting response...")
        format_start = time.time()
        formatted = self._format_response(result, article_data)
        format_time = time.time() - format_start
        logger.info(f"✓ Response formatted in {format_time:.2f}s")
        
        total_time = time.time() - start_time
        logger.info(f"✅ Total evaluation completed in {total_time:.2f}s")
        logger.info("="*60)
        
        return formatted
    
    def _build_batch_prompt(self, article_data: Dict[str, Any]) -> str:
        """
        Build a single comprehensive prompt that includes ALL rules
        """
        title = article_data.get('title', '')
        content = article_data.get('content', '')
        synopsis = article_data.get('metaDescription', '')
        headings = article_data.get('headings', [])
        tags = article_data.get('tags', [])
        primary_keyword = article_data.get('primary_keyword', '')
        url = article_data.get('url', '')
        word_count = len(content.split())
        
        # Build rules section
        rules_text = self._format_rules_for_prompt()
        
        # Format tags for display
        tags_display = ', '.join(tags) if tags else 'No tags provided'
        
        prompt = f"""
You are an expert SEO analyst evaluating content for Liputan6, a major Indonesian news publication. 
Evaluate this article against ALL the SEO rules provided below based on the PRD (Product Requirements Document).

CRITICAL: Provide ALL responses (issues, suggestions, reasoning, summary) in Bahasa Indonesia. Use clear, professional Indonesian language that editors can easily understand.

=== ARTICLE DATA ===
Title: {title}
Title Length: {len(title)} characters

Synopsis/Meta Description: {synopsis}
Synopsis Length: {len(synopsis)} characters

Tags/Hashtags: {tags_display}
Tag Count: {len(tags)}
Primary Keyword: {primary_keyword or 'Not specified'}

URL: {url}

Content Length: {word_count} words
Headings Structure: {self._format_headings(headings)}

First Paragraph:
{self._get_first_paragraph(content)}

Full Content Preview (first 1500 chars):
{content[:1500]}{"..." if len(content) > 1500 else ""}

=== CONTENT TYPE DETECTION ===
Before evaluating, determine if this article is:

1. TIMELESS (Evergreen Content):
   - How-to guides, tips, tutorials, educational content
   - Information that remains relevant over time
   - Examples: "Cara Investasi Bitcoin", "10 Tips Menurunkan Berat Badan", "Panduan Lengkap SEO"
   - Characteristics: Instructional, educational, time-independent
   - Word count criteria: 800-1500 words (optimal), max 2000 (WARNING if outside range)

2. TRENDING (News/Current Events):
   - Breaking news, current events, accidents, time-sensitive topics
   - Information tied to specific dates or events
   - Examples: "Kecelakaan di Jakarta Hari Ini", "Hasil Pemilu 2025", "Update Gempa Terkini"
   - Characteristics: News-based, time-dependent, current events
   - Word count criteria: 200-700 words (optimal), max 1000 (WARNING if outside range)

Return content_type as either "Timeless" or "Trending" in your response.

=== SEO RULES TO EVALUATE ===
{rules_text}

=== YOUR TASK ===

STEP 1: Evaluate EACH rule individually
For each rule:
1. Assign a score (0-100):
   - 90-100: Excellent
   - 70-89: Good
   - 50-69: Fair
   - 0-49: Poor
2. Determine if passed (true/false)
3. List specific issues (if any) - IN BAHASA INDONESIA
4. Provide suggestions in TWO SEPARATE arrays - IN BAHASA INDONESIA:
   
   a) "instructions" array: Narrative explanations, advice, context
      - Brief explanations of what needs to be fixed
      - Why it's important
      - General guidance (e.g., "Pindahkan keyword ke awal judul")
      - Structural advice (e.g., "Pastikan ada H2 sebelum H3")
      - Best practices (e.g., "Gunakan kalimat aktif")
      - NOT directly copyable text
      
   b) "examples" array: Ready-to-use alternatives that can be DIRECTLY COPIED AND PASTED
      - For titles/meta: COMPLETE alternative text with "(XX karakter)"
        Example: "Bitcoin Kini Jadi Pilihan Institusi (45 karakter)"
      - For tags: Comma-separated tag list ready to paste into CMS tag field
        Example: "Bitcoin, Kripto, Investasi, Keuangan, Aset Digital"
      - For content paragraphs: COMPLETE rewritten paragraph text (if paragraph needs rewriting)
      - DO NOT include structural explanations like "Struktur heading: H1 > H2 > H3"
      - DO NOT include procedural guidance like "Ubah H4 menjadi H3"
      - ONLY actual content text that editors can copy and paste into their CMS fields
      
5. Set severity based on rule importance:
   - "error": BLOCKING issues (article cannot be published)
   - "warning": Non-blocking issues (article can be published but needs improvement)
   - "success": Rule passed
6. Provide brief reasoning - IN BAHASA INDONESIA

IMPORTANT: Always provide both "instructions" and "examples" arrays (can be empty if not applicable).
Never put copyable examples in the instructions array.

STEP 2: Calculate category-level aggregates
For EACH of the 5 categories (title, synopsis, content, hashtags, metadata):
1. Calculate category score as weighted average of rule scores
2. Set status based on category score:
   - 80-100: "Excellent"
   - 60-79: "Good"
   - 40-59: "Fair"
   - 0-39: "Poor"
3. Aggregate issues from all rules (top 3-5 most important)
4. Aggregate category-level suggestions in TWO arrays:
   - "instructions": Combined narrative explanations from all rules (top 3-5)
   - "examples": Combined copyable examples from all rules (top 3-5)
5. Include detailed rule_details array with all individual rule evaluations

STEP 3: Calculate overall metrics
1. Calculate overall_score using category weights:
   - title: {CATEGORY_WEIGHTS['title'] * 100}%
   - synopsis: {CATEGORY_WEIGHTS['synopsis'] * 100}%
   - content: {CATEGORY_WEIGHTS['content'] * 100}%
   - hashtags: {CATEGORY_WEIGHTS['hashtags'] * 100}%
   - metadata: {CATEGORY_WEIGHTS['metadata'] * 100}%

2. Write a brief summary (2-3 sentences) in Bahasa Indonesia explaining:
   - Overall article quality
   - Main strengths
   - Key areas for improvement

3. Identify top 3 quick_wins (highest impact, easiest to fix) in Bahasa Indonesia

IMPORTANT REMINDERS:
- Use EXACT status labels: "Excellent", "Good", "Fair", or "Poor" (not "success", "warning", "error")
- Be strict with BLOCKING rules (marked as "critical" importance) - these prevent publication
- Be specific and actionable in all suggestions
- Write ALL text in clear, professional Bahasa Indonesia
- For content_length_adaptive_prd rule, explicitly state the detected content type in your reasoning
"""
        return prompt
    
    def _format_rules_for_prompt(self) -> str:
        """Format all rules into a readable prompt section organized by category"""
        rules_by_category = {
            'title': [],
            'synopsis': [],
            'content': [],
            'hashtags': [],
            'metadata': []
        }
        
        # Group rules by category
        for rule in ALL_RULES:
            if rule.enabled:
                rules_by_category[rule.category].append(rule)
        
        rules_text = ""
        
        # Format each category
        for category, rules in rules_by_category.items():
            if not rules:
                continue
                
            rules_text += f"\n{'='*60}\n"
            rules_text += f"CATEGORY: {category.upper()}\n"
            rules_text += f"{'='*60}\n"
            
            for rule in rules:
                rules_text += f"""
Rule ID: {rule.id}
Name: {rule.name}
Description: {rule.description}
Weight in Category: {rule.weight}
Importance: {rule.importance}
Check Type: {rule.check_type}
Criteria: {rule.criteria}

AI Instructions:
{rule.ai_instructions.strip()}

---
"""
        
        return rules_text
    
    def _format_headings(self, headings: List[Dict]) -> str:
        """Format headings for prompt"""
        if not headings:
            return "No headings found"
        
        heading_list = []
        for h in headings[:15]:  # First 15 headings
            level = h.get('level', 'h2')
            text = h.get('text', '')
            heading_list.append(f"  {level.upper()}: {text}")
        
        return "\n".join(heading_list) if heading_list else "No headings found"
    
    def _get_first_paragraph(self, content: str) -> str:
        """Extract first paragraph"""
        if not content:
            return "No content available"
            
        # Try to split by double newlines first
        paragraphs = content.split('\n\n')
        if len(paragraphs) > 1 and paragraphs[0].strip():
            return paragraphs[0].strip()[:500]
        
        # Otherwise split by single newlines
        paragraphs = content.split('\n')
        if paragraphs:
            return paragraphs[0].strip()[:500]
        
        return content[:500]
    
    def _format_response(
        self, 
        result: SEOAnalysisResult, 
        article_data: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Format AI result into API response matching expected structure"""
        
        def format_category(cat_eval):
            """Helper to format a single category"""
            return {
                'score': cat_eval.score,
                'status': cat_eval.status,
                'issues': cat_eval.issues,
                'instructions': cat_eval.instructions,
                'examples': cat_eval.examples,
                'rule_details': [
                    {
                        'rule_id': r.rule_id,
                        'score': r.score,
                        'passed': r.passed,
                        'severity': r.severity,
                        'issues': r.issues,
                        'instructions': r.instructions,
                        'examples': r.examples,
                        'reasoning': r.reasoning
                    }
                    for r in cat_eval.rule_details
                ]
            }
        
        return {
            'success': True,
            'url': article_data.get('url', ''),
            'overall_score': result.overall_score,
            'content_type': result.content_type,
            'summary': result.summary,
            'categories': {
                'title': format_category(result.title),
                'synopsis': format_category(result.synopsis),
                'content': format_category(result.content),
                'hashtags': format_category(result.hashtags),
                'metadata': format_category(result.metadata)
            },
            'quick_wins': result.quick_wins
        }
