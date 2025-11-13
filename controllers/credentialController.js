const Credential = require("../models/Credential");
const DID = require("../models/DID");
const axios = require("axios");

const createCredential = async (req, res) => {
  try {
    // Defensive: ensure JSON body is present to avoid destructuring on undefined
    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({ message: "Request body required (application/json)" });
    }
    const { ownerDID, cid, docType, safeFields, encryptedFields, vc } = req.body;

    // 1. Validate required fields
    if (!ownerDID || !cid || !docType || !safeFields || !encryptedFields || !vc) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // 2. Validate that ownerDID exists in DID collection
    const didRecord = await DID.findOne({ did: ownerDID });
    if (!didRecord) {
      return res.status(404).json({ message: "Owner DID not found" });
    }

    // 3. Validate CID looks like IPFS CID (simple check)
    if (typeof cid !== "string" || cid.length < 10) {
      return res.status(400).json({ message: "Invalid CID format" });
    }

    // 4. Ensure safeFields is object
    if (typeof safeFields !== "object" || Array.isArray(safeFields)) {
      return res.status(400).json({ message: "safeFields must be an object" });
    }

    // 5. encryptedFields must be a base64 string
    if (typeof encryptedFields !== "string") {
      return res.status(400).json({ message: "encryptedFields must be base64 string" });
    }

    // 6. VC should be a JWT string
    if (typeof vc !== "string" || vc.split(".").length !== 3) {
      return res.status(400).json({ message: "Invalid VC token" });
    }

    // 7. Create credential
    const credential = await Credential.create({
      ownerDID,
      cid,
      docType,
      safeFields,
      encryptedFields,
      vc,
    });

    return res.status(201).json(credential);

  } catch (err) {
    console.error("createCredential error:", err);
    return res.status(500).json({ message: "Failed to create credential", error: err.message });
  }
};
const uploadDocument = async (req, res) => {
  try {
    // Validate body fields provided via multipart form-data
    const { ownerDID } = req.body || {};
    if (!ownerDID || typeof ownerDID !== 'string') {
      return res.status(400).json({ message: "ownerDID is required and must be a string" });
    }

    // Validate uploaded file (must exist and be a PDF)
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }
    if (!req.file.mimetype || !req.file.mimetype.includes('pdf')) {
      return res.status(400).json({ message: "Uploaded file must be a PDF" });
    }

    // Convert file buffer -> base64
    const fileBuffer = req.file.buffer;
    const fileBase64 = fileBuffer.toString("base64");

    // Validate webhook URL
    const n8nURL = process.env.N8N_WEBHOOK_URL;
    if (!n8nURL || !/^https?:\/\//i.test(n8nURL)) {
      return res.status(500).json({ message: "N8N_WEBHOOK_URL is missing or invalid (must start with http:// or https://)" });
    }

    // Build required JSON payload for n8n
    const payload = {
      ownerDID,
      filename: req.file.originalname,
      mimeType: req.file.mimetype,
      fileBase64,
    };

    // Send JSON to n8n with explicit Content-Type and a reasonable timeout
    const response = await axios.post(n8nURL, payload, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 60000,
      validateStatus: () => true, // handle non-2xx below
    });

    // Map non-2xx from n8n to upstream errors with context
    if (response.status < 200 || response.status >= 300) {
      return res.status(502).json({
        message: "Upstream workflow error",
        status: response.status,
        data: response.data,
      });
    }

    const data = response.data || {};

    // Ensure exact success response schema
    return res.status(200).json({
      docType: data.docType || "",
      safeFields: data.safeFields || {},
      sensitiveFields: data.sensitiveFields || {},
      fullText: data.fullText || "",
    });

  } catch (err) {
    // Provide clear error surface including axios nested causes when possible
    console.error("uploadDocument error:", err);
    const status = err.response?.status || 500;
    const detail = err.response?.data || err.message;
    return res.status(status >= 400 && status < 600 ? status : 500).json({ message: "Failed to upload document", error: detail });
  }
};
const getCredentials = async (req, res) => {
  try {
    const credentials = await Credential.find({ ownerDID: req.params.ownerDID });
    return res.status(200).json(credentials);
  } catch (err) {
    console.error("getCredentials error:", err);
    return res.status(500).json({ message: "Failed to get credentials", error: err.message });
  }
}
const getAllCredentials = async (req, res) => {
  try {
    const credentials = await Credential.find();
    return res.status(200).json(credentials);
  } catch (err) {
    console.error("getAllCredentials error:", err);
    return res.status(500).json({ message: "Failed to get all credentials", error: err.message });
  }
}

// Forward RAW PDF buffer to N8N Cloud (no base64). Sets headers and returns normalized JSON.
const uploadDocumentBinary = async (req, res) => {
  try {
    const { ownerDID } = req.body || {};
    if (!ownerDID || typeof ownerDID !== 'string') {
      return res.status(400).json({ message: 'ownerDID is required and must be a string' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    if (!req.file.mimetype || !req.file.mimetype.includes('pdf')) {
      return res.status(400).json({ message: 'Uploaded file must be a PDF' });
    }

    // Ensure the DID exists in the DB without requiring frontend changes.
    // If it's a did:key:z{base58PublicKey}, extract and upsert.
    try {
      const existing = await DID.findOne({ did: ownerDID }).lean();
      if (!existing) {
        let publicKey = null;
        const prefix = 'did:key:z';
        if (ownerDID.startsWith(prefix)) {
          publicKey = ownerDID.slice(prefix.length);
        }
        await DID.create({ did: ownerDID, publicKey, encryptionKey: null, iv: null });
      }
    } catch (e) {
      // Non-fatal: log and continue upload flow
      console.warn('Auto-persist DID failed or skipped:', e?.message || e);
    }

    const n8nURL = process.env.N8N_WEBHOOK_URL;
    if (!n8nURL || !/^https?:\/\//i.test(n8nURL)) {
      return res.status(500).json({ message: 'N8N_WEBHOOK_URL is missing or invalid (must start with http:// or https://)' });
    }

    const pdfBuffer = req.file.buffer;

    const response = await axios.post(n8nURL, pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'X-Owner-DID': ownerDID,
        'X-Filename': req.file.originalname,
      },
      timeout: 60000,
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
      validateStatus: () => true,
    });

    // Passthrough exact status and body from n8n Respond to Webhook
    const ct = response.headers && response.headers['content-type'];
    if (ct) res.set('Content-Type', ct);
    return res.status(response.status).send(response.data);
  } catch (err) {
    console.error('uploadDocumentBinary error:', err);
    const status = err.response?.status || 500;
    const detail = err.response?.data || err.message;
    return res.status(status >= 400 && status < 600 ? status : 500).json({ message: 'Failed to upload document', error: detail });
  }
};

module.exports = { createCredential, uploadDocument, getCredentials, getAllCredentials, uploadDocumentBinary };
