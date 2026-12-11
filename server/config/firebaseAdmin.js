import admin from "firebase-admin";
import crypto from "node:crypto";

let firebaseApp = null;
let warnedMissingCredentials = false;

function buildCredentialFromEnv() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    try {
      const parsed = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
      if (parsed.private_key) {
        parsed.private_key = parsed.private_key.replace(/\\n/g, "\n");
      }
      return admin.credential.cert(parsed);
    } catch (error) {
      console.error("Invalid FIREBASE_SERVICE_ACCOUNT_JSON:", error.message);
      return null;
    }
  }

  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n")?.trim();

  if (
    projectId &&
    clientEmail &&
    privateKey &&
    !privateKey.includes("YOUR_PRIVATE_KEY")
  ) {
    return admin.credential.cert({
      projectId,
      clientEmail,
      privateKey,
    });
  }

  return null;
}

export function initFirebaseAdmin() {
  if (firebaseApp) return firebaseApp;
  if (admin.apps.length > 0) {
    firebaseApp = admin.app();
    return firebaseApp;
  }

  const credential = buildCredentialFromEnv();
  if (!credential) {
    if (!warnedMissingCredentials) {
      warnedMissingCredentials = true;
      console.warn(
        "[Firebase Admin] Service account credentials not configured. Auth verification and Storage uploads will be unavailable until configured."
      );
    }
    return null;
  }

  const storageBucket = process.env.FIREBASE_STORAGE_BUCKET?.trim();

  firebaseApp = admin.initializeApp({
    credential,
    ...(storageBucket ? { storageBucket } : {}),
  });

  console.log("[Firebase Admin] Initialized successfully");
  return firebaseApp;
}

export function isFirebaseAdminReady() {
  return Boolean(initFirebaseAdmin());
}

export async function verifyFirebaseIdToken(idToken) {
  const app = initFirebaseAdmin();
  if (!app) {
    const error = new Error(
      "Firebase Admin SDK is not configured on the server."
    );
    error.statusCode = 503;
    throw error;
  }
  return admin.auth(app).verifyIdToken(idToken);
}

export async function uploadResumeToFirebaseStorage(
  fileBuffer,
  originalName,
  userId
) {
  const app = initFirebaseAdmin();
  const bucketName = process.env.FIREBASE_STORAGE_BUCKET?.trim();
  if (!app || !bucketName) {
    return null;
  }

  const bucket = admin.storage(app).bucket(bucketName);
  const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storagePath = `resumes/${userId}/${Date.now()}-${safeName}`;
  const downloadToken = crypto.randomUUID();

  const file = bucket.file(storagePath);
  await file.save(fileBuffer, {
    metadata: {
      contentType: "application/pdf",
      metadata: {
        firebaseStorageDownloadTokens: downloadToken,
        uploadedBy: String(userId),
      },
    },
    resumable: false,
  });

  const encodedPath = encodeURIComponent(storagePath);
  const downloadUrl = `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encodedPath}?alt=media&token=${downloadToken}`;

  return {
    storagePath,
    downloadUrl,
  };
}
