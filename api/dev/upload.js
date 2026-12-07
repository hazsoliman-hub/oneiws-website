'use strict';
// Uploads tour files to the private container. Usage: STORAGE_CONNECTION=... node dev/upload.js <folder> [container]
// Works for the real storage account too (it never makes the container public).
const fs = require('fs');
const path = require('path');
const { BlobServiceClient } = require('@azure/storage-blob');
const TYPES = { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.mp4': 'video/mp4', '.vtt': 'text/vtt', '.pdf': 'application/pdf', '.html': 'text/html; charset=utf-8', '.json': 'application/json' };
(async () => {
  const dir = process.argv[2], name = process.argv[3] || 'tour';
  const c = BlobServiceClient.fromConnectionString(process.env.STORAGE_CONNECTION).getContainerClient(name);
  await c.createIfNotExists();
  for (const f of fs.readdirSync(dir)) {
    const type = TYPES[path.extname(f).toLowerCase()];
    if (!type) continue;
    await c.getBlockBlobClient(f).uploadFile(path.join(dir, f), { blobHTTPHeaders: { blobContentType: type, blobCacheControl: 'private, max-age=3600' } });
    console.log('uploaded', f);
  }
})().catch((e) => { console.error(e.message); process.exit(1); });
