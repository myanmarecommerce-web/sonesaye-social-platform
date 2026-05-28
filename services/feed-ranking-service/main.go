package main

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"log"
	"math"
	"net/http"
	"os"
	"sort"
	"strconv"
	"sync"
	"time"

	"github.com/go-redis/redis/v8"
	_ "github.com/lib/pq"
)

// ============================================================================
// TYPES
// ============================================================================

type Post struct {
	ID                string    `json:"id"`
	UserID            string    `json:"user_id"`
	Content           string    `json:"content"`
	PostType          string    `json:"post_type"`
	LikeCount         int       `json:"like_count"`
	CommentCount      int       `json:"comment_count"`
	ShareCount        int       `json:"share_count"`
	SaveCount         int       `json:"save_count"`
	ViewCount         int       `json:"view_count"`
	EngagementScore   float64   `json:"engagement_score"`
	TrendingScore     float64   `json:"trending_score"`
	RelevanceScore    float64   `json:"relevance_score"`
	CreatedAt         time.Time `json:"created_at"`
	PublishedAt       time.Time `json:"published_at"`
}

type FeedRequest struct {
	UserID   string `json:"user_id"`
	FeedType string `json:"feed_type"` // following, for_you, trending
	Limit    int    `json:"limit"`
	Offset   int    `json:"offset"`
}

type FeedResponse struct {
	Items   []Post `json:"items"`
	HasMore bool   `json:"has_more"`
	Cursor  string `json:"cursor"`
}

type RankingService struct {
	db    *sql.DB
	redis *redis.Client
	mu    sync.RWMutex
}

// ============================================================================
// CONSTANTS
// ============================================================================

const (
	LIKE_WEIGHT       = 1.0
	COMMENT_WEIGHT    = 2.0
	SHARE_WEIGHT      = 3.0
	SAVE_WEIGHT       = 2.5
	VIEW_WEIGHT       = 0.1
	DECAY_HALF_LIFE   = 24.0 // hours
	TRENDING_THRESHOLD = 10.0
	FEED_CACHE_SIZE   = 1000
	FEED_CACHE_TTL    = 3600 // 1 hour
)

// ============================================================================
// INITIALIZATION
// ============================================================================

func NewRankingService(dbURL string, redisURL string) (*RankingService, error) {
	// Connect to PostgreSQL
	db, err := sql.Open("postgres", dbURL)
	if err != nil {
		return nil, fmt.Errorf("failed to connect to database: %w", err)
	}

	if err := db.Ping(); err != nil {
		return nil, fmt.Errorf("failed to ping database: %w", err)
	}

	// Connect to Redis
	opt, err := redis.ParseURL(redisURL)
	if err != nil {
		return nil, fmt.Errorf("failed to parse redis URL: %w", err)
	}

	redisClient := redis.NewClient(opt)
	if err := redisClient.Ping(context.Background()).Err(); err != nil {
		return nil, fmt.Errorf("failed to connect to redis: %w", err)
	}

	return &RankingService{
		db:    db,
		redis: redisClient,
	}, nil
}

// ============================================================================
// SCORING ALGORITHMS
// ============================================================================

// calculateEngagementScore calculates engagement score for a post
func calculateEngagementScore(post *Post) float64 {
	return float64(post.LikeCount)*LIKE_WEIGHT +
		float64(post.CommentCount)*COMMENT_WEIGHT +
		float64(post.ShareCount)*SHARE_WEIGHT +
		float64(post.SaveCount)*SAVE_WEIGHT +
		float64(post.ViewCount)*VIEW_WEIGHT
}

// calculateTimeDecay calculates time decay factor
func calculateTimeDecay(createdAt time.Time) float64 {
	postAge := time.Since(createdAt).Hours()
	halfLife := DECAY_HALF_LIFE
	return math.Pow(2, -postAge/halfLife)
}

// calculateTrendingScore calculates trending score
func calculateTrendingScore(post *Post) float64 {
	engagementScore := calculateEngagementScore(post)
	timeDecay := calculateTimeDecay(post.CreatedAt)

	postAge := time.Since(post.CreatedAt).Hours()
	var velocity float64
	if postAge > 0 {
		velocity = engagementScore / postAge
	} else {
		velocity = engagementScore
	}

	return velocity * timeDecay
}

