/**
 * AI Platform Help Service
 * Helps users navigate platform features and answer questions
 */

export interface HelpTopic {
  id: string;
  title: string;
  description: string;
  category: string;
  keywords: string[];
  content: string;
  relatedTopics: string[];
  views: number;
  helpful: number;
  notHelpful: number;
}

export interface FeatureExplanation {
  featureName: string;
  description: string;
  howToUse: string;
  tips: string[];
  relatedFeatures: string[];
  videoUrl?: string;
}

export interface UserGuide {
  title: string;
  steps: string[];
  tips: string[];
  troubleshooting: Record<string, string>;
  relatedTopics: string[];
}

export interface HelpRequest {
  id: string;
  userId: string;
  question: string;
  category: string;
  timestamp: number;
  response?: string;
  helpful?: boolean;
}

export interface HelpStats {
  totalRequests: number;
  totalViews: number;
  averageHelpfulness: number;
  topQuestions: string[];
  timestamp: number;
}

export class AIPlatformHelpService {
  private helpTopics: Map<string, HelpTopic> = new Map();
  private helpRequests: HelpRequest[] = [];
  private helpStats: HelpStats = {
    totalRequests: 0,
    totalViews: 0,
    averageHelpfulness: 0,
    topQuestions: [],
    timestamp: Date.now(),
  };
  private requestIdCounter: number = 0;
  private topicIdCounter: number = 0;

  constructor() {
    this.initializeDefaultTopics();
  }

  /**
   * Initialize default help topics
   */
  private initializeDefaultTopics(): void {
    const defaultTopics: HelpTopic[] = [
      {
        id: 'topic-1',
        title: 'Getting Started with Myanmarecommerce',
        description: 'Learn the basics of using Myanmarecommerce Social',
        category: 'getting-started',
        keywords: ['signup', 'login', 'profile', 'account'],
        content: 'Welcome to Myanmarecommerce! Here are the basic steps to get started...',
        relatedTopics: ['topic-2', 'topic-3'],
        views: 1000,
        helpful: 850,
        notHelpful: 150,
      },
      {
        id: 'topic-2',
        title: 'Creating and Sharing Content',
        description: 'Learn how to create posts, reels, and share content',
        category: 'content',
        keywords: ['post', 'reel', 'share', 'publish'],
        content: 'To create content, click the Create button and choose your content type...',
        relatedTopics: ['topic-1', 'topic-4'],
        views: 1500,
        helpful: 1200,
        notHelpful: 300,
      },
      {
        id: 'topic-3',
        title: 'Using the Marketplace',
        description: 'Learn how to buy and sell products on Myanmarecommerce',
        category: 'marketplace',
        keywords: ['buy', 'sell', 'product', 'transaction'],
        content: 'The marketplace allows you to buy and sell products...',
        relatedTopics: ['topic-1', 'topic-5'],
        views: 800,
        helpful: 650,
        notHelpful: 150,
      },
      {
        id: 'topic-4',
        title: 'Connecting with Others',
        description: 'Learn how to follow creators, join groups, and connect',
        category: 'social',
        keywords: ['follow', 'friend', 'group', 'community'],
        content: 'Connect with others by following creators and joining groups...',
        relatedTopics: ['topic-2', 'topic-6'],
        views: 900,
        helpful: 750,
        notHelpful: 150,
      },
      {
        id: 'topic-5',
        title: 'Privacy and Security',
        description: 'Learn about privacy settings and account security',
        category: 'security',
        keywords: ['privacy', 'security', 'password', 'data'],
        content: 'Your privacy and security are important to us...',
        relatedTopics: ['topic-1'],
        views: 600,
        helpful: 550,
        notHelpful: 50,
      },
      {
        id: 'topic-6',
        title: 'Troubleshooting Common Issues',
        description: 'Solutions to common problems and issues',
        category: 'troubleshooting',
        keywords: ['error', 'problem', 'issue', 'help'],
        content: 'Here are solutions to common issues...',
        relatedTopics: ['topic-1', 'topic-5'],
        views: 1200,
        helpful: 1000,
        notHelpful: 200,
      },
    ];

    for (const topic of defaultTopics) {
      this.helpTopics.set(topic.id, topic);
    }
  }

