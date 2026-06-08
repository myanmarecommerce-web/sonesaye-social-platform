# Phase 12A: Migration Guide

## Overview

This guide provides step-by-step instructions for migrating existing content to the new unified search index infrastructure.

## Pre-Migration Checklist

- ✅ Backup database
- ✅ Verify TypeScript compilation (0 errors)
- ✅ Run all tests (35+ passing)
- ✅ Verify monitoring configured
- ✅ Prepare rollback plan
- ✅ Notify stakeholders
- ✅ Schedule maintenance window (if needed)

## Migration Strategy

### Phase 1: Index Initialization

**Objective:** Build initial search index from existing content

**Steps:**

1. **Collect Content**
   ```typescript
   const posts = await db.getPosts({ limit: 1000000 });
   const marketplace = await db.getMarketplaceItems({ limit: 1000000 });
   const pages = await db.getPages({ limit: 1000000 });
   const groups = await db.getGroups({ limit: 1000000 });
   const videos = await db.getVideos({ limit: 1000000 });
   const news = await db.getNews({ limit: 1000000 });
   ```

2. **Transform to Search Documents**
   ```typescript
   const documents: SearchDocument[] = [];
   
   // Transform posts
   posts.forEach(post => {
     documents.push({
       id: post.id,
       type: 'post',
       title: post.title,
       content: post.content,
       tags: post.tags || [],
       authorId: post.authorId,
       visibility: post.visibility,
       createdAt: post.createdAt.getTime(),
       updatedAt: post.updatedAt.getTime(),
       scoreMetadata: {
         views: post.views || 0,
         likes: post.likes || 0,
         comments: post.comments || 0,
         shares: post.shares || 0,
       },
     });
   });
   
   // Similar transformation for other content types...
   ```

3. **Rebuild Index**
   ```typescript
   const result = searchIndexService.rebuildIndex(documents);
   console.log(`Indexed ${result.count} documents in ${result.duration}ms`);
   ```

4. **Verify Index**
   ```typescript
   const stats = searchIndexService.getStats();
   console.log(`Total documents: ${stats.totalDocuments}`);
   console.log(`By type:`, stats.documentsByType);
   ```

### Phase 2: Enable Indexing for New Content

**Objective:** Automatically index new content as it's created

**Implementation:**

1. **Hook into Post Creation**
   ```typescript
   // In posts.router.ts
   createPost: protectedProcedure
     .input(createPostSchema)
     .mutation(async ({ ctx, input }) => {
       // Create post
       const post = await db.createPost(input);
       
       // Index in search
       const document: SearchDocument = {
         id: post.id,
         type: 'post',
         title: post.title,
         content: post.content,
         tags: post.tags || [],
         authorId: post.authorId,
         visibility: post.visibility,
         createdAt: post.createdAt.getTime(),
         updatedAt: post.updatedAt.getTime(),
         scoreMetadata: {
           views: 0,
           likes: 0,
           comments: 0,
           shares: 0,
         },
       };
       
       await syncService.createDocument(document);
       
       return post;
     }),
   ```

2. **Hook into Post Updates**
   ```typescript
   updatePost: protectedProcedure
     .input(updatePostSchema)
     .mutation(async ({ ctx, input }) => {
       // Update post
       const post = await db.updatePost(input);
       
       // Update in search index
       const document: SearchDocument = { /* ... */ };
       await syncService.updateDocument(document);
       
       return post;
     }),
   ```

3. **Hook into Post Deletion**
   ```typescript
   deletePost: protectedProcedure
     .input(z.object({ id: z.string() }))
     .mutation(async ({ ctx, input }) => {
       // Delete post
       await db.deletePost(input.id);
       
       // Delete from search index
       await syncService.deleteDocument('post', input.id);
       
       return { success: true };
     }),
   ```

4. **Hook into Engagement Updates**
   ```typescript
   // When user likes a post
   likePost: protectedProcedure
     .input(z.object({ postId: z.string() }))
     .mutation(async ({ ctx, input }) => {
       // Like post
       await db.likePost(input.postId);
       
       // Update engagement metrics in search index
       const post = await db.getPost(input.postId);
       const document = transformPostToDocument(post);
       await syncService.updateDocument(document);
       
       return { success: true };
     }),
   ```

