-- Search Schema Migration
-- Adds search indexing, history, and trending tables

-- Create search_indexes table
CREATE TABLE IF NOT EXISTS search_indexes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id VARCHAR(255) NOT NULL,
  content_type VARCHAR(50) NOT NULL,
  title VARCHAR(500) NOT NULL,
  description TEXT,
  content TEXT,
  tags TEXT[] DEFAULT '{}',
  category VARCHAR(100),
  author_id UUID,
  author_name VARCHAR(255),
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL,
  view_count INTEGER DEFAULT 0,
  like_count INTEGER DEFAULT 0,
  comment_count INTEGER DEFAULT 0,
  share_count INTEGER DEFAULT 0,
  engagement DECIMAL(10, 2) DEFAULT 0,
  popularity DECIMAL(10, 2) DEFAULT 0,
  is_published BOOLEAN DEFAULT true,
  metadata JSONB DEFAULT '{}',
  
  CONSTRAINT unique_content_index UNIQUE(content_id, content_type),
  CONSTRAINT valid_content_type CHECK (content_type IN ('post', 'product', 'user', 'page', 'group', 'video', 'art'))
);

-- Create indexes for search_indexes table
CREATE INDEX idx_search_indexes_type ON search_indexes(content_type);
CREATE INDEX idx_search_indexes_category ON search_indexes(category);
CREATE INDEX idx_search_indexes_author ON search_indexes(author_id);
CREATE INDEX idx_search_indexes_published ON search_indexes(is_published);
CREATE INDEX idx_search_indexes_created ON search_indexes(created_at DESC);
CREATE INDEX idx_search_indexes_engagement ON search_indexes(engagement DESC);
CREATE INDEX idx_search_indexes_popularity ON search_indexes(popularity DESC);
CREATE INDEX idx_search_indexes_title_tsvector ON search_indexes USING GIN(to_tsvector('english', title));
CREATE INDEX idx_search_indexes_content_tsvector ON search_indexes USING GIN(to_tsvector('english', content));

-- Create search_history table
CREATE TABLE IF NOT EXISTS search_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  query VARCHAR(500) NOT NULL,
  result_count INTEGER DEFAULT 0,
  search_type VARCHAR(50) DEFAULT 'global',
  filters JSONB DEFAULT '{}',
  created_at BIGINT NOT NULL,
  
  CONSTRAINT fk_search_history_user FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Create indexes for search_history table
CREATE INDEX idx_search_history_user ON search_history(user_id);
CREATE INDEX idx_search_history_query ON search_history(query);
CREATE INDEX idx_search_history_created ON search_history(created_at DESC);
CREATE INDEX idx_search_history_user_created ON search_history(user_id, created_at DESC);

-- Create trending_searches table
CREATE TABLE IF NOT EXISTS trending_searches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  query VARCHAR(500) NOT NULL,
  search_count INTEGER DEFAULT 1,
  result_count INTEGER DEFAULT 0,
  category VARCHAR(100),
  trend_score DECIMAL(10, 2) DEFAULT 0,
  last_searched_at BIGINT NOT NULL,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL,
  
  CONSTRAINT unique_trending_query UNIQUE(query)
);

-- Create indexes for trending_searches table
CREATE INDEX idx_trending_searches_count ON trending_searches(search_count DESC);
CREATE INDEX idx_trending_searches_score ON trending_searches(trend_score DESC);
CREATE INDEX idx_trending_searches_category ON trending_searches(category);
CREATE INDEX idx_trending_searches_updated ON trending_searches(updated_at DESC);

-- Create search_suggestions table for autocomplete
CREATE TABLE IF NOT EXISTS search_suggestions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prefix VARCHAR(100) NOT NULL,
  suggestion VARCHAR(500) NOT NULL,
  frequency INTEGER DEFAULT 1,
  suggestion_type VARCHAR(50) DEFAULT 'query',
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL,
  
  CONSTRAINT unique_suggestion UNIQUE(prefix, suggestion)
);

-- Create indexes for search_suggestions table
CREATE INDEX idx_search_suggestions_prefix ON search_suggestions(prefix);
CREATE INDEX idx_search_suggestions_frequency ON search_suggestions(frequency DESC);
CREATE INDEX idx_search_suggestions_type ON search_suggestions(suggestion_type);
