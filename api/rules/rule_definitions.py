"""
Rule definitions - metadata about what to check
AI will evaluate ALL rules in a single request
Based on PRD-CMS-Auto-validation-SEO-Guidelines.md
"""
from typing import Dict, Any, List
from pydantic import BaseModel


class RuleDefinition(BaseModel):
    """Metadata for a rule that AI will evaluate"""
    id: str
    name: str
    category: str
    description: str
    weight: float
    enabled: bool = True
    check_type: str
    criteria: Dict[str, Any]
    importance: str
    ai_instructions: str


# ========== TITLE RULES (Judul) ==========
# PRD Section 4.2: Title
TITLE_RULES = [
    RuleDefinition(
        id="title_length_prd",
        name="Title Length (PRD)",
        category="title",
        description="Title must be maximum 100 characters (PRD Requirement)",
        weight=0.5,
        check_type="length",
        criteria={
            "max": 100,
            "optimal_min": 50,
            "optimal_max": 70
        },
        importance="critical",
        ai_instructions="""
        PRD REQUIREMENT (BLOCKING): Title must be maximum 100 characters.
        
        Check the title length:
        - If > 100 characters: BLOCKING ERROR (severity="error", passed=false)
        - If 50-70 characters: Optimal (severity="success", passed=true, score=90-100)
        - If < 50 or 70-100: Acceptable but not optimal (severity="warning", score=60-80)
        
        In suggestions:
        1. FIRST item: Brief explanation (if needed) WITHOUT character count
        2. THEN: 2-3 ready-to-use examples, each with "(XX karakter)" at the end
        
        Example format:
        "Persingkat judul menjadi 50-70 karakter untuk SEO optimal."
        "Bitcoin Kini Jadi Pilihan Institusi untuk Lindung Nilai (52 karakter)"
        "Bitcoin: Strategi Lindung Nilai Institusi Keuangan Global (58 karakter)"
        
        OR use "Contoh:" separator:
        "Gunakan kata kunci di awal judul. Contoh:"
        "Bitcoin Kini Jadi Pilihan Institusi untuk Lindung Nilai (52 karakter)"
        
        Each copyable example must be:
        - Complete, grammatically correct sentence in Bahasa Indonesia
        - Optimized length (50-70 chars if too short, <100 if too long)
        - Include primary keyword appropriately
        - Directly copyable to CMS without editing
        - End with character count: (XX karakter)
        """
    ),
    
    RuleDefinition(
        id="title_keyword_first3_prd",
        name="Keyword in First 3 Words (PRD)",
        category="title",
        description="Primary keyword must appear in first 3 words of title",
        weight=0.5,
        check_type="keyword_placement",
        criteria={
            "position": "first_3_words",
            "required": True
        },
        importance="critical",
        ai_instructions="""
        PRD REQUIREMENT (BLOCKING): Primary keyword must appear in the first 3 words of the title.
        
        Steps:
        1. Split title into words
        2. Check if primary_keyword appears in words 1-3
        3. If NOT found: BLOCKING ERROR (severity="error", passed=false, score=0-30)
        4. If found: SUCCESS (severity="success", passed=true, score=90-100)
        
        In suggestions:
        1. FIRST item: Brief explanation about the issue WITHOUT character count
        2. THEN: 2-3 ready-to-use title examples with keyword in first 3 words, each with "(XX karakter)"
        
        Example format:
        "Pindahkan kata kunci ke awal judul agar muncul dalam 3 kata pertama."
        "Bitcoin Kini Jadi Pilihan Institusi untuk Lindung Nilai (52 karakter)"
        "Bitcoin: Strategi Lindung Nilai Terbaik untuk Institusi (55 karakter)"
        
        Each copyable example must:
        - Start with primary keyword in the first 3 words
        - Be 50-70 characters (optimal length)
        - Be grammatically correct in Bahasa Indonesia
        - Be directly copyable to CMS
        - End with: (XX karakter)
        """
    )
]