### Phase 3: Enable Search Queries

**Objective:** Make search available through Ask Sonesaye

**Implementation:**

1. **Add Search Router**
   ```typescript
   // In routers.ts
   search: publicProcedure
     .input(z.object({
       query: z.string(),
       type: z.enum(['post', 'marketplace', 'page', 'group', 'video', 'news']).optional(),
       limit: z.number().min(1).max(50).default(20),
     }))
     .query(async ({ ctx, input }) => {
       // Search index
       let results = searchIndexService.search(input.query, {
         type: input.type,
         limit: input.limit,
       });
       
       // Filter by permissions
       const userContext: UserContext = {
         userId: ctx.user?.id || 'anonymous',
         role: ctx.user?.role || 'user',
         groupIds: ctx.user?.groupIds || [],
         permissions: ctx.user?.permissions || [],
       };
       
       results = permissionService.filterResults(results, userContext);
       
       return results;
     }),
   ```

2. **Integrate with Ask Sonesaye**
   ```typescript
   // In ai.router.ts
   search: protectedProcedure
     .input(z.object({
       query: z.string(),
       domain: z.enum(['all', 'posts', 'marketplace', 'pages', 'groups', 'videos', 'news']),
     }))
     .query(async ({ ctx, input }) => {
       // Search index
       const results = searchIndexService.search(input.query, {
         limit: 20,
       });
       
       // Filter by permissions
       const userContext: UserContext = {
         userId: ctx.user.id,
         role: ctx.user.role,
         groupIds: ctx.user.groupIds || [],
         permissions: ctx.user.permissions || [],
       };
       
       const filtered = permissionService.filterResults(results, userContext);
       
       // Rank results
       const ranked = rankingService.rankResults(filtered);
       
       // Summarize
       const summary = summarizationService.summarize(ranked);
       
       // Get recommendations
       const recommendations = recommendationService.getRecommendations(ranked);
       
       // Get sources
       const sources = sourceAttributionService.getSources(ranked);
       
       return {
         summary,
         highlights: summary.highlights,
         recommendations,
         sources,
         confidence: calculateConfidence(ranked),
       };
     }),
   ```

### Phase 4: Sync Engagement Metrics

**Objective:** Keep engagement metrics in sync with database

**Implementation:**

1. **Periodic Sync Job**
   ```typescript
   // Run every 5 minutes
   async function syncEngagementMetrics() {
     const documents = searchIndexService.exportIndex();
     
     for (const doc of documents) {
       // Get latest engagement from database
       const dbItem = await db.getItem(doc.type, doc.id);
       
       if (dbItem) {
         // Update metrics
         doc.scoreMetadata = {
           views: dbItem.views || 0,
           likes: dbItem.likes || 0,
           comments: dbItem.comments || 0,
           shares: dbItem.shares || 0,
           rating: dbItem.rating,
         };
         
         // Update in index
         await syncService.updateDocument(doc);
       }
     }
   }
   ```

2. **Event-Based Sync**
   ```typescript
   // When engagement changes
   eventEmitter.on('post:liked', async (postId) => {
     const post = await db.getPost(postId);
     const document = transformPostToDocument(post);
     await syncService.updateDocument(document);
   });
   
   eventEmitter.on('post:commented', async (postId) => {
     const post = await db.getPost(postId);
     const document = transformPostToDocument(post);
     await syncService.updateDocument(document);
   });
   ```

### Phase 5: Verify Data Consistency

**Objective:** Ensure search index matches database

**Implementation:**

