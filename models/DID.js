const mongoose = require("mongoose");

const didSchema = new mongoose.Schema({
  did: String,
  publicKey: String,
  privateKey: String,
  encryptionKey: String,
  iv: String,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model("DID", didSchema);