// calculateRelevanceScore calculates relevance score based on user preferences
func calculateRelevanceScore(post *Post, userFollowing map[string]bool) float64 {
	relevanceScore := 0.0

	// Following bonus
	if userFollowing[post.UserID] {
		relevanceScore += 50
	}

	// Content length bonus
	contentLength := float64(len(post.Content))
	relevanceScore += math.Min(contentLength/100, 10)

	// Media bonus
	if post.PostType == "video" || post.PostType == "image" {
		relevanceScore += 15
	}

	// Engagement rate bonus
	viewCount := float64(post.ViewCount)
	if viewCount == 0 {
		viewCount = 1
	}
	engagementRate := calculateEngagementScore(post) / viewCount
	relevanceScore += math.Min(engagementRate*10, 20)

	return relevanceScore
}

// calculateFeedScore calculates final feed score
func calculateFeedScore(post *Post, userFollowing map[string]bool, feedType string) float64 {
	engagementScore := calculateEngagementScore(post)
	trendingScore := calculateTrendingScore(post)
	relevanceScore := calculateRelevanceScore(post, userFollowing)
	timeDecay := calculateTimeDecay(post.CreatedAt)

	var finalScore float64

	switch feedType {
	case "following":
		if userFollowing[post.UserID] {
			finalScore = engagementScore * timeDecay * 1.5
		} else {
			finalScore = engagementScore * timeDecay * 0.5
		}

	case "for_you":
		finalScore = engagementScore*0.4 + trendingScore*0.3 + relevanceScore*0.3

	case "trending":
		finalScore = trendingScore*2 + engagementScore*0.5

	default:
		finalScore = engagementScore * timeDecay
	}

	return finalScore
}

// ============================================================================
// FEED GENERATION
// ============================================================================