  /**
   * Explain a platform feature
   */
  explainFeature(featureName: string): FeatureExplanation {
    const explanations: Record<string, FeatureExplanation> = {
      posts: {
        featureName: 'Posts',
        description: 'Share text, images, and videos with your followers',
        howToUse: 'Click Create > Post, write your content, and click Share',
        tips: [
          'Use hashtags to reach more people',
          'Post at peak hours for better engagement',
          'Include images for higher engagement',
        ],
        relatedFeatures: ['reels', 'stories'],
        videoUrl: 'https://example.com/posts-tutorial',
      },
      reels: {
        featureName: 'Reels',
        description: 'Create and share short-form video content',
        howToUse: 'Click Create > Reel, record or upload a video, add effects, and share',
        tips: [
          'Keep videos between 15-60 seconds',
          'Use trending music and sounds',
          'Add captions for accessibility',
        ],
        relatedFeatures: ['posts', 'stories'],
        videoUrl: 'https://example.com/reels-tutorial',
      },
      marketplace: {
        featureName: 'Marketplace',
        description: 'Buy and sell products with other users',
        howToUse: 'Browse products, add to cart, checkout, or list your own products',
        tips: [
          'Use clear product photos',
          'Write detailed descriptions',
          'Respond quickly to inquiries',
        ],
        relatedFeatures: ['shops', 'reviews'],
      },
      groups: {
        featureName: 'Groups',
        description: 'Join communities with shared interests',
        howToUse: 'Search for groups, click Join, and start participating',
        tips: [
          'Read group rules before posting',
          'Be respectful to other members',
          'Share valuable content',
        ],
        relatedFeatures: ['pages', 'creators'],
      },
      chat: {
        featureName: 'Chat',
        description: 'Send direct messages to other users',
        howToUse: 'Click Messages, select a user, and start chatting',
        tips: [
          'Use emojis to express yourself',
          'Share media in conversations',
          'Enable notifications for important chats',
        ],
        relatedFeatures: ['groups', 'notifications'],
      },
    };

    return (
      explanations[featureName.toLowerCase()] || {
        featureName,
        description: 'Feature information not available',
        howToUse: 'Please contact support for more information',
        tips: [],
        relatedFeatures: [],
      }
    );
  }

  /**
   * Guide user through a feature
   */
  guideUser(userId: string, featureName: string): UserGuide {
    const guides: Record<string, UserGuide> = {
      'create-post': {
        title: 'How to Create a Post',
        steps: [
          'Click the Create button in the navigation',
          'Select Post from the options',
          'Write your content in the text field',
          'Add images or videos (optional)',
          'Add hashtags and mentions',
          'Click Share to publish',
        ],
        tips: [
          'Use clear and engaging language',
          'Include relevant hashtags',
          'Post when your audience is active',
        ],
        troubleshooting: {
          'Cannot upload image': 'Check file size (max 10MB) and format (JPG, PNG)',
          'Post not appearing': 'Wait a few moments for the post to process',
          'Cannot add hashtags': 'Hashtags must start with # and be separated by spaces',
        },
        relatedTopics: ['topic-2'],
      },
      'buy-product': {
        title: 'How to Buy a Product',
        steps: [
          'Go to the Marketplace',
          'Search for the product you want',
          'Click on the product to view details',
          'Click Add to Cart',
          'Review your cart',
          'Click Checkout',
          'Enter shipping and payment information',
          'Confirm your order',
        ],
        tips: [
          'Check seller ratings before buying',
          'Read product reviews',
          'Ask questions before purchasing',
        ],
        troubleshooting: {
          'Payment failed': 'Check your payment method and try again',
          'Product out of stock': 'Check back later or ask seller for restock date',
          'Cannot find product': 'Try different search terms or browse categories',
        },
        relatedTopics: ['topic-3'],
      },
      'join-group': {
        title: 'How to Join a Group',
        steps: [
          'Go to Groups section',
          'Search for the group you want to join',
          'Click on the group name',
          'Click Join Group',
          'Accept group rules if required',
          'Start participating',
        ],
        tips: [
          'Read group description and rules',
          'Introduce yourself to the community',
          'Be respectful and follow guidelines',
        ],
        troubleshooting: {
          'Cannot find group': 'Try searching with different keywords',
          'Join button not available': 'Group may be private or full',
          'Kicked from group': 'Review group rules and contact moderator',
        },
        relatedTopics: ['topic-4'],
      },
    };

    return (
      guides[featureName.toLowerCase()] || {
        title: `Guide for ${featureName}`,
        steps: ['Please contact support for detailed guidance'],
        tips: [],
        troubleshooting: {},
        relatedTopics: [],
      }
    );
  }