# ========== SYNOPSIS RULES (Deskripsi/Meta Description) ==========
# PRD Section 4.2: Meta Desc
SYNOPSIS_RULES = [
    RuleDefinition(
        id="synopsis_length_prd",
        name="Synopsis Length (PRD)",
        category="synopsis",
        description="Meta description must be maximum 160 characters (PRD Requirement)",
        weight=0.3,
        check_type="length",
        criteria={
            "max": 160,
            "min": 120,
            "optimal": 155
        },
        importance="critical",
        ai_instructions="""
        PRD REQUIREMENT (BLOCKING): Meta description must be maximum 160 characters.
        
        Check synopsis/meta description length:
        - If > 160 characters: BLOCKING ERROR (severity="error", passed=false)
        - If 120-160 characters: Good (severity="success", passed=true, score=80-100)
        - If < 120 characters: Too short (severity="warning", score=50-70)
        
        In suggestions:
        1. FIRST item: Brief explanation (if needed) WITHOUT character count
        2. THEN: 2-3 ready-to-use meta description examples with "(XXX karakter)"
        
        Example format:
        "Perluas meta description ke 120-160 karakter dengan menambahkan detail dan CTA."
        "Bitcoin kini menjadi pilihan institusi besar sebagai aset lindung nilai. Simak analisis lengkap adopsi Bitcoin oleh lembaga keuangan global. (145 karakter)"
        "Institusi keuangan global kini beralih ke Bitcoin sebagai strategi lindung nilai. Ketahui mengapa dan bagaimana penerapannya di sini. (138 karakter)"
        
        Each copyable example must be:
        - 120-160 characters (optimal range)
        - Include primary keyword naturally
        - Have CTA (Simak, Ketahui, Pelajari, Baca)
        - Be directly copyable to CMS
        - End with: (XXX karakter)
        """
    ),
    
    RuleDefinition(
        id="synopsis_keyword_prd",
        name="Synopsis Contains Keyword (PRD)",
        category="synopsis",
        description="Meta description must contain primary keyword (PRD Requirement)",
        weight=0.4,
        check_type="keyword_presence",
        criteria={
            "required": True
        },
        importance="critical",
        ai_instructions="""
        PRD REQUIREMENT (BLOCKING): Meta description must contain the primary keyword.
        
        Check if primary_keyword appears in the synopsis/meta description:
        - If NOT found: BLOCKING ERROR (severity="error", passed=false, score=0-30)
        - If found: SUCCESS (severity="success", passed=true, score=90-100)
        
        In suggestions:
        1. FIRST item: Brief explanation WITHOUT character count
        2. THEN: 2-3 ready-to-use meta descriptions with "(XXX karakter)"
        
        Example format:
        "Tambahkan kata kunci utama ke dalam meta description."
        "Artikel ini membahas Bitcoin sebagai aset lindung nilai institusi. Simak analisis lengkap strategi adopsi Bitcoin oleh lembaga keuangan. (135 karakter)"
        
        Each copyable example must:
        - Include primary keyword naturally
        - Be 120-160 characters
        - Have engaging CTA
        - Be directly copyable to CMS
        - End with: (XXX karakter)
        """
    ),
    
    RuleDefinition(
        id="synopsis_uniqueness_prd",
        name="Synopsis Uniqueness (PRD)",
        category="synopsis",
        description="Meta description must not be exact match with article body (PRD Requirement)",
        weight=0.3,
        check_type="uniqueness",
        criteria={
            "check_against": "body_paragraphs",
            "match_type": "exact"
        },
        importance="critical",
        ai_instructions="""
        PRD REQUIREMENT (BLOCKING): Meta description must NOT be an exact match with any paragraph in the article body.
        
        Check if the synopsis is an exact copy of any content paragraph:
        - If exact match found: BLOCKING ERROR (severity="error", passed=false, score=0-30)
        - If unique: SUCCESS (severity="success", passed=true, score=90-100)
        - If very similar (80%+ similarity): WARNING (severity="warning", score=50-70)
        
        Note: PRD specifies "exact match" check only.
        """
    )
]


