const express = require('express');
const jwt = require('jsonwebtoken');

const router = express.Router();

function resolveScope(req) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (token && process.env.JWT_SECRET) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (decoded && decoded.id) {
        return `user:${decoded.id}`;
      }
    } catch (error) {
      // Ignore invalid token and continue with client scope.
    }
  }

  const clientId = (req.headers['x-client-id'] || req.query.clientId || 'anonymous').toString();
  return `client:${clientId}`;
}

function buildDocId(scope, key) {
  return Buffer.from(`${scope}:${key}`).toString('base64url');
}

router.get('/:key', async (req, res, next) => {
  try {
    const { db } = require('../config/firebase');
    const { key } = req.params;
    const scope = resolveScope(req);

    const docId = buildDocId(scope, key);
    const doc = await db.collection('client_storage').doc(docId).get();

    if (!doc.exists) {
      return res.json({ success: true, value: null });
    }

    const data = doc.data() || {};
    return res.json({ success: true, value: typeof data.value === 'string' ? data.value : null });
  } catch (error) {
    return next(error);
  }
});

router.post('/bulk-get', async (req, res, next) => {
  try {
    const { db } = require('../config/firebase');
    const scope = resolveScope(req);
    const keys = Array.isArray(req.body && req.body.keys) ? req.body.keys : [];

    const result = {};
    await Promise.all(
      keys.map(async (rawKey) => {
        const key = String(rawKey);
        const docId = buildDocId(scope, key);
        const doc = await db.collection('client_storage').doc(docId).get();
        result[key] = doc.exists ? (doc.data().value || null) : null;
      })
    );

    return res.json({ success: true, values: result });
  } catch (error) {
    return next(error);
  }
});

router.put('/:key', async (req, res, next) => {
  try {
    const { db, admin } = require('../config/firebase');
    const { key } = req.params;
    const value = req.body ? req.body.value : null;

    if (typeof value !== 'string') {
      return res.status(400).json({ success: false, message: 'value must be a string' });
    }

    const scope = resolveScope(req);
    const docId = buildDocId(scope, key);
    const now = admin.firestore.FieldValue.serverTimestamp();

    await db.collection('client_storage').doc(docId).set(
      {
        scope,
        key,
        value,
        updatedAt: now,
        createdAt: now
      },
      { merge: true }
    );

    return res.json({ success: true });
  } catch (error) {
    return next(error);
  }
});

router.delete('/:key', async (req, res, next) => {
  try {
    const { db } = require('../config/firebase');
    const { key } = req.params;
    const scope = resolveScope(req);
    const docId = buildDocId(scope, key);

    await db.collection('client_storage').doc(docId).delete();
    return res.json({ success: true });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;