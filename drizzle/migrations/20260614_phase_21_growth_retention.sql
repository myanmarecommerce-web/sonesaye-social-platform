-- Phase 21: Growth & Retention Tables

-- Referral Programs
CREATE TABLE IF NOT EXISTS referral_programs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  referral_code TEXT NOT NULL UNIQUE,
  referral_link TEXT NOT NULL,
  total_referrals INTEGER DEFAULT 0,
  successful_referrals INTEGER DEFAULT 0,
  total_rewards REAL DEFAULT 0,
  status TEXT DEFAULT 'active',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS referral_programs_user_id_idx ON referral_programs(user_id);
CREATE INDEX IF NOT EXISTS referral_programs_referral_code_idx ON referral_programs(referral_code);

-- Referral Conversions
CREATE TABLE IF NOT EXISTS referral_conversions (
  id TEXT PRIMARY KEY,
  referrer_id TEXT NOT NULL,
  referred_user_id TEXT NOT NULL,
  referral_code TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  reward_amount REAL DEFAULT 0,
  completed_at INTEGER,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS referral_conversions_referrer_id_idx ON referral_conversions(referrer_id);
CREATE INDEX IF NOT EXISTS referral_conversions_referred_user_id_idx ON referral_conversions(referred_user_id);

-- Retention Metrics
CREATE TABLE IF NOT EXISTS retention_metrics (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  signup_date INTEGER NOT NULL,
  last_active_date INTEGER NOT NULL,
  days_since_signup INTEGER NOT NULL,
  is_active INTEGER DEFAULT 1,
  retention_cohort TEXT NOT NULL,
  d1_retained INTEGER DEFAULT 0,
  d7_retained INTEGER DEFAULT 0,
  d30_retained INTEGER DEFAULT 0,
  churn_date INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS retention_metrics_user_id_idx ON retention_metrics(user_id);
CREATE INDEX IF NOT EXISTS retention_metrics_cohort_idx ON retention_metrics(retention_cohort);

-- Re-engagement Campaigns
CREATE TABLE IF NOT EXISTS reengagement_campaigns (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  campaign_type TEXT NOT NULL,
  campaign_content TEXT NOT NULL,
  sent_at INTEGER NOT NULL,
  opened_at INTEGER,
  clicked_at INTEGER,
  status TEXT DEFAULT 'sent',
  conversion_date INTEGER,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS reengagement_campaigns_user_id_idx ON reengagement_campaigns(user_id);
CREATE INDEX IF NOT EXISTS reengagement_campaigns_type_idx ON reengagement_campaigns(campaign_type);

-- Personalization Profiles
CREATE TABLE IF NOT EXISTS personalization_profiles (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE,
  preferred_categories TEXT NOT NULL,
  followed_creators TEXT NOT NULL,
  purchase_history TEXT NOT NULL,
  browsing_history TEXT NOT NULL,
  engagement_score REAL DEFAULT 0,
  recommendation_score REAL DEFAULT 0,
  last_updated INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS personalization_profiles_user_id_idx ON personalization_profiles(user_id);

-- AI Recommendations
CREATE TABLE IF NOT EXISTS ai_recommendations (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  recommendation_type TEXT NOT NULL,
  recommendation_id TEXT NOT NULL,
  score REAL NOT NULL,
  reason TEXT NOT NULL,
  displayed INTEGER DEFAULT 0,
  clicked INTEGER DEFAULT 0,
  converted INTEGER DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS ai_recommendations_user_id_idx ON ai_recommendations(user_id);
CREATE INDEX IF NOT EXISTS ai_recommendations_type_idx ON ai_recommendations(recommendation_type);

-- Performance Metrics
CREATE TABLE IF NOT EXISTS performance_metrics (
  id TEXT PRIMARY KEY,
  metric_type TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  response_time REAL NOT NULL,
  status_code INTEGER NOT NULL,
  timestamp INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS performance_metrics_type_idx ON performance_metrics(metric_type);
CREATE INDEX IF NOT EXISTS performance_metrics_endpoint_idx ON performance_metrics(endpoint);
CREATE INDEX IF NOT EXISTS performance_metrics_timestamp_idx ON performance_metrics(timestamp);

-- Scalability Tests
CREATE TABLE IF NOT EXISTS scalability_tests (
  id TEXT PRIMARY KEY,
  test_name TEXT NOT NULL,
  user_count INTEGER NOT NULL,
  concurrent_connections INTEGER NOT NULL,
  avg_response_time REAL NOT NULL,
  p95_response_time REAL NOT NULL,
  p99_response_time REAL NOT NULL,
  error_rate REAL NOT NULL,
  throughput REAL NOT NULL,
  bottleneck TEXT,
  recommendations TEXT,
  test_date INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS scalability_tests_name_idx ON scalability_tests(test_name);
CREATE INDEX IF NOT EXISTS scalability_tests_date_idx ON scalability_tests(test_date);

-- Moderation Events
CREATE TABLE IF NOT EXISTS moderation_events (
  id TEXT PRIMARY KEY,
  content_type TEXT NOT NULL,
  content_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  reported_by TEXT,
  reason TEXT NOT NULL,
  severity TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  moderator_notes TEXT,
  action TEXT,
  action_date INTEGER,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS moderation_events_content_type_idx ON moderation_events(content_type);
CREATE INDEX IF NOT EXISTS moderation_events_user_id_idx ON moderation_events(user_id);
CREATE INDEX IF NOT EXISTS moderation_events_status_idx ON moderation_events(status);

-- Fraud Detection Events
CREATE TABLE IF NOT EXISTS fraud_detection_events (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  risk_score REAL NOT NULL,
  details TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  action TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS fraud_detection_events_user_id_idx ON fraud_detection_events(user_id);
CREATE INDEX IF NOT EXISTS fraud_detection_events_type_idx ON fraud_detection_events(event_type);

-- Creator Growth Metrics
CREATE TABLE IF NOT EXISTS creator_growth_metrics (
  id TEXT PRIMARY KEY,
  creator_id TEXT NOT NULL,
  date TEXT NOT NULL,
  followers INTEGER NOT NULL,
  new_followers INTEGER NOT NULL,
  engagement_rate REAL NOT NULL,
  content_count INTEGER NOT NULL,
  total_views INTEGER NOT NULL,
  total_likes INTEGER NOT NULL,
  total_comments INTEGER NOT NULL,
  total_shares INTEGER NOT NULL,
  revenue REAL NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS creator_growth_metrics_creator_id_idx ON creator_growth_metrics(creator_id);
CREATE INDEX IF NOT EXISTS creator_growth_metrics_date_idx ON creator_growth_metrics(date);

-- Live Shopping Metrics
CREATE TABLE IF NOT EXISTS live_shopping_metrics (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  host_id TEXT NOT NULL,
  date TEXT NOT NULL,
  total_viewers INTEGER NOT NULL,
  peak_viewers INTEGER NOT NULL,
  avg_viewers INTEGER NOT NULL,
  total_purchases INTEGER NOT NULL,
  total_revenue REAL NOT NULL,
  avg_order_value REAL NOT NULL,
  conversion_rate REAL NOT NULL,
  products_sold INTEGER NOT NULL,
  stream_duration INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS live_shopping_metrics_session_id_idx ON live_shopping_metrics(session_id);
CREATE INDEX IF NOT EXISTS live_shopping_metrics_host_id_idx ON live_shopping_metrics(host_id);
CREATE INDEX IF NOT EXISTS live_shopping_metrics_date_idx ON live_shopping_metrics(date);
