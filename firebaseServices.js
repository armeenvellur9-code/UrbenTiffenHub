/**
 * Firebase Services
 * Utility functions for common Firebase operations
 * Import these functions in your pages that need Firebase
 */

import { 
  auth, 
  db, 
  realtimeDb, 
  storage 
} from './firebase.js';

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
  sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/12.12.1/firebase-auth.js";

import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  addDoc,
  serverTimestamp,
  onSnapshot,
  arrayUnion,
  arrayRemove
} from "https://www.gstatic.com/firebasejs/12.12.1/firebase-firestore.js";

import {
  ref as dbRef,
  set,
  get,
  update,
  remove,
  onValue,
  push
} from "https://www.gstatic.com/firebasejs/12.12.1/firebase-database.js";

import {
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
  deleteObject
} from "https://www.gstatic.com/firebasejs/12.12.1/firebase-storage.js";

// ==================== AUTHENTICATION ====================

/**
 * Register a new user with email and password
 */
export async function registerUser(email, password, userData) {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Update profile with display name
    if (userData.displayName) {
      await updateProfile(user, {
        displayName: userData.displayName
      });
    }

    // Save additional user data to Firestore
    await setDoc(doc(db, 'users', user.uid), {
      uid: user.uid,
      email: user.email,
      displayName: userData.displayName || '',
      phoneNumber: userData.phoneNumber || '',
      role: userData.role || 'user', // user, homechef, admin
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      ...userData
    });

    return user;
  } catch (error) {
    console.error('❌ Registration error:', error.message);
    throw error;
  }
}

/**
 * Login user with email and password
 */
export async function loginUser(email, password) {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    return userCredential.user;
  } catch (error) {
    console.error('❌ Login error:', error.message);
    throw error;
  }
}

/**
 * Logout current user
 */
export async function logoutUser() {
  try {
    await signOut(auth);
  } catch (error) {
    console.error('❌ Logout error:', error.message);
    throw error;
  }
}

/**
 * Get current authenticated user
 */
export function getCurrentUser() {
  return new Promise((resolve, reject) => {
    onAuthStateChanged(auth, (user) => {
      resolve(user);
    }, reject);
  });
}

/**
 * Send password reset email
 */
export async function sendPasswordReset(email) {
  try {
    await sendPasswordResetEmail(auth, email);
  } catch (error) {
    console.error('❌ Password reset error:', error.message);
    throw error;
  }
}

/**
 * Watch authentication state changes
 */
export function watchAuthState(callback) {
  return onAuthStateChanged(auth, callback);
}

// ==================== FIRESTORE OPERATIONS ====================

/**
 * Get user profile from Firestore
 */
export async function getUserProfile(uid) {
  try {
    const userDoc = await getDoc(doc(db, 'users', uid));
    if (userDoc.exists()) {
      return userDoc.data();
    }
    return null;
  } catch (error) {
    console.error('❌ Error fetching user profile:', error.message);
    throw error;
  }
}

/**
 * Update user profile
 */
export async function updateUserProfile(uid, data) {
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...data,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    console.error('❌ Error updating user profile:', error.message);
    throw error;
  }
}

/**
 * Create a new document in a collection
 */
export async function createDocument(collectionName, data) {
  try {
    const docRef = await addDoc(collection(db, collectionName), {
      ...data,
      createdAt: serverTimestamp()
    });
    return docRef.id;
  } catch (error) {
    console.error(`❌ Error creating document in ${collectionName}:`, error.message);
    throw error;
  }
}

/**
 * Get a specific document
 */
export async function getDocument(collectionName, docId) {
  try {
    const docSnap = await getDoc(doc(db, collectionName, docId));
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() };
    }
    return null;
  } catch (error) {
    console.error(`❌ Error fetching document from ${collectionName}:`, error.message);
    throw error;
  }
}

/**
 * Get all documents from a collection
 */
export async function getAllDocuments(collectionName) {
  try {
    const querySnapshot = await getDocs(collection(db, collectionName));
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error(`❌ Error fetching documents from ${collectionName}:`, error.message);
    throw error;
  }
}

/**
 * Query documents with conditions
 */
export async function queryDocuments(collectionName, conditions) {
  try {
    // conditions should be an array of [field, operator, value]
    // Example: [['role', '==', 'homechef']]
    let q = collection(db, collectionName);
    
    if (Array.isArray(conditions) && conditions.length > 0) {
      const constraints = conditions.map(([field, operator, value]) => 
        where(field, operator, value)
      );
      q = query(q, ...constraints);
    }
    
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error(`❌ Error querying ${collectionName}:`, error.message);
    throw error;
  }
}

/**
 * Update a document
 */