# ========== CONTENT RULES (Konten) ==========
# PRD Section 4.2: Paragraf Pertama, Heading
# PRD Section 4.3: Timeless content length
# PRD Section 4.4: Trending content length
CONTENT_RULES = [
    RuleDefinition(
        id="content_p1_keyword_prd",
        name="First Paragraph Keyword (PRD)",
        category="content",
        description="First paragraph must contain primary keyword (PRD Requirement)",
        weight=0.3,
        check_type="keyword_presence",
        criteria={
            "location": "first_paragraph",
            "required": True
        },
        importance="critical",
        ai_instructions="""
        PRD REQUIREMENT (BLOCKING): First paragraph (P1) must contain the primary keyword.
        
        Check if primary_keyword appears in the first paragraph:
        - If NOT found: BLOCKING ERROR (severity="error", passed=false, score=0-30)
        - If found naturally: SUCCESS (severity="success", passed=true, score=90-100)
        
        First paragraph is crucial for SEO relevance signals.
        """
    ),
    
    RuleDefinition(
        id="content_heading_hierarchy_prd",
        name="Heading Hierarchy (PRD)",
        category="content",
        description="H1-H6 must follow chronological order (PRD Requirement)",
        weight=0.3,
        check_type="heading_structure",
        criteria={
            "valid_hierarchy": True,
            "no_skipping": True
        },
        importance="critical",
        ai_instructions="""
        PRD REQUIREMENT (BLOCKING): Heading hierarchy must be chronological (H1, H2, H3, etc.).
        
        Check heading structure:
        - H3 should not come directly after H1 (must have H2 in between)
        - Headings should follow logical order
        - If hierarchy violated: BLOCKING ERROR (severity="error", passed=false)
        - If correct hierarchy: SUCCESS (severity="success", passed=true, score=90-100)
        
        In suggestions:
        - "instructions" array: Explain the hierarchy problem and how to fix it
          Example: "Ubah H4 menjadi H3 karena tidak ada H3 sebelumnya"
          Example: "Pastikan ada H2 sebelum menggunakan H3"
          
        - "examples" array: ONLY if you need to provide rewritten heading text
          DO NOT include structural explanations here
          DO NOT include "Struktur heading yang benar: H1 > H2 > H3"
          ONLY include actual heading text that can replace existing headings
          Leave empty if no heading text needs rewriting
        """
    ),
    
    RuleDefinition(
        id="content_length_adaptive_prd",
        name="Content Length - Adaptive (PRD)",
        category="content",
        description="Content length based on Timeless vs Trending type (PRD Requirement)",
        weight=0.2,
        check_type="adaptive_length",
        criteria={
            "timeless": {
                "min": 800,
                "optimal_max": 1500,
                "max": 2000,
                "blocking": False
            },
            "trending": {
                "min": 200,
                "optimal_max": 700,
                "max": 1000,
                "blocking": False
            }
        },
        importance="high",
        ai_instructions="""
        PRD REQUIREMENT (WARNING): Content length depends on article type.
        
        STEP 1: Determine content type by analyzing the article:
        - TIMELESS (Evergreen): How-to guides, tips, tutorials, educational content
          Examples: "Cara Investasi Bitcoin", "10 Tips Menurunkan Berat Badan", "Panduan Lengkap SEO"
          Characteristics: Time-independent, educational, instructional
          
        - TRENDING (News): Breaking news, current events, accidents, time-sensitive topics
          Examples: "Kecelakaan di Jakarta Hari Ini", "Hasil Pemilu 2025", "Update Gempa Terkini"
          Characteristics: Time-dependent, news-based, current events
        
        STEP 2: Count words in content
        
        STEP 3: Apply appropriate criteria:
        - If TIMELESS:
          * < 800 words: Too short (severity="warning", score=30-50)
          * 800-1500 words: Optimal (severity="success", score=90-100)
          * 1500-2000 words: Good but long (severity="success", score=80-90)
          * > 2000 words: Too long (severity="warning", score=60-70)
          
        - If TRENDING:
          * < 200 words: Too short (severity="warning", score=30-50)
          * 200-700 words: Optimal (severity="success", score=90-100)
          * 700-1000 words: Good but long (severity="success", score=80-90)
          * > 1000 words: Too long (severity="warning", score=60-70)
        
        NOTE: This is WARNING only, not blocking. Editor can still publish.
        In your reasoning, explicitly state the detected content type.
        """
    ),
    
    RuleDefinition(
        id="content_readability",
        name="Content Readability",
        category="content",
        description="Content should have clear paragraphs and varied sentence structure",
        weight=0.2,
        check_type="readability",
        criteria={
            "paragraph_length": "moderate",
            "sentence_variety": True
        },
        importance="medium",
        ai_instructions="""
        Check content readability (WARNING level):
        
        Evaluate:
        - Paragraph length (not too long, ideally 3-5 sentences)
        - Sentence variety (mix of short and long sentences)
        - Clear structure and flow
        
        Scoring:
        - Excellent readability: score=90-100, severity="success"
        - Good readability: score=70-85, severity="success"
        - Needs improvement: score=50-70, severity="warning"
        - Poor readability: score=0-50, severity="warning"
        
        Provide specific suggestions for improvement.
        """
    )
]


