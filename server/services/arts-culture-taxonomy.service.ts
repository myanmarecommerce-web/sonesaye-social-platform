/**
 * Arts & Culture Taxonomy Service
 *
 * Provides unified taxonomy for all arts and culture content:
 * - Visual Arts (paintings, photography, design, sculpture, illustration, digital art)
 * - Audio (music, songs, albums, performances)
 * - Written (poetry, essays, stories, articles)
 * - Creators (artists, photographers, designers, writers, musicians)
 */

export type ArtCategory = "visual" | "audio" | "written" | "creator" | "collection";

export type VisualArtType =
  | "painting"
  | "photography"
  | "design"
  | "sculpture"
  | "illustration"
  | "digital_art"
  | "mixed_media"
  | "installation";

export type AudioType = "song" | "album" | "performance" | "podcast" | "audiobook" | "composition";

export type WrittenType = "poetry" | "essay" | "story" | "article" | "novel" | "script";

export type CreatorType = "artist" | "photographer" | "designer" | "writer" | "musician" | "curator";

export type ArtStyle =
  | "abstract"
  | "realism"
  | "impressionism"
  | "surrealism"
  | "cubism"
  | "expressionism"
  | "modernism"
  | "contemporary"
  | "traditional"
  | "experimental";

export type ArtMedium =
  | "oil"
  | "acrylic"
  | "watercolor"
  | "digital"
  | "charcoal"
  | "ink"
  | "mixed_media"
  | "photography"
  | "sculpture"
  | "installation"
  | "video"
  | "audio";

export type PhotoGraphyType =
  | "portrait"
  | "landscape"
  | "street"
  | "documentary"
  | "fashion"
  | "wildlife"
  | "macro"
  | "architectural";

export type DesignType =
  | "graphic_design"
  | "ui_ux"
  | "branding"
  | "illustration"
  | "web_design"
  | "product_design"
  | "fashion_design"
  | "interior_design";

export type MusicGenre =
  | "classical"
  | "jazz"
  | "pop"
  | "rock"
  | "hip_hop"
  | "electronic"
  | "folk"
  | "world"
  | "experimental"
  | "traditional";

export type WritingGenre =
  | "poetry"
  | "prose"
  | "drama"
  | "fiction"
  | "non_fiction"
  | "memoir"
  | "essay"
  | "journalism";

export interface ArtsTaxonomyMetadata {
  category: ArtCategory;
  type?: VisualArtType | AudioType | WrittenType | CreatorType;
  style?: ArtStyle;
  medium?: ArtMedium;
  genre?: MusicGenre | WritingGenre;
  photographyType?: PhotoGraphyType;
  designType?: DesignType;
  language?: string;
  creatorId?: string;
  creatorType?: CreatorType;
  tags: string[];
  culturalContext?: string;
  region?: string;
  period?: string;
}

export interface ArtsTaxonomyClassification {
  category: ArtCategory;
  confidence: number;
  type?: string;
  style?: string;
  medium?: string;
  genre?: string;
  suggestedTags: string[];
}

/**
 * Arts & Culture Taxonomy Service
 */
export class ArtsCultureTaxonomyService {
  /**
   * Classify content into arts taxonomy
   */
  classifyContent(
    title: string,
    description: string,
    tags: string[]
  ): ArtsTaxonomyClassification {
    const lowerContent = `${title} ${description} ${tags.join(" ")}`.toLowerCase();

    // Creator Detection (check first to avoid misclassification)
    if (this.isCreator(lowerContent, tags)) {
      return this.classifyCreator(title, description, tags);
    }

    // Visual Art Detection
    if (this.isVisualArt(lowerContent, tags)) {
      return this.classifyVisualArt(title, description, tags);
    }

    // Audio Detection
    if (this.isAudio(lowerContent, tags)) {
      return this.classifyAudio(title, description, tags);
    }

    // Written Detection
    if (this.isWritten(lowerContent, tags)) {
      return this.classifyWritten(title, description, tags);
    }

    // Default classification
    return {
      category: "collection",
      confidence: 0.5,
      suggestedTags: [],
    };
  }

  /**
   * Classify visual art
   */
  private classifyVisualArt(
    title: string,
    description: string,
    tags: string[]
  ): ArtsTaxonomyClassification {
    const content = `${title} ${description}`.toLowerCase();

    let type: VisualArtType = "painting";
    if (content.includes("photograph") || content.includes("photo")) type = "photography";
    if (content.includes("design")) type = "design";
    if (content.includes("sculpture")) type = "sculpture";
    if (content.includes("illustration")) type = "illustration";
    if (content.includes("digital")) type = "digital_art";
    if (content.includes("mixed")) type = "mixed_media";
    if (content.includes("installation")) type = "installation";

    const style = this.detectStyle(content);
    const medium = this.detectMedium(content);

    return {
      category: "visual",
      confidence: 0.85,
      type,
      style,
      medium,
      suggestedTags: this.generateVisualArtTags(type, style, medium),
    };
  }

