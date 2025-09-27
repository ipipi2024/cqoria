#!/usr/bin/env node

/**
 * Database Backup Script for Cqoria
 *
 * This script creates a complete backup of your MongoDB database by exporting
 * all collections to JSON files with timestamps.
 *
 * Usage: node scripts/backup-database.js
 */

const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config({ path: '.env.local' });

if (!process.env.MONGODB_URI) {
  console.error('❌ Error: MONGODB_URI environment variable is required');
  console.error('Please make sure you have a .env.local file with MONGODB_URI set');
  process.exit(1);
}

// Collection names based on your models
const COLLECTIONS = [
  'users',
  'books',
  'chatsessions',
  'chatbranches',
  'querybranches',
  'chatmessages'
];

async function createBackupDirectory() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupDir = path.join(process.cwd(), 'backups', `backup-${timestamp}`);

  if (!fs.existsSync(path.join(process.cwd(), 'backups'))) {
    fs.mkdirSync(path.join(process.cwd(), 'backups'), { recursive: true });
  }

  fs.mkdirSync(backupDir, { recursive: true });
  return backupDir;
}

async function exportCollection(db, collectionName, backupDir) {
  try {
    console.log(`📦 Backing up collection: ${collectionName}`);

    // Check if collection exists
    const collections = await db.listCollections({ name: collectionName }).toArray();
    if (collections.length === 0) {
      console.log(`⚠️  Collection '${collectionName}' does not exist, skipping...`);
      return;
    }

    const collection = db.collection(collectionName);
    const documents = await collection.find({}).toArray();

    const filePath = path.join(backupDir, `${collectionName}.json`);
    fs.writeFileSync(filePath, JSON.stringify(documents, null, 2));

    console.log(`✅ Exported ${documents.length} documents from ${collectionName}`);
  } catch (error) {
    console.error(`❌ Error backing up ${collectionName}:`, error.message);
  }
}

async function createBackupMetadata(backupDir, collections) {
  const metadata = {
    backupDate: new Date().toISOString(),
    mongodbUri: process.env.MONGODB_URI.replace(/\/\/[^:]+:[^@]+@/, '//***:***@'), // Hide credentials
    collections: collections,
    version: '1.0.0',
    note: 'Full database backup before model changes'
  };

  const metadataPath = path.join(backupDir, 'backup-metadata.json');
  fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2));

  console.log('📋 Created backup metadata');
}

async function createRestoreScript(backupDir) {
  const restoreScript = `#!/usr/bin/env node

/**
 * Restore Script for Database Backup
 *
 * This script restores the database from the backup files in this directory.
 *
 * WARNING: This will overwrite existing data in the database!
 *
 * Usage: node restore-backup.js
 */

const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config({ path: '../../.env.local' });

if (!process.env.MONGODB_URI) {
  console.error('❌ Error: MONGODB_URI environment variable is required');
  process.exit(1);
}

async function restoreDatabase() {
  try {
    console.log('🔄 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    const db = mongoose.connection.db;

    const files = fs.readdirSync(__dirname).filter(file => file.endsWith('.json') && file !== 'backup-metadata.json');

    console.log('⚠️  WARNING: This will overwrite existing data!');
    console.log('📁 Found backup files:', files);

    // Ask for confirmation (in a real scenario you might want to add readline for user input)
    console.log('🚀 Starting restore process...');

    for (const file of files) {
      const collectionName = path.basename(file, '.json');
      const filePath = path.join(__dirname, file);

      console.log(\`📦 Restoring collection: \${collectionName}\`);

      const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));

      if (data.length > 0) {
        // Drop existing collection
        try {
          await db.collection(collectionName).drop();
        } catch (error) {
          // Collection might not exist, that's okay
        }

        // Insert backup data
        await db.collection(collectionName).insertMany(data);
        console.log(\`✅ Restored \${data.length} documents to \${collectionName}\`);
      } else {
        console.log(\`⚠️  No data to restore for \${collectionName}\`);
      }
    }

    console.log('🎉 Database restore completed successfully!');

  } catch (error) {
    console.error('❌ Restore failed:', error);
  } finally {
    await mongoose.disconnect();
  }
}

restoreDatabase();
`;

  const restorePath = path.join(backupDir, 'restore-backup.js');
  fs.writeFileSync(restorePath, restoreScript);

  console.log('🔧 Created restore script');
}

async function main() {
  try {
    console.log('🚀 Starting database backup...');
    console.log('📡 Connecting to MongoDB...');

    await mongoose.connect(process.env.MONGODB_URI);
    const db = mongoose.connection.db;

    console.log('✅ Connected to MongoDB');

    const backupDir = await createBackupDirectory();
    console.log(`📁 Created backup directory: ${backupDir}`);

    // Get list of existing collections
    const existingCollections = await db.listCollections().toArray();
    const existingCollectionNames = existingCollections.map(col => col.name);

    console.log('📋 Found collections:', existingCollectionNames);

    // Backup each collection
    for (const collectionName of COLLECTIONS) {
      await exportCollection(db, collectionName, backupDir);
    }

    // Also backup any additional collections that exist but aren't in our list
    for (const collectionName of existingCollectionNames) {
      if (!COLLECTIONS.includes(collectionName) && !collectionName.startsWith('system.')) {
        console.log(`📦 Found additional collection: ${collectionName}`);
        await exportCollection(db, collectionName, backupDir);
      }
    }

    await createBackupMetadata(backupDir, existingCollectionNames);
    await createRestoreScript(backupDir);

    console.log('\\n🎉 Backup completed successfully!');
    console.log(`📁 Backup location: ${backupDir}`);
    console.log('💾 Files created:');

    const files = fs.readdirSync(backupDir);
    files.forEach(file => {
      const filePath = path.join(backupDir, file);
      const stats = fs.statSync(filePath);
      console.log(`   - ${file} (${(stats.size / 1024).toFixed(2)} KB)`);
    });

    console.log('\\n📖 Next steps:');
    console.log('1. Your database has been backed up safely');
    console.log('2. You can now make your model changes');
    console.log(`3. If needed, restore using: node "${path.join(backupDir, 'restore-backup.js')}"`);

  } catch (error) {
    console.error('❌ Backup failed:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('\\n⏹️  Backup interrupted');
  await mongoose.disconnect();
  process.exit(0);
});

main();