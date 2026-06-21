/**
 * Fuzzy Search Service
 * 
 * Implements fuzzy matching for typo tolerance and flexible search
 * Part of Phase 4C Search Quality Improvements
 */

// ============================================================================
// TYPES
// ============================================================================

export interface FuzzyMatch {
  original: string;
  matched: string;
  score: number; // 0-1: how close the match is
  distance: number; // Levenshtein distance
}

export interface FuzzySearchResult {
  query: string;
  fuzzyMatches: FuzzyMatch[];
  correctedQuery?: string; // Best match if confidence is high
  confidence: number; // 0-1: confidence in correction
}

// ============================================================================
// FUZZY SEARCH SERVICE
// ============================================================================

export class FuzzySearchService {
  private readonly MIN_MATCH_LENGTH = 3;
  private readonly MAX_DISTANCE_RATIO = 0.3; // Allow up to 30% distance
  private readonly CONFIDENCE_THRESHOLD = 0.8;

  /**
   * Calculate Levenshtein distance between two strings
   * Lower distance = more similar
   */
  private levenshteinDistance(a: string, b: string): number {
    const aLen = a.length;
    const bLen = b.length;

    if (aLen === 0) return bLen;
    if (bLen === 0) return aLen;

    const matrix: number[][] = Array(bLen + 1)
      .fill(null)
      .map(() => Array(aLen + 1).fill(0));

    for (let i = 0; i <= aLen; i++) matrix[0][i] = i;
    for (let j = 0; j <= bLen; j++) matrix[j][0] = j;

    for (let j = 1; j <= bLen; j++) {
      for (let i = 1; i <= aLen; i++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        matrix[j][i] = Math.min(
          matrix[j][i - 1] + 1, // Deletion
          matrix[j - 1][i] + 1, // Insertion
          matrix[j - 1][i - 1] + cost, // Substitution
        );
      }
    }

    return matrix[bLen][aLen];
  }

  /**
   * Calculate similarity score (0-1) between two strings
   */
  private calculateSimilarity(a: string, b: string): number {
    const distance = this.levenshteinDistance(a.toLowerCase(), b.toLowerCase());
    const maxLen = Math.max(a.length, b.length);

    if (maxLen === 0) return 1;

    return 1 - distance / maxLen;
  }

  /**
   * Find fuzzy matches for a query in a list of candidates
   */
  findMatches(query: string, candidates: string[], maxMatches: number = 5): FuzzyMatch[] {
    if (query.length < this.MIN_MATCH_LENGTH) {
      return [];
    }

    const matches: FuzzyMatch[] = [];
    const queryLower = query.toLowerCase();
    const maxDistance = Math.ceil(query.length * this.MAX_DISTANCE_RATIO);

    for (const candidate of candidates) {
      const candidateLower = candidate.toLowerCase();
      const distance = this.levenshteinDistance(queryLower, candidateLower);

      // Only include if distance is within threshold
      if (distance <= maxDistance) {
        const similarity = this.calculateSimilarity(query, candidate);

        matches.push({
          original: query,
          matched: candidate,
          score: similarity,
          distance,
        });
      }
    }

    // Sort by score descending
    matches.sort((a, b) => b.score - a.score);

    return matches.slice(0, maxMatches);
  }

  /**
   * Get best fuzzy match for a query
   */
  getBestMatch(query: string, candidates: string[]): FuzzyMatch | null {
    const matches = this.findMatches(query, candidates, 1);
    return matches.length > 0 ? matches[0] : null;
  }

  /**
   * Correct a query using fuzzy matching
   */
  correctQuery(query: string, knownTerms: string[]): FuzzySearchResult {
    const words = query.split(/\s+/);
    const correctedWords: string[] = [];
    let totalConfidence = 0;

    for (const word of words) {
      if (word.length < this.MIN_MATCH_LENGTH) {
        correctedWords.push(word);
        continue;
      }

      const bestMatch = this.getBestMatch(word, knownTerms);

      if (bestMatch && bestMatch.score >= this.CONFIDENCE_THRESHOLD) {
        correctedWords.push(bestMatch.matched);
        totalConfidence += bestMatch.score;
      } else {
        correctedWords.push(word);
      }
    }

    const correctedQuery = correctedWords.join(' ');
    const confidence = words.length > 0 ? totalConfidence / words.length : 0;

    return {
      query,
      fuzzyMatches: this.findMatches(query, knownTerms),
      correctedQuery: correctedQuery !== query ? correctedQuery : undefined,
      confidence,
    };
  }

  /**
   * Tokenize query for fuzzy matching
   */
  tokenizeQuery(query: string): string[] {
    return query
      .toLowerCase()
      .split(/\s+/)
      .filter((token) => token.length > 0);
  }

  /**
   * Check if a query contains typos
   */
  containsTypos(query: string, knownTerms: string[]): boolean {
    const tokens = this.tokenizeQuery(query);

    for (const token of tokens) {
      if (token.length < this.MIN_MATCH_LENGTH) continue;

      // Check if token exists in known terms
      const exists = knownTerms.some((term) => term.toLowerCase() === token);

      if (!exists) {
        // Check if it's a fuzzy match
        const bestMatch = this.getBestMatch(token, knownTerms);
        if (!bestMatch || bestMatch.score < this.CONFIDENCE_THRESHOLD) {
          return true; // Likely a typo
        }
      }
    }

    return false;
  }

  /**
   * Generate suggestions for a typo
   */
  generateSuggestions(typo: string, knownTerms: string[], maxSuggestions: number = 5): string[] {
    const matches = this.findMatches(typo, knownTerms, maxSuggestions);
    return matches.map((m) => m.matched);
  }

  /**
   * Phonetic similarity (simple approach using first letters)
   */
  private getPhoneticKey(word: string): string {
    // Simple phonetic encoding: first letter + consonants
    return word
      .toLowerCase()
      .replace(/[aeiou]/g, '')
      .substring(0, 4)
      .padEnd(4, '0');
  }

  /**
   * Find phonetically similar words
   */
  findPhoneticMatches(query: string, candidates: string[]): string[] {
    const queryKey = this.getPhoneticKey(query);
    return candidates.filter((candidate) => this.getPhoneticKey(candidate) === queryKey);
  }

  /**
   * Normalize query for better matching
   */
  normalizeQuery(query: string): string {
    return query
      .toLowerCase()
      .replace(/[^\w\s]/g, '') // Remove special characters
      .replace(/\s+/g, ' ') // Normalize whitespace
      .trim();
  }

  /**
   * Calculate edit distance ratio (0-1)
   */
  getDistanceRatio(a: string, b: string): number {
    const distance = this.levenshteinDistance(a, b);
    const maxLen = Math.max(a.length, b.length);
    return maxLen === 0 ? 0 : distance / maxLen;
  }

  /**
   * Check if two strings are similar enough to be considered matches
   */
  isSimilar(a: string, b: string, threshold: number = 0.8): boolean {
    const similarity = this.calculateSimilarity(a, b);
    return similarity >= threshold;
  }
}

// Export singleton instance
export const fuzzySearchService = new FuzzySearchService();
