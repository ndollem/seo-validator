"""
Pydantic response schemas for structured AI output
"""
from pydantic import BaseModel
from typing import List, Dict


class RuleEvaluation(BaseModel):
    """AI evaluation result for a single rule"""
    rule_id: str
    passed: bool
    score: int  # 0-100
    issues: List[str]
    instructions: List[str]  # Narrative explanations
    examples: List[str]  # Copyable examples with metadata (XX karakter)
    severity: str  # success, warning, error
    reasoning: str  # Brief explanation


class CategoryEvaluation(BaseModel):
    """Evaluation for all rules in a category"""
    score: int  # 0-100 (weighted average)
    status: str  # Excellent, Good, Fair, Poor
    issues: List[str]  # Category-level issues
    instructions: List[str]  # Category-level narrative explanations
    examples: List[str]  # Category-level copyable examples
    rule_details: List[RuleEvaluation]  # Individual rule evaluations


class SEOAnalysisResult(BaseModel):
    """Complete SEO analysis result from AI"""
    overall_score: int  # 0-100
    summary: str  # Brief overall summary
    content_type: str  # Timeless or Trending
    
    # All categories in a dictionary
    title: CategoryEvaluation
    synopsis: CategoryEvaluation  # Renamed from meta
    content: CategoryEvaluation
    hashtags: CategoryEvaluation  # Renamed from keywords
    metadata: CategoryEvaluation  # NEW: URL and page metadata
    
    quick_wins: List[str]  # Top 3 most impactful improvements

