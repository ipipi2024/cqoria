#!/usr/bin/env node

/**
 * Backup Verification Script for Cqoria
 *
 * This script compares your backup files with the live database
 * to ensure data integrity and completeness.
 *
 * Usage: node scripts/verify-backup.js <backup-directory>
 * Example: node scripts/verify-backup.js backups/backup-2025-09-27T15-23-42-236Z
 */

const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config({ path: '.env.local' });

if (!process.env.MONGODB_URI) {
  console.error('❌ Error: MONGODB_URI environment variable is required');
  process.exit(1);
}

// Get backup directory from command line arguments
const backupDir = process.argv[2];
if (!backupDir) {
  console.error('❌ Error: Please provide backup directory path');
  console.error('Usage: node scripts/verify-backup.js <backup-directory>');
  process.exit(1);
}

if (!fs.existsSync(backupDir)) {
  console.error(`❌ Error: Backup directory does not exist: ${backupDir}`);
  process.exit(1);
}

async function loadBackupData(backupDir) {
  console.log('📁 Loading backup data...');
  const backupData = {};

  const files = fs.readdirSync(backupDir).filter(file =>
    file.endsWith('.json') && file !== 'backup-metadata.json'
  );

  for (const file of files) {
    const collectionName = path.basename(file, '.json');
    const filePath = path.join(backupDir, file);

    try {
      const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      backupData[collectionName] = data;
      console.log(`   ✅ Loaded ${data.length} documents from ${collectionName}`);
    } catch (error) {
      console.error(`   ❌ Error loading ${file}:`, error.message);
    }
  }

  return backupData;
}

async function getLiveDatabaseData(db) {
  console.log('🔗 Fetching live database data...');
  const liveData = {};

  const collections = await db.listCollections().toArray();

  for (const collectionInfo of collections) {
    const collectionName = collectionInfo.name;

    // Skip system collections
    if (collectionName.startsWith('system.')) {
      continue;
    }

    try {
      const collection = db.collection(collectionName);
      const documents = await collection.find({}).toArray();
      liveData[collectionName] = documents;
      console.log(`   ✅ Fetched ${documents.length} documents from ${collectionName}`);
    } catch (error) {
      console.error(`   ❌ Error fetching ${collectionName}:`, error.message);
    }
  }

  return liveData;
}

function normalizeDocument(doc) {
  // Create a copy and remove MongoDB internal fields for comparison
  const normalized = JSON.parse(JSON.stringify(doc));

  // Convert ObjectId strings back to consistent format
  if (normalized._id && typeof normalized._id === 'object' && normalized._id.$oid) {
    normalized._id = normalized._id.$oid;
  }

  // Convert dates to consistent format
  for (const key in normalized) {
    if (normalized[key] && typeof normalized[key] === 'object') {
      if (normalized[key].$date) {
        normalized[key] = new Date(normalized[key].$date).toISOString();
      }
    }
  }

  return normalized;
}

