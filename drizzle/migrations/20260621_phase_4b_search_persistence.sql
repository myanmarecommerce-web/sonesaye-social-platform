-- Phase 4B: Search Foundation Database Persistence
-- Migration: Create search indexing, history, and analytics tables
-- Date: 2026-06-21

-- ============================================================================
-- ENUMS
-- ============================================================================

CREATE TYPE search_content_type AS ENUM (
  'post',
  'marketplace',
  'page',
  'group',
  'video',
  'news',
  'arts'
);

CREATE TYPE search_visibility AS ENUM (
  'public',
  'private',
  'friends',
  'group'
);

-- ============================================================================
-- SEARCH INDEXES TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS search_indexes (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL,
  content_type search_content_type NOT NULL,
  
  -- Content fields
  title VARCHAR(500) NOT NULL,
  description TEXT,
  content TEXT,
  
  -- Metadata
  author_id TEXT,
  visibility search_visibility DEFAULT 'public',
  tags JSONB DEFAULT '[]'::jsonb,
  
  -- Engagement metrics
  views INTEGER DEFAULT 0,
  likes INTEGER DEFAULT 0,
  comments INTEGER DEFAULT 0,
  shares INTEGER DEFAULT 0,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  indexed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  
  -- Soft delete
  deleted_at TIMESTAMP
);

CREATE INDEX idx_search_indexes_document_id ON search_indexes(document_id);
CREATE INDEX idx_search_indexes_content_type ON search_indexes(content_type);
CREATE INDEX idx_search_indexes_author_id ON search_indexes(author_id);
CREATE INDEX idx_search_indexes_visibility ON search_indexes(visibility);
CREATE INDEX idx_search_indexes_created_at ON search_indexes(created_at);
CREATE INDEX idx_search_indexes_updated_at ON search_indexes(updated_at);
CREATE INDEX idx_search_indexes_tags ON search_indexes USING GIN(tags);