  /**
   * Classify audio
   */
  private classifyAudio(
    title: string,
    description: string,
    tags: string[]
  ): ArtsTaxonomyClassification {
    const content = `${title} ${description}`.toLowerCase();

    let type: AudioType = "song";
    if (content.includes("album")) type = "album";
    if (content.includes("performance")) type = "performance";
    if (content.includes("podcast")) type = "podcast";
    if (content.includes("audiobook")) type = "audiobook";
    if (content.includes("composition")) type = "composition";

    const genre = this.detectMusicGenre(content);

    return {
      category: "audio",
      confidence: 0.85,
      type,
      genre,
      suggestedTags: this.generateAudioTags(type, genre),
    };
  }

  /**
   * Classify written content
   */
  private classifyWritten(
    title: string,
    description: string,
    tags: string[]
  ): ArtsTaxonomyClassification {
    const content = `${title} ${description}`.toLowerCase();

    let type: WrittenType = "article";
    if (content.includes("poetry") || content.includes("poem")) type = "poetry";
    if (content.includes("essay")) type = "essay";
    if (content.includes("story")) type = "story";
    if (content.includes("novel")) type = "novel";
    if (content.includes("script")) type = "script";

    const genre = this.detectWritingGenre(content);

    return {
      category: "written",
      confidence: 0.85,
      type,
      genre,
      suggestedTags: this.generateWrittenTags(type, genre),
    };
  }

  /**
   * Classify creator
   */
  private classifyCreator(
    title: string,
    description: string,
    tags: string[]
  ): ArtsTaxonomyClassification {
    const content = `${title} ${description}`.toLowerCase();

    let type: CreatorType = "artist";
    if (content.includes("photographer")) type = "photographer";
    if (content.includes("designer")) type = "designer";
    if (content.includes("writer")) type = "writer";
    if (content.includes("musician")) type = "musician";
    if (content.includes("curator")) type = "curator";

    return {
      category: "creator",
      confidence: 0.8,
      type,
      suggestedTags: this.generateCreatorTags(type),
    };
  }

  /**
   * Detect art style
   */
  private detectStyle(content: string): ArtStyle | undefined {
    const styles: ArtStyle[] = [
      "abstract",
      "realism",
      "impressionism",
      "surrealism",
      "cubism",
      "expressionism",
      "modernism",
      "contemporary",
      "traditional",
      "experimental",
    ];

    for (const style of styles) {
      if (content.includes(style)) return style;
    }

    return undefined;
  }

  /**
   * Detect art medium
   */
  private detectMedium(content: string): ArtMedium | undefined {
    const mediums: ArtMedium[] = [
      "oil",
      "acrylic",
      "watercolor",
      "digital",
      "charcoal",
      "ink",
      "mixed_media",
      "photography",
      "sculpture",
      "installation",
      "video",
      "audio",
    ];

    for (const medium of mediums) {
      if (content.includes(medium.replace("_", " "))) return medium;
    }

    return undefined;
  }

  /**
   * Detect music genre
   */
  private detectMusicGenre(content: string): MusicGenre | undefined {
    const genres: MusicGenre[] = [
      "classical",
      "jazz",
      "pop",
      "rock",
      "hip_hop",
      "electronic",
      "folk",
      "world",
      "experimental",
      "traditional",
    ];

    for (const genre of genres) {
      if (content.includes(genre.replace("_", " "))) return genre;
    }

    return undefined;
  }

  /**
   * Detect writing genre
   */
  private detectWritingGenre(content: string): WritingGenre | undefined {
    const genres: WritingGenre[] = [
      "poetry",
      "prose",
      "drama",
      "fiction",
      "non_fiction",
      "memoir",
      "essay",
      "journalism",
    ];

    for (const genre of genres) {
      if (content.includes(genre.replace("_", " "))) return genre;
    }

    return undefined;
  }

  /**
   * Generate visual art tags
   */
  private generateVisualArtTags(type?: VisualArtType, style?: ArtStyle, medium?: ArtMedium): string[] {
    const tags: string[] = [];

    if (type) tags.push(`visual-${type}`);
    if (style) tags.push(`style-${style}`);
    if (medium) tags.push(`medium-${medium}`);

    tags.push("visual-art");
    return tags;
  }

  /**
   * Generate audio tags
   */
  private generateAudioTags(type?: AudioType, genre?: MusicGenre): string[] {
    const tags: string[] = [];

    if (type) tags.push(`audio-${type}`);
    if (genre) tags.push(`genre-${genre}`);

    tags.push("audio");
    return tags;
  }

  /**
   * Generate written tags
   */
  private generateWrittenTags(type?: WrittenType, genre?: WritingGenre): string[] {
    const tags: string[] = [];

    if (type) tags.push(`written-${type}`);
    if (genre) tags.push(`genre-${genre}`);

    tags.push("written");
    return tags;
  }

