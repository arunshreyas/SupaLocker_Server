const nacl = require('tweetnacl')
const bs58 = require("bs58");
const DID = require('../models/DID')

// POST /api/did
// Creates a new DID with Ed25519 keypair
const createDID = async (req, res) => {
  try {
    // Generate Ed25519 keypair (publicKey 32 bytes, secretKey 64 bytes)
    const keyPair = nacl.sign.keyPair();

    // Extract keys
    const publicKeyRaw = keyPair.publicKey;      // Uint8Array(32)
    const privateKeyRaw = keyPair.secretKey;     // Uint8Array(64)

    // Convert to base58 for storage
    const publicKey = bs58.encode(Buffer.from(publicKeyRaw));
    const privateKey = bs58.encode(Buffer.from(privateKeyRaw));

    // DID creation (simple hackathon version)
    const did = `did:key:z${publicKey}`;

    // Save DID record WITHOUT privateKey
    const record = await DID.create({
      did,
      publicKey,
      encryptionKey: null,
      iv: null
    });

    // Return only safe fields
    return res.status(201).json({
      did: record.did,
      publicKey: record.publicKey
    });

  } catch (err) {
    console.error("createDID error:", err);
    return res.status(500).json({ message: "Failed to create DID" });
  }
};
const getDID = async (req, res) => {
    try {
        const did = await DID.findOne(
          { did: req.params.did },
          { privateKey: 0 } // exclude sensitive
        ).lean();
        if (!did) {
            return res.status(404).json({ message: "DID not found" });
        }
        return res.status(200).json(did);
    } catch (err) {
        console.error("getDID error:", err);
        return res.status(500).json({ message: "Failed to get DID" });
    }
}

// GET /api/did
// Returns all DID documents (sanitized)
const listDIDs = async (req, res) => {
  try {
    const dids = await DID.find({}, { privateKey: 0 }).lean();
    return res.status(200).json(dids);
  } catch (err) {
    console.error('listDIDs error:', err);
    return res.status(500).json({ message: 'Failed to list DIDs' });
  }
}

module.exports = { createDID, getDID, listDIDs };