function compareCollections(backupDocs, liveDocs, collectionName) {
  console.log(`\n🔍 Comparing collection: ${collectionName}`);

  if (backupDocs.length !== liveDocs.length) {
    console.log(`   ⚠️  Document count mismatch: backup(${backupDocs.length}) vs live(${liveDocs.length})`);
    return false;
  }

  // Create maps for easier comparison
  const backupMap = new Map();
  const liveMap = new Map();

  // Normalize and map backup documents
  backupDocs.forEach(doc => {
    const normalized = normalizeDocument(doc);
    const id = normalized._id?.toString() || JSON.stringify(normalized);
    backupMap.set(id, normalized);
  });

  // Normalize and map live documents
  liveDocs.forEach(doc => {
    const normalized = normalizeDocument(doc);
    const id = normalized._id?.toString() || JSON.stringify(normalized);
    liveMap.set(id, normalized);
  });

  let identical = true;
  let differences = [];

  // Check each backup document against live data
  for (const [id, backupDoc] of backupMap) {
    const liveDoc = liveMap.get(id);

    if (!liveDoc) {
      differences.push(`Document with ID ${id} exists in backup but not in live database`);
      identical = false;
      continue;
    }

    // Deep compare documents
    const backupStr = JSON.stringify(backupDoc, Object.keys(backupDoc).sort());
    const liveStr = JSON.stringify(liveDoc, Object.keys(liveDoc).sort());

    if (backupStr !== liveStr) {
      differences.push(`Document with ID ${id} has different content`);
      identical = false;
    }
  }

  // Check for documents in live that aren't in backup
  for (const [id] of liveMap) {
    if (!backupMap.has(id)) {
      differences.push(`Document with ID ${id} exists in live database but not in backup`);
      identical = false;
    }
  }

  if (identical) {
    console.log(`   ✅ Perfect match: ${backupDocs.length} documents`);
  } else {
    console.log(`   ❌ Found ${differences.length} differences:`);
    differences.slice(0, 5).forEach(diff => {
      console.log(`      - ${diff}`);
    });
    if (differences.length > 5) {
      console.log(`      ... and ${differences.length - 5} more differences`);
    }
  }

  return identical;
}

async function verifyBackup(backupDir) {
  try {
    console.log('🚀 Starting backup verification...');
    console.log(`📁 Backup directory: ${backupDir}`);

    // Load backup metadata
    const metadataPath = path.join(backupDir, 'backup-metadata.json');
    if (fs.existsSync(metadataPath)) {
      const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
      console.log(`📅 Backup created: ${new Date(metadata.backupDate).toLocaleString()}`);
    }

    console.log('\n📡 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    const db = mongoose.connection.db;
    console.log('✅ Connected to MongoDB');

    // Load data
    const backupData = await loadBackupData(backupDir);
    const liveData = await getLiveDatabaseData(db);

    console.log('\n🔍 Starting verification...');

    // Check for collections in backup that don't exist in live database
    const backupCollections = Object.keys(backupData);
    const liveCollections = Object.keys(liveData);

    const missingInLive = backupCollections.filter(col => !liveCollections.includes(col));
    const missingInBackup = liveCollections.filter(col => !backupCollections.includes(col));

    if (missingInLive.length > 0) {
      console.log(`\n⚠️  Collections in backup but missing in live database: ${missingInLive.join(', ')}`);
    }

    if (missingInBackup.length > 0) {
      console.log(`\n⚠️  Collections in live database but missing in backup: ${missingInBackup.join(', ')}`);
    }

    // Compare each collection
    let allMatch = true;
    const collectionsToCheck = new Set([...backupCollections, ...liveCollections]);

    for (const collectionName of collectionsToCheck) {
      const backupDocs = backupData[collectionName] || [];
      const liveDocs = liveData[collectionName] || [];

      const matches = compareCollections(backupDocs, liveDocs, collectionName);
      if (!matches) {
        allMatch = false;
      }
    }

    // Summary
    console.log('\n' + '='.repeat(60));
    if (allMatch && missingInLive.length === 0 && missingInBackup.length === 0) {
      console.log('🎉 VERIFICATION SUCCESSFUL!');
      console.log('✅ Your backup is identical to your live database');
      console.log('✅ All collections match perfectly');
      console.log('✅ All document counts match');
      console.log('✅ All document content is identical');
    } else {
      console.log('⚠️  VERIFICATION ISSUES FOUND');
      console.log('❌ Your backup and live database have differences');
      console.log('🔧 Consider creating a fresh backup if needed');
    }
    console.log('='.repeat(60));

  } catch (error) {
    console.error('\n❌ Verification failed:', error.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Disconnected from MongoDB');
  }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n⏹️  Verification interrupted');
  await mongoose.disconnect();
  process.exit(0);
});

// Run verification
const fullBackupPath = path.resolve(backupDir);
verifyBackup(fullBackupPath);