  /**
   * Answer platform questions
   */
  answerPlatformQuestions(question: string): string {
    const lowerQuestion = question.toLowerCase();

    const answers: Record<string, string> = {
      'how do i create an account': 'Click Sign Up, enter your email, create a password, and verify your email.',
      'how do i change my password': 'Go to Settings > Security > Change Password and follow the instructions.',
      'how do i delete my account':
        'Go to Settings > Account > Delete Account. Note: This action is permanent.',
      'how do i report a user': 'Click the three dots on their profile and select Report User.',
      'how do i block a user': 'Click the three dots on their profile and select Block User.',
      'how do i enable notifications': 'Go to Settings > Notifications and toggle on the notifications you want.',
      'how do i verify my account': 'Go to Settings > Verification and follow the verification process.',
      'what is a creator account': 'A creator account gives you access to advanced features for content creation.',
      'how do i monetize my content': 'Enable monetization in Settings > Creator Tools > Monetization.',
      'how do i contact support':
        'Go to Settings > Help & Support > Contact Us or email support@myanmarecommerce.com.',
    };

    for (const [key, answer] of Object.entries(answers)) {
      if (lowerQuestion.includes(key) || key.includes(lowerQuestion)) {
        return answer;
      }
    }

    return 'I could not find an answer to your question. Please contact support for more help.';
  }

  /**
   * Get all help topics
   */
  getHelpTopics(category?: string): HelpTopic[] {
    const topics: HelpTopic[] = [];

    for (const [, topic] of this.helpTopics) {
      if (!category || topic.category === category) {
        topics.push(topic);
      }
    }

    return topics;
  }

  /**
   * Get help topic by ID
   */
  getHelpTopic(topicId: string): HelpTopic | undefined {
    const topic = this.helpTopics.get(topicId);
    if (topic) {
      topic.views++;
    }
    return topic;
  }

  /**
   * Search help topics
   */
  searchHelpTopics(query: string): HelpTopic[] {
    const lowerQuery = query.toLowerCase();
    const results: HelpTopic[] = [];

    for (const [, topic] of this.helpTopics) {
      if (
        topic.title.toLowerCase().includes(lowerQuery) ||
        topic.description.toLowerCase().includes(lowerQuery) ||
        topic.keywords.some((k) => k.includes(lowerQuery))
      ) {
        results.push(topic);
      }
    }

    return results;
  }

  /**
   * Track help request
   */
  trackHelpRequest(userId: string, question: string, category: string = 'general'): HelpRequest {
    const request: HelpRequest = {
      id: `help-${++this.requestIdCounter}`,
      userId,
      question,
      category,
      timestamp: Date.now(),
    };

    this.helpRequests.push(request);
    this.helpStats.totalRequests++;

    // Keep only last 10000 requests
    if (this.helpRequests.length > 10000) {
      this.helpRequests.shift();
    }

    return request;
  }

  /**
   * Mark help request as helpful or not
   */
  markHelpful(requestId: string, helpful: boolean): void {
    const request = this.helpRequests.find((r) => r.id === requestId);
    if (request) {
      request.helpful = helpful;

      // Update topic helpfulness if related
      for (const [, topic] of this.helpTopics) {
        if (request.question.includes(topic.title)) {
          if (helpful) {
            topic.helpful++;
          } else {
            topic.notHelpful++;
          }
        }
      }
    }
  }

  /**
   * Get help statistics
   */
  getHelpStats(): HelpStats {
    let totalHelpful = 0;
    let totalRatings = 0;

    for (const [, topic] of this.helpTopics) {
      totalHelpful += topic.helpful;
      totalRatings += topic.helpful + topic.notHelpful;
    }

    const averageHelpfulness = totalRatings > 0 ? (totalHelpful / totalRatings) * 100 : 0;

    return {
      totalRequests: this.helpStats.totalRequests,
      totalViews: Array.from(this.helpTopics.values()).reduce((sum, t) => sum + t.views, 0),
      averageHelpfulness,
      topQuestions: this.helpRequests
        .slice(-100)
        .map((r) => r.question)
        .slice(0, 10),
      timestamp: Date.now(),
    };
  }

  /**
   * Get help requests for user
   */
  getHelpRequests(userId: string, limit: number = 50): HelpRequest[] {
    return this.helpRequests
      .filter((r) => r.userId === userId)
      .slice(-limit);
  }

  /**
   * Reset all help data
   */
  reset(): void {
    this.helpRequests = [];
    this.requestIdCounter = 0;
    this.helpStats = {
      totalRequests: 0,
      totalViews: 0,
      averageHelpfulness: 0,
      topQuestions: [],
      timestamp: Date.now(),
    };
  }
}
