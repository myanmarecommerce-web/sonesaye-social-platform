import { describe, it, expect, beforeEach } from "vitest";
import { SearchIndexService, SearchDocument } from "./search-index.service";
import { IndexSyncService, createIndexSyncService } from "./index-sync.service";
import {
  SearchPermissionFilterService,
  UserContext,
} from "./search-permission-filter.service";

describe("Search Index Infrastructure", () => {
  let indexService: SearchIndexService;
  let syncService: IndexSyncService;
  let permissionService: SearchPermissionFilterService;

  const mockDocuments: SearchDocument[] = [
    {
      id: "post-1",
      type: "post",
      title: "Getting Started with React",
      content: "React is a JavaScript library for building UIs",
      tags: ["react", "javascript", "tutorial"],
      authorId: "user-1",
      visibility: "public",
      createdAt: Date.now() - 2 * 24 * 60 * 60 * 1000,
      updatedAt: Date.now() - 1 * 24 * 60 * 60 * 1000,
      scoreMetadata: {
        views: 5000,
        likes: 250,
        comments: 50,
        shares: 30,
      },
    },
    {
      id: "product-1",
      type: "marketplace",
      title: "React Book",
      content: "Best-selling React programming book",
      tags: ["react", "book", "programming"],
      authorId: "seller-1",
      visibility: "public",
      createdAt: Date.now() - 7 * 24 * 60 * 60 * 1000,
      updatedAt: Date.now(),
      scoreMetadata: {
        views: 2000,
        likes: 150,
        comments: 20,
        shares: 10,
        rating: 4.8,
      },
      category: "books",
      price: 49.99,
    },
    {
      id: "video-1",
      type: "video",
      title: "React Tutorial for Beginners",
      content: "Complete React tutorial from scratch",
      tags: ["react", "tutorial", "video"],
      authorId: "creator-1",
      visibility: "public",
      createdAt: Date.now() - 3 * 24 * 60 * 60 * 1000,
      updatedAt: Date.now(),
      scoreMetadata: {
        views: 15000,
        likes: 800,
        comments: 200,
        shares: 100,
      },
      duration: 3600,
    },
    {
      id: "private-post-1",
      type: "post",
      title: "Private Notes",
      content: "My personal notes",
      tags: ["private"],
      authorId: "user-2",
      visibility: "private",
      createdAt: Date.now(),
      updatedAt: Date.now(),
      scoreMetadata: {
        views: 0,
        likes: 0,
        comments: 0,
        shares: 0,
      },
    },
    {
      id: "group-post-1",
      type: "post",
      title: "Group Discussion",
      content: "Discussion for group members",
      tags: ["group"],
      authorId: "user-3",
      visibility: "group",
      groupId: "group-1",
      createdAt: Date.now(),
      updatedAt: Date.now(),
      scoreMetadata: {
        views: 100,
        likes: 20,
        comments: 10,
        shares: 5,
      },
    },
  ];

  const adminContext: UserContext = {
    userId: "admin-1",
    role: "admin",
    groupIds: [],
    permissions: ["*"],
  };

  const userContext: UserContext = {
    userId: "user-1",
    role: "user",
    groupIds: ["group-1"],
    permissions: ["read", "write"],
  };

  beforeEach(() => {
    indexService = new SearchIndexService();
    syncService = createIndexSyncService(indexService);
    permissionService = new SearchPermissionFilterService();
  });

  describe("SearchIndexService", () => {
    it("should index documents", () => {
      mockDocuments.forEach((doc) => {
        const result = indexService.indexDocument(doc);
        expect(result.success).toBe(true);
      });

      const stats = indexService.getStats();
      expect(stats.totalDocuments).toBe(5);
    });

    it("should search documents", () => {
      mockDocuments.forEach((doc) => indexService.indexDocument(doc));

      const results = indexService.search("react", { limit: 10 });
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].title).toContain("React");
    });

    it("should search by type", () => {
      mockDocuments.forEach((doc) => indexService.indexDocument(doc));

      const results = indexService.search("react", { type: "post", limit: 10 });
      expect(results.every((r) => r.type === "post")).toBe(true);
    });

    it("should get documents by type", () => {
      mockDocuments.forEach((doc) => indexService.indexDocument(doc));

      const posts = indexService.getDocumentsByType("post");
      expect(posts.every((p) => p.type === "post")).toBe(true);
    });

    it("should get documents by author", () => {
      mockDocuments.forEach((doc) => indexService.indexDocument(doc));

      const userDocs = indexService.getDocumentsByAuthor("user-1");
      expect(userDocs.every((d) => d.authorId === "user-1")).toBe(true);
    });

    it("should get documents by tag", () => {
      mockDocuments.forEach((doc) => indexService.indexDocument(doc));

      const reactDocs = indexService.getDocumentsByTag("react");
      expect(reactDocs.length).toBeGreaterThan(0);
      expect(reactDocs.every((d) => d.tags.includes("react"))).toBe(true);
    });

    it("should update documents", () => {
      indexService.indexDocument(mockDocuments[0]);

      const updated = { ...mockDocuments[0], title: "Updated Title" };
      const result = indexService.updateDocument(updated);

      expect(result.success).toBe(true);

      const retrieved = indexService.search("Updated Title");
      expect(retrieved[0].title).toBe("Updated Title");
    });

    it("should delete documents", () => {
      indexService.indexDocument(mockDocuments[0]);

      const result = indexService.deleteDocument("post", "post-1");
      expect(result.success).toBe(true);

      const stats = indexService.getStats();
      expect(stats.totalDocuments).toBe(0);
    });

    it("should rebuild index", () => {
      const result = indexService.rebuildIndex(mockDocuments);

      expect(result.success).toBe(true);
      expect(result.count).toBe(5);

      const stats = indexService.getStats();
      expect(stats.totalDocuments).toBe(5);
    });

    it("should export and import index", () => {
      mockDocuments.forEach((doc) => indexService.indexDocument(doc));

      const exported = indexService.exportIndex();
      expect(exported.length).toBe(5);

      const newService = new SearchIndexService();
      const result = newService.importIndex(exported);
      expect(result.success).toBe(true);
      expect(result.count).toBe(5);
    });

    it("should queue and process documents", () => {
      mockDocuments.forEach((doc) => indexService.queueDocument(doc));

      expect(indexService.getQueueSize()).toBe(5);

      const result = indexService.processQueue();
      expect(result.processed).toBe(5);
      expect(indexService.getQueueSize()).toBe(0);
    });

    it("should calculate index statistics", () => {
      mockDocuments.forEach((doc) => indexService.indexDocument(doc));

      const stats = indexService.getStats();
      expect(stats.totalDocuments).toBe(5);
      expect(stats.documentsByType.post).toBe(3);
      expect(stats.documentsByType.marketplace).toBe(1);
      expect(stats.documentsByType.video).toBe(1);
      expect(stats.indexSize).toBeGreaterThan(0);
    });
  });

  describe("IndexSyncService", () => {
    it("should create documents", async () => {
      const result = await syncService.createDocument(mockDocuments[0]);

      expect(result.status).toBe("completed");
      expect(result.success).toBe(true);
    });

    it("should update documents", async () => {
      await syncService.createDocument(mockDocuments[0]);

      const updated = { ...mockDocuments[0], title: "Updated" };
      const result = await syncService.updateDocument(updated);

      expect(result.status).toBe("completed");
      expect(result.success).toBe(true);
    });

    it("should delete documents", async () => {
      await syncService.createDocument(mockDocuments[0]);

      const result = await syncService.deleteDocument("post", "post-1");
      expect(result.status).toBe("completed");
      expect(result.success).toBe(true);
    });

    it("should rebuild index", async () => {
      const result = await syncService.rebuildIndex(mockDocuments);

      expect(result.status).toBe("completed");
      expect(result.success).toBe(true);
    });

    it("should batch create documents", async () => {
      const results = await syncService.batchCreateDocuments(mockDocuments);

      expect(results.length).toBe(5);
      expect(results.every((r) => r.status === "completed")).toBe(true);
    });

    it("should track sync statistics", async () => {
      await syncService.createDocument(mockDocuments[0]);

      const stats = syncService.getStats();
      expect(stats.totalOperations).toBe(1);
      expect(stats.completedOperations).toBe(1);
    });

    it("should maintain operation history", async () => {
      await syncService.createDocument(mockDocuments[0]);
      await syncService.updateDocument(mockDocuments[0]);

      const history = syncService.getOperationHistory();
      expect(history.length).toBe(2);
    });

    it("should filter operations by type", async () => {
      await syncService.createDocument(mockDocuments[0]);
      await syncService.updateDocument(mockDocuments[0]);

      const creates = syncService.getOperationsByType("create");
      expect(creates.length).toBe(1);
    });
  });

  describe("SearchPermissionFilterService", () => {
    beforeEach(() => {
      mockDocuments.forEach((doc) => indexService.indexDocument(doc));
    });

    it("should allow admin access to all documents", () => {
      const results = indexService.exportIndex();
      const filtered = permissionService.filterResults(results, adminContext);

      expect(filtered.length).toBe(5);
    });

    it("should filter public documents for regular users", () => {
      const results = indexService.exportIndex();
      const filtered = permissionService.filterResults(results, userContext);

      const publicDocs = filtered.filter((d) => d.visibility === "public");
      expect(publicDocs.length).toBeGreaterThan(0);
    });

    it("should not show private documents to other users", () => {
      const results = indexService.exportIndex();
      const filtered = permissionService.filterResults(results, userContext);

      const privateToOthers = filtered.filter(
        (d) => d.visibility === "private" && d.authorId !== userContext.userId
      );
      expect(privateToOthers.length).toBe(0);
    });

    it("should allow group members to see group documents", () => {
      const results = indexService.exportIndex();
      const filtered = permissionService.filterResults(results, userContext);

      const groupDocs = filtered.filter((d) => d.visibility === "group");
      expect(groupDocs.length).toBeGreaterThan(0);
    });

    it("should filter by type", () => {
      const results = indexService.exportIndex();
      const filtered = permissionService.filterByType(results, "post");

      expect(filtered.every((d) => d.type === "post")).toBe(true);
    });

    it("should filter by author", () => {
      const results = indexService.exportIndex();
      const filtered = permissionService.filterByAuthor(results, "user-1");

      expect(filtered.every((d) => d.authorId === "user-1")).toBe(true);
    });

    it("should filter by engagement threshold", () => {
      const results = indexService.exportIndex();
      const filtered = permissionService.filterByEngagementThreshold(results, 100);

      expect(filtered.every((d) => d.scoreMetadata.likes >= 100)).toBe(true);
    });

    it("should filter by price range", () => {
      const results = indexService.exportIndex();
      const filtered = permissionService.filterByPriceRange(results, 40, 60);

      expect(filtered.every((d) => !d.price || (d.price >= 40 && d.price <= 60))).toBe(true);
    });

    it("should apply multiple filters", () => {
      const results = indexService.exportIndex();
      const filtered = permissionService.applyMultipleFilters(results, userContext, {
        type: "post",
        visibility: "public",
      });

      expect(filtered.every((d) => d.type === "post" && d.visibility === "public")).toBe(true);
    });

    it("should get filter statistics", () => {
      const results = indexService.exportIndex();
      const stats = permissionService.getFilterStatistics(results, userContext);

      expect(stats.total).toBe(5);
      expect(stats.accessible).toBeGreaterThan(0);
      expect(stats.filtered).toBeGreaterThanOrEqual(0);
    });
  });

  describe("Integration Tests", () => {
    it("should complete full indexing pipeline", async () => {
      // 1. Create documents
      const createResults = await syncService.batchCreateDocuments(mockDocuments);
      expect(createResults.every((r) => r.status === "completed")).toBe(true);

      // 2. Search documents
      const searchResults = indexService.search("react");
      expect(searchResults.length).toBeGreaterThan(0);

      // 3. Filter by permissions
      const filtered = permissionService.filterResults(searchResults, userContext);
      expect(filtered.length).toBeGreaterThan(0);

      // 4. Verify stats
      const stats = indexService.getStats();
      expect(stats.totalDocuments).toBe(5);
    });

    it("should handle index updates and searches", async () => {
      // 1. Index initial documents
      await syncService.createDocument(mockDocuments[0]);

      // 2. Search
      let results = indexService.search("React");
      expect(results.length).toBeGreaterThan(0);

      // 3. Update document
      const updated = { ...mockDocuments[0], title: "Advanced React" };
      await syncService.updateDocument(updated);

      // 4. Search again
      results = indexService.search("Advanced");
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].title).toContain("Advanced");
    });

    it("should maintain consistency across operations", async () => {
      // 1. Create documents
      await syncService.batchCreateDocuments(mockDocuments);

      // 2. Get stats
      const statsAfterCreate = indexService.getStats();

      // 3. Delete one document
      await syncService.deleteDocument("post", "post-1");

      // 4. Verify stats updated
      const statsAfterDelete = indexService.getStats();
      expect(statsAfterDelete.totalDocuments).toBe(statsAfterCreate.totalDocuments - 1);
    });
  });

  describe("Performance & Scalability", () => {
    it("should handle large number of documents", () => {
      const largeDocuments: SearchDocument[] = [];
      for (let i = 0; i < 1000; i++) {
        largeDocuments.push({
          id: `doc-${i}`,
          type: "post",
          title: `Document ${i}`,
          content: `Content for document ${i}`,
          tags: ["test"],
          authorId: `user-${i % 10}`,
          visibility: "public",
          createdAt: Date.now(),
          updatedAt: Date.now(),
          scoreMetadata: {
            views: Math.random() * 10000,
            likes: Math.random() * 1000,
            comments: Math.random() * 100,
            shares: Math.random() * 50,
          },
        });
      }

      const result = indexService.rebuildIndex(largeDocuments);
      expect(result.success).toBe(true);
      expect(result.count).toBe(1000);

      const stats = indexService.getStats();
      expect(stats.totalDocuments).toBe(1000);
    });

    it("should search efficiently", () => {
      const largeDocuments: SearchDocument[] = [];
      for (let i = 0; i < 500; i++) {
        largeDocuments.push({
          id: `doc-${i}`,
          type: "post",
          title: `React Document ${i}`,
          content: `Content about React`,
          tags: ["react"],
          authorId: `user-${i % 10}`,
          visibility: "public",
          createdAt: Date.now(),
          updatedAt: Date.now(),
          scoreMetadata: {
            views: 1000,
            likes: 100,
            comments: 10,
            shares: 5,
          },
        });
      }

      indexService.rebuildIndex(largeDocuments);

      const startTime = Date.now();
      const results = indexService.search("React", { limit: 20 });
      const duration = Date.now() - startTime;

      expect(results.length).toBe(20);
      expect(duration).toBeLessThan(1000); // Should complete in less than 1 second
    });
  });
});
