-- ============================================================================
-- FEED OPTIMIZATION INDEXES
-- ============================================================================

-- Posts table indexes
CREATE INDEX IF NOT EXISTS idx_posts_user_id ON posts(user_id);
CREATE INDEX IF NOT EXISTS idx_posts_is_published ON posts(is_published);
CREATE INDEX IF NOT EXISTS idx_posts_is_deleted ON posts(is_deleted);
CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_engagement_score ON posts(engagement_score DESC);
CREATE INDEX IF NOT EXISTS idx_posts_trending_score ON posts(trending_score DESC);
CREATE INDEX IF NOT EXISTS idx_posts_relevance_score ON posts(relevance_score DESC);

-- Composite index for common queries
CREATE INDEX IF NOT EXISTS idx_posts_published_created ON posts(is_published, is_deleted, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_user_published_created ON posts(user_id, is_published, created_at DESC);

-- Engagements table indexes
CREATE INDEX IF NOT EXISTS idx_engagements_user_id ON engagements(user_id);
CREATE INDEX IF NOT EXISTS idx_engagements_post_id ON engagements(post_id);
CREATE INDEX IF NOT EXISTS idx_engagements_user_post ON engagements(user_id, post_id);
CREATE INDEX IF NOT EXISTS idx_engagements_created_at ON engagements(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_engagements_type ON engagements(engagement_type);

-- User follows table indexes
CREATE INDEX IF NOT EXISTS idx_user_follows_user_id ON user_follows(user_id);
CREATE INDEX IF NOT EXISTS idx_user_follows_following_id ON user_follows(following_id);
CREATE INDEX IF NOT EXISTS idx_user_follows_user_following ON user_follows(user_id, following_id);

-- Feeds table indexes
CREATE INDEX IF NOT EXISTS idx_feeds_user_id ON feeds(user_id);
CREATE INDEX IF NOT EXISTS idx_feeds_feed_type ON feeds(feed_type);
CREATE INDEX IF NOT EXISTS idx_feeds_user_feed_type ON feeds(user_id, feed_type);
CREATE INDEX IF NOT EXISTS idx_feeds_expires_at ON feeds(expires_at);
CREATE INDEX IF NOT EXISTS idx_feeds_rank ON feeds(rank);

-- Trending posts table indexes
CREATE INDEX IF NOT EXISTS idx_trending_posts_post_id ON trending_posts(post_id);
CREATE INDEX IF NOT EXISTS idx_trending_posts_trending_score ON trending_posts(trending_score DESC);
CREATE INDEX IF NOT EXISTS idx_trending_posts_calculated_at ON trending_posts(calculated_at DESC);

-- Feed analytics table indexes
CREATE INDEX IF NOT EXISTS idx_feed_analytics_user_id ON feed_analytics(user_id);
CREATE INDEX IF NOT EXISTS idx_feed_analytics_post_id ON feed_analytics(post_id);
CREATE INDEX IF NOT EXISTS idx_feed_analytics_date ON feed_analytics(date DESC);
CREATE INDEX IF NOT EXISTS idx_feed_analytics_user_post_date ON feed_analytics(user_id, post_id, date);

-- User preferences table indexes
CREATE INDEX IF NOT EXISTS idx_user_preferences_user_id ON user_preferences(user_id);

-- ============================================================================
-- QUERY OPTIMIZATION VIEWS
-- ============================================================================

-- View for trending posts with engagement metrics
CREATE OR REPLACE VIEW v_trending_posts AS
SELECT
  p.id,
  p.user_id,
  p.content,
  p.post_type,
  p.like_count,
  p.comment_count,
  p.share_count,
  p.save_count,
  p.view_count,
  p.engagement_score,
  p.trending_score,
  p.relevance_score,
  p.created_at,
  p.published_at,
  t.trending_score as trending_rank,
  t.calculated_at
FROM posts p
LEFT JOIN trending_posts t ON p.id = t.post_id
WHERE p.is_published = true AND p.is_deleted = false
ORDER BY t.trending_score DESC NULLS LAST;

-- View for user engagement summary
CREATE OR REPLACE VIEW v_user_engagement_summary AS
SELECT
  user_id,
  post_id,
  COUNT(*) as total_engagements,
  COUNT(CASE WHEN engagement_type = 'like' THEN 1 END) as likes,
  COUNT(CASE WHEN engagement_type = 'comment' THEN 1 END) as comments,
  COUNT(CASE WHEN engagement_type = 'share' THEN 1 END) as shares,
  COUNT(CASE WHEN engagement_type = 'save' THEN 1 END) as saves,
  COUNT(CASE WHEN engagement_type = 'view' THEN 1 END) as views,
  MAX(created_at) as last_engagement_at
FROM engagements
GROUP BY user_id, post_id;

-- View for post engagement metrics
CREATE OR REPLACE VIEW v_post_engagement_metrics AS
SELECT
  p.id,
  p.user_id,
  COUNT(DISTINCT e.user_id) as unique_engagers,
  COUNT(CASE WHEN e.engagement_type = 'like' THEN 1 END) as total_likes,
  COUNT(CASE WHEN e.engagement_type = 'comment' THEN 1 END) as total_comments,
  COUNT(CASE WHEN e.engagement_type = 'share' THEN 1 END) as total_shares,
  COUNT(CASE WHEN e.engagement_type = 'save' THEN 1 END) as total_saves,
  COUNT(CASE WHEN e.engagement_type = 'view' THEN 1 END) as total_views,
  CAST(COUNT(CASE WHEN e.engagement_type = 'like' THEN 1 END) AS FLOAT) / 
    NULLIF(COUNT(CASE WHEN e.engagement_type = 'view' THEN 1 END), 0) as engagement_rate
FROM posts p
LEFT JOIN engagements e ON p.id = e.post_id
WHERE p.is_deleted = false
GROUP BY p.id, p.user_id;

-- ============================================================================
-- MATERIALIZED VIEWS FOR HEAVY QUERIES
-- ============================================================================

-- Materialized view for trending posts (refresh every 15 minutes)
CREATE MATERIALIZED VIEW IF NOT EXISTS mv_trending_posts_hourly AS
SELECT
  p.id,
  p.user_id,
  p.content,
  p.post_type,
  p.like_count,
  p.comment_count,
  p.share_count,
  p.save_count,
  p.view_count,
  p.engagement_score,
  p.trending_score,
  p.relevance_score,
  p.created_at,
  p.published_at,
  t.trending_score as trending_rank
FROM posts p
LEFT JOIN trending_posts t ON p.id = t.post_id
WHERE p.is_published = true
  AND p.is_deleted = false
  AND p.created_at > NOW() - INTERVAL '24 hours'
  AND t.trending_score > 10
ORDER BY t.trending_score DESC
LIMIT 1000;

CREATE UNIQUE INDEX IF NOT EXISTS idx_mv_trending_posts_hourly_id ON mv_trending_posts_hourly(id);

-- Materialized view for user following network
CREATE MATERIALIZED VIEW IF NOT EXISTS mv_user_following_network AS
SELECT
  uf.user_id,
  uf.following_id,
  COUNT(DISTINCT e.id) as shared_engagement_count,
  MAX(e.created_at) as last_shared_engagement
FROM user_follows uf
LEFT JOIN engagements e ON uf.following_id = e.user_id
GROUP BY uf.user_id, uf.following_id;

CREATE UNIQUE INDEX IF NOT EXISTS idx_mv_user_following_network ON mv_user_following_network(user_id, following_id);

-- ============================================================================
-- PARTITIONING FOR LARGE TABLES
-- ============================================================================

-- Note: Partitioning is optional based on data volume
-- Uncomment if you have millions of engagement records

-- ALTER TABLE engagements
-- PARTITION BY RANGE (YEAR(created_at)) (
--   PARTITION p2023 VALUES LESS THAN (2024),
--   PARTITION p2024 VALUES LESS THAN (2025),
--   PARTITION p2025 VALUES LESS THAN (2026),
--   PARTITION pmax VALUES LESS THAN MAXVALUE
-- );

-- ============================================================================
-- FUNCTION FOR CALCULATING ENGAGEMENT SCORE
-- ============================================================================

CREATE OR REPLACE FUNCTION calculate_engagement_score(
  p_like_count INT,
  p_comment_count INT,
  p_share_count INT,
  p_save_count INT,
  p_view_count INT
) RETURNS NUMERIC AS $$
BEGIN
  RETURN (
    (p_like_count * 1.0) +
    (p_comment_count * 2.0) +
    (p_share_count * 3.0) +
    (p_save_count * 2.5) +
    (p_view_count * 0.1)
  );
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- ============================================================================
-- FUNCTION FOR TIME DECAY CALCULATION
-- ============================================================================

CREATE OR REPLACE FUNCTION calculate_time_decay(
  p_created_at TIMESTAMP
) RETURNS NUMERIC AS $$
DECLARE
  v_hours_ago NUMERIC;
  v_half_life NUMERIC := 24.0;
BEGIN
  v_hours_ago := EXTRACT(EPOCH FROM (NOW() - p_created_at)) / 3600.0;
  RETURN POWER(2.0, -v_hours_ago / v_half_life);
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- ============================================================================
-- FUNCTION FOR TRENDING SCORE CALCULATION
-- ============================================================================

CREATE OR REPLACE FUNCTION calculate_trending_score(
  p_engagement_score NUMERIC,
  p_created_at TIMESTAMP
) RETURNS NUMERIC AS $$
DECLARE
  v_hours_ago NUMERIC;
  v_velocity NUMERIC;
  v_time_decay NUMERIC;
BEGIN
  v_hours_ago := EXTRACT(EPOCH FROM (NOW() - p_created_at)) / 3600.0;
  
  IF v_hours_ago > 0 THEN
    v_velocity := p_engagement_score / v_hours_ago;
  ELSE
    v_velocity := p_engagement_score;
  END IF;
  
  v_time_decay := calculate_time_decay(p_created_at);
  
  RETURN v_velocity * v_time_decay;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- ============================================================================
-- STORED PROCEDURE FOR FEED GENERATION
-- ============================================================================

CREATE OR REPLACE FUNCTION generate_following_feed(
  p_user_id UUID,
  p_limit INT DEFAULT 50,
  p_offset INT DEFAULT 0
) RETURNS TABLE (
  id UUID,
  user_id UUID,
  content TEXT,
  post_type VARCHAR,
  like_count INT,
  comment_count INT,
  share_count INT,
  save_count INT,
  view_count INT,
  engagement_score NUMERIC,
  trending_score NUMERIC,
  relevance_score NUMERIC,
  created_at TIMESTAMP,
  published_at TIMESTAMP,
  feed_score NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id,
    p.user_id,
    p.content,
    p.post_type,
    p.like_count,
    p.comment_count,
    p.share_count,
    p.save_count,
    p.view_count,
    p.engagement_score,
    p.trending_score,
    p.relevance_score,
    p.created_at,
    p.published_at,
    (
      calculate_engagement_score(
        p.like_count,
        p.comment_count,
        p.share_count,
        p.save_count,
        p.view_count
      ) * calculate_time_decay(p.created_at) * 1.5
    ) as feed_score
  FROM posts p
  INNER JOIN user_follows uf ON p.user_id = uf.following_id
  WHERE uf.user_id = p_user_id
    AND p.is_published = true
    AND p.is_deleted = false
  ORDER BY feed_score DESC
  LIMIT p_limit
  OFFSET p_offset;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- STATISTICS AND ANALYSIS
-- ============================================================================

-- Analyze all tables after indexing
ANALYZE posts;
ANALYZE engagements;
ANALYZE user_follows;
ANALYZE feeds;
ANALYZE trending_posts;
ANALYZE feed_analytics;
ANALYZE user_preferences;
