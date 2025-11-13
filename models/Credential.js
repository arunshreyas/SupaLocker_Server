const mongoose = require("mongoose");

const DID_REGEX = /^did:[a-z0-9]+:([A-Za-z0-9._:-]+)$/;

const CredentialSchema = new mongoose.Schema({
  ownerDID: {
    type: String,
    required: true,
    index: true,
    validate: {
      validator: (v) => DID_REGEX.test(v),
      message: "Invalid DID format",
    },
    ref: "DID"
  },

  cid: { 
    type: String, 
    required: true, 
    index: true 
  },

  docType: { 
    type: String, 
    required: true, 
    index: true 
  },

  safeFields: { 
    type: Object, 
    required: true 
  },

  encryptedFields: { 
    type: String, 
    required: true 
  }, 

  vc: { 
    type: String, 
    required: true 
  }, 

  revoked: {
    type: Boolean,
    default: false,
  },

  createdAt: {
    type: Date,
    default: Date.now,
  }
});

module.exports = mongoose.model("Credential", CredentialSchema);
