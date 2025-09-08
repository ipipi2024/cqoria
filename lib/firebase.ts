import { initializeApp, getApps, getApp } from 'firebase/app';
import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject, FirebaseStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Initialize Firebase with proper error handling
let app;
let storage: FirebaseStorage | undefined;

console.log('Firebase config:', firebaseConfig);

try {
  app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  storage = getStorage(app);
  console.log('Firebase initialized successfully');
} catch (error) {
  console.error('Firebase initialization failed:', error);
  // Don't throw here, just log the error
}

export { storage };

export const uploadToFirebase = async (
  fileBuffer: Buffer,
  fileName: string,
  options: {
    folder?: string;
    contentType?: string;
  } = {}
) => {
  try {
    if (!storage) {
      throw new Error('Firebase Storage not initialized. Check your configuration.');
    }

    const { folder = 'cqoria/pdfs', contentType = 'application/pdf' } = options;
    
    // Create a reference to the file location
    const storageRef = ref(storage, `${folder}/${fileName}`);
    
    // Convert buffer to Uint8Array for Firebase
    const uint8Array = new Uint8Array(fileBuffer);
    
    // Set metadata
    const metadata = {
      contentType,
      customMetadata: {
        uploadedAt: new Date().toISOString(),
      },
    };
    
    // Upload the file
    const uploadResult = await uploadBytes(storageRef, uint8Array, metadata);
    
    // Get the download URL
    const downloadURL = await getDownloadURL(uploadResult.ref);
    
    return {
      downloadURL,
      fullPath: uploadResult.ref.fullPath,
      name: uploadResult.ref.name,
      bucket: uploadResult.ref.bucket,
    };
  } catch (error) {
    console.error('Error uploading to Firebase:', error);
    
    if (error instanceof Error) {
      // Handle specific Firebase errors
      if (error.message.includes('storage/unauthorized')) {
        throw new Error('Upload failed: Unauthorized. Please check Firebase rules.');
      } else if (error.message.includes('storage/invalid-format')) {
        throw new Error('Invalid file format. Please upload a PDF file.');
      } else if (error.message.includes('storage/object-not-found')) {
        throw new Error('Upload failed: Storage location not found.');
      } else if (error.message.includes('storage/quota-exceeded')) {
        throw new Error('Upload failed: Storage quota exceeded.');
      }
      
      throw new Error(`Upload failed: ${error.message}`);
    }
    
    throw new Error('Failed to upload file. Please try again.');
  }
};

export const deleteFromFirebase = async (filePath: string) => {
  try {
    if (!storage) {
      throw new Error('Firebase Storage not initialized. Check your configuration.');
    }

    const fileRef = ref(storage, filePath);
    await deleteObject(fileRef);
    return { success: true };
  } catch (error) {
    console.error('Error deleting from Firebase:', error);
    
    if (error instanceof Error) {
      if (error.message.includes('storage/object-not-found')) {
        // File doesn't exist, consider it successfully deleted
        return { success: true };
      }
      throw new Error(`Delete failed: ${error.message}`);
    }
    
    throw new Error('Failed to delete file.');
  }
};