-- ============================================================================
-- SEARCH HISTORY TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS search_history (
  id TEXT PRIMARY KEY,
  
  -- User and query
  user_id TEXT,
  query VARCHAR(500) NOT NULL,
  
  -- Search context
  content_type search_content_type,
  result_count INTEGER DEFAULT 0,
  
  -- Search metadata
  sort_by VARCHAR(50) DEFAULT 'relevance',
  execution_time_ms INTEGER DEFAULT 0,
  
  -- Engagement
  result_clicked BOOLEAN DEFAULT FALSE,
  clicked_result_id TEXT,
  click_position INTEGER,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX idx_search_history_user_id ON search_history(user_id);
CREATE INDEX idx_search_history_query ON search_history(query);
CREATE INDEX idx_search_history_content_type ON search_history(content_type);
CREATE INDEX idx_search_history_created_at ON search_history(created_at);

-- ============================================================================
-- SEARCH RANKING METADATA TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS search_ranking_metadata (
  id TEXT PRIMARY KEY,
  
  -- Reference to indexed document
  search_index_id TEXT NOT NULL,
  
  -- Ranking factors (0-1 scale)
  relevance_score NUMERIC(5, 4) DEFAULT 0.0000,
  recency_score NUMERIC(5, 4) DEFAULT 0.0000,
  popularity_score NUMERIC(5, 4) DEFAULT 0.0000,
  quality_score NUMERIC(5, 4) DEFAULT 0.0000,
  permission_score NUMERIC(5, 4) DEFAULT 1.0000,
  
  -- Final score (0-100 scale)
  final_score NUMERIC(6, 2) DEFAULT 0.00,
  
  -- Ranking configuration used
  ranking_config JSONB DEFAULT '{}'::jsonb,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  
  CONSTRAINT fk_search_ranking_metadata_search_index
    FOREIGN KEY(search_index_id) REFERENCES search_indexes(id) ON DELETE CASCADE
);

CREATE INDEX idx_search_ranking_metadata_search_index_id ON search_ranking_metadata(search_index_id);
CREATE INDEX idx_search_ranking_metadata_final_score ON search_ranking_metadata(final_score);
CREATE INDEX idx_search_ranking_metadata_created_at ON search_ranking_metadata(created_at);

-- ============================================================================
-- TRENDING SEARCHES TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS trending_searches (
  id TEXT PRIMARY KEY,
  
  -- Query and metrics
  query VARCHAR(500) NOT NULL,
  search_count INTEGER DEFAULT 1,
  unique_users INTEGER DEFAULT 1,
  
  -- Time window
  time_window VARCHAR(20) NOT NULL,
  
  -- Trending score (higher = more trending)
  trending_score NUMERIC(10, 2) DEFAULT 0.00,
  
  -- Trend direction
  trend_direction VARCHAR(20) DEFAULT 'stable',
  previous_score NUMERIC(10, 2) DEFAULT 0.00,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  window_start_at TIMESTAMP NOT NULL,
  window_end_at TIMESTAMP NOT NULL
);

CREATE INDEX idx_trending_searches_query ON trending_searches(query);
CREATE INDEX idx_trending_searches_time_window ON trending_searches(time_window);
CREATE INDEX idx_trending_searches_trending_score ON trending_searches(trending_score);
CREATE INDEX idx_trending_searches_created_at ON trending_searches(created_at);
CREATE INDEX idx_trending_searches_window_start_at ON trending_searches(window_start_at);

-- ============================================================================
-- SEARCH SUGGESTIONS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS search_suggestions (
  id TEXT PRIMARY KEY,
  
  -- Suggestion data
  prefix VARCHAR(100) NOT NULL,
  suggestion VARCHAR(500) NOT NULL,
  
  -- Metrics
  frequency INTEGER DEFAULT 1,
  confidence NUMERIC(5, 4) DEFAULT 0.0000,
  
  -- Type
  suggestion_type VARCHAR(50) DEFAULT 'query',
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  
  CONSTRAINT unique_search_suggestion UNIQUE(prefix, suggestion)
);

CREATE INDEX idx_search_suggestions_prefix ON search_suggestions(prefix);
CREATE INDEX idx_search_suggestions_suggestion ON search_suggestions(suggestion);
CREATE INDEX idx_search_suggestions_frequency ON search_suggestions(frequency);
CREATE INDEX idx_search_suggestions_created_at ON search_suggestions(created_at);

-- ============================================================================
-- SEARCH CACHE TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS search_cache (
  id TEXT PRIMARY KEY,
  
  -- Cache key (hash of query + filters)
  cache_key VARCHAR(255) NOT NULL UNIQUE,
  
  -- Cached data
  query VARCHAR(500) NOT NULL,
  content_type search_content_type,
  results JSONB NOT NULL,
  
  -- Cache metadata
  hit_count INTEGER DEFAULT 0,
  size INTEGER DEFAULT 0,
  
  -- TTL
  expires_at TIMESTAMP NOT NULL,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX idx_search_cache_cache_key ON search_cache(cache_key);
CREATE INDEX idx_search_cache_expires_at ON search_cache(expires_at);
CREATE INDEX idx_search_cache_created_at ON search_cache(created_at);

-- ============================================================================
-- SEARCH ANALYTICS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS search_analytics (
  id TEXT PRIMARY KEY,
  
  -- Time period
  date TIMESTAMP NOT NULL,
  
  -- Metrics
  total_searches INTEGER DEFAULT 0,
  unique_users INTEGER DEFAULT 0,
  average_result_count NUMERIC(10, 2) DEFAULT 0.00,
  average_response_time_ms NUMERIC(10, 2) DEFAULT 0.00,
  
  -- Content distribution
  post_searches INTEGER DEFAULT 0,
  marketplace_searches INTEGER DEFAULT 0,
  page_searches INTEGER DEFAULT 0,
  group_searches INTEGER DEFAULT 0,
  video_searches INTEGER DEFAULT 0,
  news_searches INTEGER DEFAULT 0,
  arts_searches INTEGER DEFAULT 0,
  
  -- Performance
  cache_hit_rate NUMERIC(5, 4) DEFAULT 0.0000,
  index_hit_rate NUMERIC(5, 4) DEFAULT 0.0000,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX idx_search_analytics_date ON search_analytics(date);
CREATE INDEX idx_search_analytics_created_at ON search_analytics(created_at);

-- ============================================================================
-- MIGRATION METADATA
-- ============================================================================

-- Record this migration
INSERT INTO drizzle_migrations (hash, created_at)
VALUES ('20260621_phase_4b_search_persistence', CURRENT_TIMESTAMP)
ON CONFLICT DO NOTHING;