// generateFollowingFeed generates following feed
func (s *RankingService) generateFollowingFeed(ctx context.Context, userID string, limit int, offset int) (*FeedResponse, error) {
	// Get user's following list
	userFollowing := make(map[string]bool)
	rows, err := s.db.QueryContext(ctx, `
		SELECT following_id FROM user_follows WHERE user_id = $1
	`, userID)
	if err != nil {
		return nil, fmt.Errorf("failed to get following list: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		var followingID string
		if err := rows.Scan(&followingID); err != nil {
			return nil, err
		}
		userFollowing[followingID] = true
	}
	userFollowing[userID] = true // Include own posts

	// Get recent posts from following
	posts, err := s.getPostsFromUsers(ctx, userFollowing, limit+offset)
	if err != nil {
		return nil, err
	}

	// Score and rank posts
	type scoredPost struct {
		post  *Post
		score float64
	}

	scoredPosts := make([]scoredPost, 0, len(posts))
	for _, post := range posts {
		score := calculateFeedScore(post, userFollowing, "following")
		scoredPosts = append(scoredPosts, scoredPost{post, score})
	}

	// Sort by score descending
	sort.Slice(scoredPosts, func(i, j int) bool {
		return scoredPosts[i].score > scoredPosts[j].score
	})

	// Extract posts with pagination
	result := make([]Post, 0, limit)
	for i := offset; i < len(scoredPosts) && i < offset+limit; i++ {
		result = append(result, *scoredPosts[i].post)
	}

	return &FeedResponse{
		Items:   result,
		HasMore: len(scoredPosts) > offset+limit,
		Cursor:  fmt.Sprintf("offset_%d", offset+limit),
	}, nil
}

// generateForYouFeed generates For You feed
func (s *RankingService) generateForYouFeed(ctx context.Context, userID string, limit int, offset int) (*FeedResponse, error) {
	// Get user's engagement history
	engagedPostIDs := make(map[string]bool)
	rows, err := s.db.QueryContext(ctx, `
		SELECT DISTINCT post_id FROM engagements WHERE user_id = $1 LIMIT 100
	`, userID)
	if err != nil {
		return nil, fmt.Errorf("failed to get engagement history: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		var postID string
		if err := rows.Scan(&postID); err != nil {
			return nil, err
		}
		engagedPostIDs[postID] = true
	}

	// Get user's following
	userFollowing := make(map[string]bool)
	rows, err = s.db.QueryContext(ctx, `
		SELECT following_id FROM user_follows WHERE user_id = $1
	`, userID)
	if err != nil {
		return nil, fmt.Errorf("failed to get following list: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		var followingID string
		if err := rows.Scan(&followingID); err != nil {
			return nil, err
		}
		userFollowing[followingID] = true
	}

	// Get candidate posts
	posts, err := s.getUnseenPosts(ctx, engagedPostIDs, limit*5)
	if err != nil {
		return nil, err
	}

	// Score and rank posts
	type scoredPost struct {
		post  *Post
		score float64
	}

	scoredPosts := make([]scoredPost, 0, len(posts))
	for _, post := range posts {
		score := calculateFeedScore(post, userFollowing, "for_you")
		scoredPosts = append(scoredPosts, scoredPost{post, score})
	}

	// Sort by score descending
	sort.Slice(scoredPosts, func(i, j int) bool {
		return scoredPosts[i].score > scoredPosts[j].score
	})

	// Extract posts with pagination
	result := make([]Post, 0, limit)
	for i := offset; i < len(scoredPosts) && i < offset+limit; i++ {
		result = append(result, *scoredPosts[i].post)
	}

	return &FeedResponse{
		Items:   result,
		HasMore: len(scoredPosts) > offset+limit,
		Cursor:  fmt.Sprintf("offset_%d", offset+limit),
	}, nil
}

// generateTrendingFeed generates trending feed
func (s *RankingService) generateTrendingFeed(ctx context.Context, limit int, offset int) (*FeedResponse, error) {
	// Get trending posts
	posts, err := s.getTrendingPosts(ctx, limit+offset)
	if err != nil {
		return nil, err
	}

	// Extract posts with pagination
	result := make([]Post, 0, limit)
	for i := offset; i < len(posts) && i < offset+limit; i++ {
		result = append(result, *posts[i])
	}

	return &FeedResponse{
		Items:   result,
		HasMore: len(posts) > offset+limit,
		Cursor:  fmt.Sprintf("offset_%d", offset+limit),
	}, nil
}

// ============================================================================
// DATABASE QUERIES
// ============================================================================

// getPostsFromUsers gets posts from specific users
func (s *RankingService) getPostsFromUsers(ctx context.Context, userIDs map[string]bool, limit int) ([]*Post, error) {
	userIDList := make([]string, 0, len(userIDs))
	for id := range userIDs {
		userIDList = append(userIDList, id)
	}

	if len(userIDList) == 0 {
		return []*Post{}, nil
	}

	// Build query with placeholders
	query := `
		SELECT id, user_id, content, post_type, like_count, comment_count, 
		       share_count, save_count, view_count, engagement_score, 
		       trending_score, relevance_score, created_at, published_at
		FROM posts
		WHERE user_id = ANY($1) AND is_published = true AND is_deleted = false
		ORDER BY created_at DESC
		LIMIT $2
	`

	rows, err := s.db.QueryContext(ctx, query, userIDList, limit)
	if err != nil {
		return nil, fmt.Errorf("failed to query posts: %w", err)
	}
	defer rows.Close()

	posts := make([]*Post, 0)
	for rows.Next() {
		post := &Post{}
		err := rows.Scan(
			&post.ID, &post.UserID, &post.Content, &post.PostType,
			&post.LikeCount, &post.CommentCount, &post.ShareCount,
			&post.SaveCount, &post.ViewCount, &post.EngagementScore,
			&post.TrendingScore, &post.RelevanceScore, &post.CreatedAt,
			&post.PublishedAt,
		)
		if err != nil {
			return nil, err
		}
		posts = append(posts, post)
	}

	return posts, nil
}

// getUnseenPosts gets posts user hasn't seen
func (s *RankingService) getUnseenPosts(ctx context.Context, seenPostIDs map[string]bool, limit int) ([]*Post, error) {
	seenIDList := make([]string, 0, len(seenPostIDs))
	for id := range seenPostIDs {
		seenIDList = append(seenIDList, id)
	}

	query := `
		SELECT id, user_id, content, post_type, like_count, comment_count, 
		       share_count, save_count, view_count, engagement_score, 
		       trending_score, relevance_score, created_at, published_at
		FROM posts
		WHERE is_published = true AND is_deleted = false
	`

	args := []interface{}{limit}
	if len(seenIDList) > 0 {
		query += ` AND id NOT = ANY($2)`
		args = append(args, seenIDList)
	}

	query += ` ORDER BY engagement_score DESC LIMIT $1`

	rows, err := s.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, fmt.Errorf("failed to query unseen posts: %w", err)
	}
	defer rows.Close()

	posts := make([]*Post, 0)
	for rows.Next() {
		post := &Post{}
		err := rows.Scan(
			&post.ID, &post.UserID, &post.Content, &post.PostType,
			&post.LikeCount, &post.CommentCount, &post.ShareCount,
			&post.SaveCount, &post.ViewCount, &post.EngagementScore,
			&post.TrendingScore, &post.RelevanceScore, &post.CreatedAt,
			&post.PublishedAt,
		)
		if err != nil {
			return nil, err
		}
		posts = append(posts, post)
	}

	return posts, nil
}

// getTrendingPosts gets trending posts
func (s *RankingService) getTrendingPosts(ctx context.Context, limit int) ([]*Post, error) {
	query := `
		SELECT p.id, p.user_id, p.content, p.post_type, p.like_count, p.comment_count, 
		       p.share_count, p.save_count, p.view_count, p.engagement_score, 
		       p.trending_score, p.relevance_score, p.created_at, p.published_at
		FROM posts p
		JOIN trending_posts t ON p.id = t.post_id
		WHERE p.is_published = true AND p.is_deleted = false
		AND t.trending_score > $1
		ORDER BY t.trending_score DESC
		LIMIT $2
	`

	rows, err := s.db.QueryContext(ctx, query, TRENDING_THRESHOLD, limit)
	if err != nil {
		return nil, fmt.Errorf("failed to query trending posts: %w", err)
	}
	defer rows.Close()

	posts := make([]*Post, 0)
	for rows.Next() {
		post := &Post{}
		err := rows.Scan(
			&post.ID, &post.UserID, &post.Content, &post.PostType,
			&post.LikeCount, &post.CommentCount, &post.ShareCount,
			&post.SaveCount, &post.ViewCount, &post.EngagementScore,
			&post.TrendingScore, &post.RelevanceScore, &post.CreatedAt,
			&post.PublishedAt,
		)
		if err != nil {
			return nil, err
		}
		posts = append(posts, post)
	}

	return posts, nil
}

// ============================================================================
// HTTP HANDLERS
// ============================================================================

// handleFeed handles feed requests
func (s *RankingService) handleFeed(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	var req FeedRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request", http.StatusBadRequest)
		return
	}

	var resp *FeedResponse
	var err error

	switch req.FeedType {
	case "following":
		resp, err = s.generateFollowingFeed(ctx, req.UserID, req.Limit, req.Offset)
	case "for_you":
		resp, err = s.generateForYouFeed(ctx, req.UserID, req.Limit, req.Offset)
	case "trending":
		resp, err = s.generateTrendingFeed(ctx, req.Limit, req.Offset)
	default:
		http.Error(w, "Invalid feed type", http.StatusBadRequest)
		return
	}

	if err != nil {
		log.Printf("Error generating feed: %v", err)
		http.Error(w, "Internal server error", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(resp)
}

// handleHealth handles health checks
func (s *RankingService) handleHealth(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{"status": "ok"})
}

// ============================================================================
// MAIN
// ============================================================================

func main() {
	// Get configuration from environment
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		dbURL = "postgresql://postgres:postgres@localhost:5432/myanmarecommerce_social"
	}

	redisURL := os.Getenv("REDIS_URL")
	if redisURL == "" {
		redisURL = "redis://localhost:6379"
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	// Initialize service
	service, err := NewRankingService(dbURL, redisURL)
	if err != nil {
		log.Fatalf("Failed to initialize service: %v", err)
	}

	// Register handlers
	http.HandleFunc("/feed", service.handleFeed)
	http.HandleFunc("/health", service.handleHealth)

	// Start server
	log.Printf("✅ Feed ranking service started on port %s", port)
	if err := http.ListenAndServe(":"+port, nil); err != nil {
		log.Fatalf("Server error: %v", err)
	}
}