export async function updateDocument(collectionName, docId, data) {
  try {
    await updateDoc(doc(db, collectionName, docId), {
      ...data,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    console.error(`❌ Error updating document in ${collectionName}:`, error.message);
    throw error;
  }
}

/**
 * Delete a document
 */
export async function deleteDocument(collectionName, docId) {
  try {
    await deleteDoc(doc(db, collectionName, docId));
  } catch (error) {
    console.error(`❌ Error deleting document from ${collectionName}:`, error.message);
    throw error;
  }
}

/**
 * Watch a document for real-time changes
 */
export function watchDocument(collectionName, docId, callback) {
  try {
    return onSnapshot(doc(db, collectionName, docId), (doc) => {
      if (doc.exists()) {
        callback({ id: doc.id, ...doc.data() });
      }
    });
  } catch (error) {
    console.error(`❌ Error watching document in ${collectionName}:`, error.message);
  }
}

/**
 * Watch a collection for real-time changes
 */
export function watchCollection(collectionName, callback, conditions = []) {
  try {
    let q = collection(db, collectionName);
    
    if (Array.isArray(conditions) && conditions.length > 0) {
      const constraints = conditions.map(([field, operator, value]) => 
        where(field, operator, value)
      );
      q = query(q, ...constraints);
    }
    
    return onSnapshot(q, (querySnapshot) => {
      const data = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      callback(data);
    });
  } catch (error) {
    console.error(`❌ Error watching collection ${collectionName}:`, error.message);
  }
}

// ==================== REALTIME DATABASE OPERATIONS ====================

/**
 * Set data in Realtime Database
 */
export async function setRealtimeData(path, data) {
  try {
    await set(dbRef(realtimeDb, path), data);
  } catch (error) {
    console.error(`❌ Error setting realtime data at ${path}:`, error.message);
    throw error;
  }
}

/**
 * Get data from Realtime Database
 */
export async function getRealtimeData(path) {
  try {
    const snapshot = await get(dbRef(realtimeDb, path));
    if (snapshot.exists()) {
      return snapshot.val();
    }
    return null;
  } catch (error) {
    console.error(`❌ Error fetching realtime data from ${path}:`, error.message);
    throw error;
  }
}

/**
 * Update data in Realtime Database
 */
export async function updateRealtimeData(path, data) {
  try {
    await update(dbRef(realtimeDb, path), data);
  } catch (error) {
    console.error(`❌ Error updating realtime data at ${path}:`, error.message);
    throw error;
  }
}

/**
 * Delete data from Realtime Database
 */
export async function deleteRealtimeData(path) {
  try {
    await remove(dbRef(realtimeDb, path));
  } catch (error) {
    console.error(`❌ Error deleting realtime data at ${path}:`, error.message);
    throw error;
  }
}

/**
 * Watch Realtime Database path for changes
 */
export function watchRealtimeData(path, callback) {
  try {
    return onValue(dbRef(realtimeDb, path), (snapshot) => {
      callback(snapshot.val());
    });
  } catch (error) {
    console.error(`❌ Error watching realtime data at ${path}:`, error.message);
  }
}

/**
 * Push new data to Realtime Database (generates unique key)
 */
export async function pushRealtimeData(path, data) {
  try {
    const newRef = push(dbRef(realtimeDb, path), data);
    return newRef.key;
  } catch (error) {
    console.error(`❌ Error pushing data to ${path}:`, error.message);
    throw error;
  }
}

// ==================== STORAGE OPERATIONS ====================

/**
 * Upload file to Firebase Storage
 */
export async function uploadFile(filePath, file) {
  try {
    const fileRef = storageRef(storage, filePath);
    const snapshot = await uploadBytes(fileRef, file);
    const downloadURL = await getDownloadURL(snapshot.ref);
    return downloadURL;
  } catch (error) {
    console.error(`❌ Error uploading file to ${filePath}:`, error.message);
    throw error;
  }
}

/**
 * Get download URL for a file
 */
export async function getFileURL(filePath) {
  try {
    const fileRef = storageRef(storage, filePath);
    return await getDownloadURL(fileRef);
  } catch (error) {
    console.error(`❌ Error getting file URL for ${filePath}:`, error.message);
    throw error;
  }
}

/**
 * Delete a file from Storage
 */
export async function deleteFile(filePath) {
  try {
    await deleteObject(storageRef(storage, filePath));
  } catch (error) {
    console.error(`❌ Error deleting file at ${filePath}:`, error.message);
    throw error;
  }
}

// ==================== HELPER FUNCTIONS ====================

/**
 * Add array element to a document
 */
export async function addToArray(collectionName, docId, fieldName, value) {
  try {
    await updateDoc(doc(db, collectionName, docId), {
      [fieldName]: arrayUnion(value),
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    console.error(`❌ Error adding to array:`, error.message);
    throw error;
  }
}

/**
 * Remove array element from a document
 */
export async function removeFromArray(collectionName, docId, fieldName, value) {
  try {
    await updateDoc(doc(db, collectionName, docId), {
      [fieldName]: arrayRemove(value),
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    console.error(`❌ Error removing from array:`, error.message);
    throw error;
  }
}

export default {
  // Auth
  registerUser,
  loginUser,
  logoutUser,
  getCurrentUser,
  sendPasswordReset,
  watchAuthState,
  
  // Firestore
  getUserProfile,
  updateUserProfile,
  createDocument,
  getDocument,
  getAllDocuments,
  queryDocuments,
  updateDocument,
  deleteDocument,
  watchDocument,
  watchCollection,
  addToArray,
  removeFromArray,
  
  // Realtime Database
  setRealtimeData,
  getRealtimeData,
  updateRealtimeData,
  deleteRealtimeData,
  watchRealtimeData,
  pushRealtimeData,
  
  // Storage
  uploadFile,
  getFileURL,
  deleteFile
};