  /**
   * Generate creator tags
   */
  private generateCreatorTags(type?: CreatorType): string[] {
    const tags: string[] = [];

    if (type) tags.push(`creator-${type}`);

    tags.push("creator");
    return tags;
  }

  /**
   * Check if content is visual art
   */
  private isVisualArt(content: string, tags: string[]): boolean {
    const visualKeywords = [
      "paint",
      "photograph",
      "photo",
      "design",
      "sculpture",
      "illustration",
      "digital art",
      "drawing",
      "artwork",
      "visual",
      "gallery",
      "exhibition",
    ];

    return visualKeywords.some((kw) => content.includes(kw)) || tags.some((t) => t.includes("visual"));
  }

  /**
   * Check if content is audio
   */
  private isAudio(content: string, tags: string[]): boolean {
    const audioKeywords = [
      "music",
      "song",
      "album",
      "performance",
      "podcast",
      "audiobook",
      "composition",
      "audio",
      "musician",
    ];

    return audioKeywords.some((kw) => content.includes(kw)) || tags.some((t) => t.includes("audio"));
  }

  /**
   * Check if content is written
   */
  private isWritten(content: string, tags: string[]): boolean {
    const writtenKeywords = [
      "poetry",
      "poem",
      "essay",
      "story",
      "article",
      "novel",
      "script",
      "writing",
      "writer",
      "literature",
    ];

    return writtenKeywords.some((kw) => content.includes(kw)) || tags.some((t) => t.includes("written"));
  }

  /**
   * Check if content is creator profile
   */
  private isCreator(content: string, tags: string[]): boolean {
    const creatorKeywords = [
      "artist",
      "photographer",
      "designer",
      "writer",
      "musician",
      "curator",
      "creator",
      "portfolio",
      "profile",
    ];

    // Check for explicit creator tags first
    if (tags.some((t) => t.includes("artist") || t.includes("portfolio"))) {
      return true;
    }

    return creatorKeywords.some((kw) => content.includes(kw));
  }

  /**
   * Get all categories
   */
  getAllCategories(): ArtCategory[] {
    return ["visual", "audio", "written", "creator", "collection"];
  }

  /**
   * Get all visual art types
   */
  getAllVisualArtTypes(): VisualArtType[] {
    return [
      "painting",
      "photography",
      "design",
      "sculpture",
      "illustration",
      "digital_art",
      "mixed_media",
      "installation",
    ];
  }

  /**
   * Get all audio types
   */
  getAllAudioTypes(): AudioType[] {
    return ["song", "album", "performance", "podcast", "audiobook", "composition"];
  }

  /**
   * Get all written types
   */
  getAllWrittenTypes(): WrittenType[] {
    return ["poetry", "essay", "story", "article", "novel", "script"];
  }

  /**
   * Get all creator types
   */
  getAllCreatorTypes(): CreatorType[] {
    return ["artist", "photographer", "designer", "writer", "musician", "curator"];
  }

  /**
   * Get all styles
   */
  getAllStyles(): ArtStyle[] {
    return [
      "abstract",
      "realism",
      "impressionism",
      "surrealism",
      "cubism",
      "expressionism",
      "modernism",
      "contemporary",
      "traditional",
      "experimental",
    ];
  }

  /**
   * Get all mediums
   */
  getAllMediums(): ArtMedium[] {
    return [
      "oil",
      "acrylic",
      "watercolor",
      "digital",
      "charcoal",
      "ink",
      "mixed_media",
      "photography",
      "sculpture",
      "installation",
      "video",
      "audio",
    ];
  }

  /**
   * Get all music genres
   */
  getAllMusicGenres(): MusicGenre[] {
    return [
      "classical",
      "jazz",
      "pop",
      "rock",
      "hip_hop",
      "electronic",
      "folk",
      "world",
      "experimental",
      "traditional",
    ];
  }

  /**
   * Get all writing genres
   */
  getAllWritingGenres(): WritingGenre[] {
    return ["poetry", "prose", "drama", "fiction", "non_fiction", "memoir", "essay", "journalism"];
  }

  /**
   * Get all photography types
   */
  getAllPhotographyTypes(): PhotoGraphyType[] {
    return ["portrait", "landscape", "street", "documentary", "fashion", "wildlife", "macro", "architectural"];
  }

  /**
   * Get all design types
   */
  getAllDesignTypes(): DesignType[] {
    return [
      "graphic_design",
      "ui_ux",
      "branding",
      "illustration",
      "web_design",
      "product_design",
      "fashion_design",
      "interior_design",
    ];
  }
}

// Export factory function
export function createArtsCultureTaxonomyService(): ArtsCultureTaxonomyService {
  return new ArtsCultureTaxonomyService();
}
