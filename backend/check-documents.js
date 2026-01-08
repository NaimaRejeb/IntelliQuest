// Script de test pour vérifier les documents MongoDB
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Document from './models/Document.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/nlp-project';

async function checkDocuments() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');
    
    const documents = await Document.find({});
    console.log(`\n📊 Total documents in database: ${documents.length}`);
    
    if (documents.length > 0) {
      console.log('\n📄 Documents:');
      documents.forEach((doc, index) => {
        console.log(`\n${index + 1}. ${doc.fileName}`);
        console.log(`   - docId: ${doc.docId}`);
        console.log(`   - userId: ${doc.userId}`);
        console.log(`   - chunks: ${doc.chunksCount}`);
        console.log(`   - status: ${doc.status}`);
        console.log(`   - uploaded: ${doc.uploadedAt}`);
      });
    } else {
      console.log('\n⚠️  No documents found in database');
    }
    
    await mongoose.disconnect();
    console.log('\n✅ Disconnected from MongoDB');
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

checkDocuments();
