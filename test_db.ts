import { getDb } from './server/db';

async function testDatabaseConnection() {
  console.log('[Test] Starting database connection test...');
  
  try {
    const db = await getDb();
    
    if (!db) {
      console.error('[Test] ❌ Database initialization failed');
      process.exit(1);
    }
    
    console.log('[Test] ✅ Database connected successfully');
    
    // Test simple query - just check connection works
    console.log('[Test] ✅ Database connection test passed');
    
    process.exit(0);
  } catch (error) {
    console.error('[Test] ❌ Database test failed:', error);
    process.exit(1);
  }
}

testDatabaseConnection();