# ========== HASHTAGS RULES (Tags) ==========
# PRD Section 4.2: Tag
HASHTAGS_RULES = [
    RuleDefinition(
        id="hashtags_minimum_prd",
        name="Minimum Tags (PRD)",
        category="hashtags",
        description="Minimum 5 tags required (PRD Requirement)",
        weight=0.5,
        check_type="count",
        criteria={
            "min": 5,
            "required": True
        },
        importance="critical",
        ai_instructions="""
        PRD REQUIREMENT (BLOCKING): Article must have minimum 5 tags.
        
        Count the number of tags:
        - If < 5 tags: BLOCKING ERROR (severity="error", passed=false, score=0-30)
        - If >= 5 tags: SUCCESS (severity="success", passed=true, score=90-100)
        
        In suggestions:
        1. FIRST item: Brief explanation about which tags to add
        2. SECOND item: Ready-to-use tags as comma-separated list
        
        Example format:
        "Tambahkan tag yang lebih spesifik dan relevan dengan topik artikel."
        "Bitcoin, Kripto, Investasi, Keuangan, Aset Digital, Institusi, Lindung Nilai, Mata Uang Digital"
        
        The tag list must be:
        - Specific and relevant to article topic
        - In Bahasa Indonesia where appropriate
        - Comma-separated (ready to paste into CMS)
        - 5-10 tags total
        """
    ),
    
    RuleDefinition(
        id="hashtags_relevance",
        name="Tag Relevance",
        category="hashtags",
        description="Tags should be relevant to article content",
        weight=0.3,
        check_type="relevance",
        criteria={
            "relevance_threshold": 0.7
        },
        importance="high",
        ai_instructions="""
        Check if tags are relevant to the article content (WARNING level):
        
        Evaluate:
        - Do tags match the article topic?
        - Are tags specific and meaningful?
        - Do tags help categorize the content?
        
        Scoring:
        - All tags highly relevant: score=90-100, severity="success"
        - Most tags relevant: score=70-85, severity="success"
        - Some irrelevant tags: score=50-70, severity="warning"
        - Many irrelevant tags: score=0-50, severity="warning"
        
        Suggest removing irrelevant tags and adding better ones.
        """
    ),
    
    RuleDefinition(
        id="hashtags_keyword",
        name="Primary Keyword in Tags",
        category="hashtags",
        description="At least one tag should match or relate to primary keyword",
        weight=0.2,
        check_type="keyword_match",
        criteria={
            "match_type": "contains_or_related"
        },
        importance="medium",
        ai_instructions="""
        Check if primary keyword appears in tags or if related tags exist (WARNING level):
        
        Look for:
        - Exact match of primary_keyword in tags
        - Related or synonymous tags
        
        Scoring:
        - Primary keyword in tags: score=90-100, severity="success"
        - Related keyword in tags: score=70-85, severity="success"
        - No keyword-related tags: score=30-50, severity="warning"
        
        Suggest adding the primary keyword as a tag if missing.
        """
    )
]


# ========== METADATA RULES (Metadata Halaman) ==========
# PRD Section 4.2: URL (Image validation skipped for Phase 1)
METADATA_RULES = [
    RuleDefinition(
        id="metadata_url_friendly",
        name="SEO-Friendly URL",
        category="metadata",
        description="URL slug should be SEO-friendly (lowercase, hyphens, no special chars)",
        weight=0.5,
        check_type="url_structure",
        criteria={
            "lowercase": True,
            "hyphens": True,
            "no_special_chars": True
        },
        importance="medium",
        ai_instructions="""
        Check if URL slug is SEO-friendly (WARNING level):
        
        Good URL characteristics:
        - Lowercase letters
        - Words separated by hyphens (-)
        - No special characters or spaces
        - Descriptive and readable
        
        Scoring:
        - Perfect SEO URL: score=90-100, severity="success"
        - Good URL: score=70-85, severity="success"
        - Needs improvement: score=50-70, severity="warning"
        - Poor URL structure: score=0-50, severity="warning"
        
        Provide suggestions for improvement if needed.
        Note: URL data might not always be available.
        """
    ),
    
    RuleDefinition(
        id="metadata_url_keyword",
        name="Keyword in URL",
        category="metadata",
        description="URL slug should contain the primary keyword",
        weight=0.5,
        check_type="keyword_in_url",
        criteria={
            "keyword_present": True
        },
        importance="medium",
        ai_instructions="""
        Check if primary keyword appears in the URL slug (WARNING level):
        
        Check:
        - Does the URL contain the primary keyword (or close variation)?
        - Is the keyword prominent in the URL?
        
        Scoring:
        - Keyword in URL: score=90-100, severity="success"
        - Partial keyword match: score=70-85, severity="success"
        - Keyword not in URL: score=30-50, severity="warning"
        
        Suggest including the keyword in the URL if missing.
        Note: URL data might not always be available.
        """
    )
]


# ========== ALL RULES COLLECTION ==========
ALL_RULES: List[RuleDefinition] = (
    TITLE_RULES +
    SYNOPSIS_RULES +
    CONTENT_RULES +
    HASHTAGS_RULES +
    METADATA_RULES
)


# Category weights for overall score calculation
CATEGORY_WEIGHTS = {
    "title": 0.25,      # 25% - Critical for CTR and SEO
    "synopsis": 0.20,   # 20% - Important for SERP display
    "content": 0.35,    # 35% - Most important (P1, headings, length)
    "hashtags": 0.10,   # 10% - Supporting factor
    "metadata": 0.10    # 10% - Supporting factor
}