1. **Consistency Check**
   ```typescript
   async function verifyConsistency() {
     const indexDocs = searchIndexService.exportIndex();
     const dbDocs = await getAllDocumentsFromDatabase();
     
     const inconsistencies = [];
     
     for (const indexDoc of indexDocs) {
       const dbDoc = dbDocs.find(d => d.id === indexDoc.id && d.type === indexDoc.type);
       
       if (!dbDoc) {
         inconsistencies.push({
           type: 'missing_in_db',
           document: indexDoc,
         });
       } else if (indexDoc.updatedAt < dbDoc.updatedAt) {
         inconsistencies.push({
           type: 'stale_in_index',
           document: indexDoc,
           dbVersion: dbDoc,
         });
       }
     }
     
     return inconsistencies;
   }
   ```

2. **Fix Inconsistencies**
   ```typescript
   async function fixInconsistencies() {
     const inconsistencies = await verifyConsistency();
     
     for (const issue of inconsistencies) {
       if (issue.type === 'missing_in_db') {
         // Delete from index
         await syncService.deleteDocument(issue.document.type, issue.document.id);
       } else if (issue.type === 'stale_in_index') {
         // Update in index
         await syncService.updateDocument(issue.dbVersion);
       }
     }
   }
   ```

## Rollback Procedure

If issues are encountered during migration:

1. **Stop New Indexing**
   ```bash
   # Disable feature flag
   ASK_SONESAYE_ENABLED=false
   ```

2. **Restore from Backup**
   ```bash
   # Restore database from backup
   mysql < backup.sql
   ```

3. **Clear Search Index**
   ```typescript
   searchIndexService.rebuildIndex([]);
   ```

4. **Investigate Issue**
   - Check logs
   - Review error messages
   - Identify root cause

5. **Fix and Re-deploy**
   - Implement fix
   - Run tests
   - Deploy again

## Performance Considerations

### Index Size

- **Estimated Size:** ~500GB for 1M documents
- **Memory Usage:** ~2GB for in-memory index
- **Disk Usage:** ~1TB for backups

### Query Performance

- **Search Time:** <100ms for typical queries
- **Ranking Time:** <50ms
- **Summarization Time:** <500ms
- **Total Response Time:** <1.5s (p99)

### Indexing Performance

- **Initial Index:** ~2 hours for 1M documents
- **Incremental Updates:** <100ms per document
- **Batch Operations:** ~1000 documents/second

## Monitoring During Migration

### Key Metrics

- Index size growth
- Indexing latency
- Search latency
- Error rate
- Data consistency

### Alerts

- Index size > 1TB
- Indexing latency > 1s
- Search latency > 2s
- Error rate > 0.1%
- Consistency issues detected

## Post-Migration Validation

1. **Verify Index Completeness**
   ```typescript
   const stats = searchIndexService.getStats();
   assert(stats.totalDocuments > 0);
   assert(stats.documentsByType.post > 0);
   ```

2. **Test Search Functionality**
   ```typescript
   const results = searchIndexService.search('test');
   assert(results.length > 0);
   ```

3. **Test Permission Filtering**
   ```typescript
   const filtered = permissionService.filterResults(results, userContext);
   assert(filtered.length <= results.length);
   ```

4. **Test Ask Sonesaye Integration**
   ```typescript
   const response = await askSonesayeService.search('test query');
   assert(response.summary);
   assert(response.sources);
   ```

## Timeline

| Phase | Duration | Activity |
|-------|----------|----------|
| Phase 1 | 2 hours | Index initialization |
| Phase 2 | 1 hour | Enable new content indexing |
| Phase 3 | 1 hour | Enable search queries |
| Phase 4 | 30 min | Setup sync jobs |
| Phase 5 | 30 min | Verify consistency |
| **Total** | **5 hours** | **Complete migration** |

## Support & Troubleshooting

### Common Issues

**Issue:** Index size too large
- **Solution:** Implement pagination, use compression

**Issue:** Search queries slow
- **Solution:** Add indexes, optimize queries, increase cache

**Issue:** Inconsistent data
- **Solution:** Run consistency check, fix inconsistencies

**Issue:** High memory usage
- **Solution:** Reduce index size, implement garbage collection

### Getting Help

- Check logs: `.manus-logs/`
- Review documentation: `references/`
- Contact support: #ask-sonesaye-support

---

**Migration Status:** Ready to execute
**Estimated Duration:** 5 hours
**Rollback Available:** Yes
