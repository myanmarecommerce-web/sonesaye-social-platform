const fs = require(\x27fs\x27);
let code = fs.readFileSync(\x27dist/index.js\x27, \x27utf8\x27);
const oldQuery = 'SELECT id, "userId", content, "imageUrl", "videoUrl", likes, comments, shares, "createdAt", "updatedAt" FROM posts';
const newQuery = 'SELECT id, user_id as "userId", content, media_urls as "imageUrl", null as "videoUrl", like_count as likes, comment_count as comments, share_count as shares, created_at as "createdAt", updated_at as "updatedAt" FROM posts';
if (code.includes(oldQuery)) {
  code = code.replace(oldQuery, newQuery);
  fs.writeFileSync(\x27dist/index.js\x27, code, \x27utf8\x27);
  console.log(\x27Successfully patched getFeedPosts query in dist/index.js\x27);
} else {
  console.log(\x27Old query not found in dist/index.js\x27);
}
