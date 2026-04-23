// Importing necessary modules
const http = require('http');
const url = require('url');
const fs = require('fs');
const path = require('path');
const querystring = require('querystring');

// Port on which the server will create
const PORT = 1800;

// Maps file extension to MIME types
const mimeType = {
  '.ico': 'image/x-icon',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.eot': 'application/vnd.ms-fontobject',
  '.ttf': 'application/font-sfnt',
  '.md': 'text/markdown',
  '.txt': 'text/plain'
};

// File type icons map
const typeIcons = {
  'txt': '📄', 'md': '📝', 'html': '🌐', 'css': '🎨', 'js': '⚙️', 'json': '{}',
  'jpg': '🖼️', 'png': '🖼️', 'gif': '🎬', 'svg': '✨', 'pdf': '📕',
  'mp3': '🎵', 'wav': '🔉', 'zip': '🗜️', 'rar': '🗜️'
};

// Utility: Get file type icon
function getIcon(filename) {
  const ext = path.extname(filename).slice(1).toLowerCase();
  return typeIcons[ext] || '📦';
}

// Utility: Format file size
function formatSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

// Utility: Get safe path (prevent directory traversal)
function getSafePath(requestPath) {
  const sanitized = path.normalize(requestPath).replace(/^(\.\.[\/\\])+/, '');
  let pathname = path.join(__dirname, sanitized);
  
  // Ensure path is within root directory
  const relativePath = path.relative(__dirname, pathname);
  if (relativePath.startsWith('..')) {
    return null;
  }
  return pathname;
}

// Utility: Build directory listing HTML
function buildDirectoryListing(dirPath, relPath) {
  const entries = fs.readdirSync(dirPath, { withFileTypes: true }).sort((a, b) => {
    if (a.isDirectory() !== b.isDirectory()) return b.isDirectory() - a.isDirectory();
    return a.name.localeCompare(b.name);
  });

  let filesHtml = '';
  entries.forEach(entry => {
    const fullPath = path.join(dirPath, entry.name);
    const stats = fs.statSync(fullPath);
    const isDir = entry.isDirectory();
    const href = isDir ? `/?dir=${encodeURIComponent(path.join(relPath, entry.name))}` : `/view?file=${encodeURIComponent(path.join(relPath, entry.name))}`;
    const icon = isDir ? '📁' : getIcon(entry.name);
    const type = isDir ? 'Folder' : path.extname(entry.name).slice(1).toUpperCase() || 'File';
    const size = isDir ? '-' : formatSize(stats.size);
    const modified = stats.mtime.toLocaleString();

    filesHtml += `
    <tr>
      <td class="icon">${icon} <a href="${href}">${escapeHtml(entry.name)}</a></td>
      <td>${type}</td>
      <td>${size}</td>
      <td>${modified}</td>
      <td class="actions">
        ${!isDir ? `<a href="/download?file=${encodeURIComponent(path.join(relPath, entry.name))}" title="Download">⬇️</a>` : ''}
        <a href="javascript:deleteItem('${escapeHtml(path.join(relPath, entry.name))}','${isDir}')" title="Delete">❌</a>
      </td>
    </tr>`;
  });

  return filesHtml;
}

// Utility: Escape HTML
function escapeHtml(text) {
  return text.replace(/[<>&"']/g, m => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[m]));
}

// Utility: Get file preview
function getPreview(filePath, fileContent) {
  const ext = path.extname(filePath).toLowerCase();
  const size = Buffer.byteLength(fileContent);
  
  if (ext === '.md') {
    return `<div class="preview markdown">${escapeHtml(fileContent.toString()).replace(/\n/g, '<br>')}</div>`;
  }
  if (['.js', '.json', '.css', '.html', '.txt'].includes(ext)) {
    return `<pre><code>${escapeHtml(fileContent.toString())}</code></pre>`;
  }
  if (['.png', '.jpg', '.jpeg', '.gif', '.svg'].includes(ext)) {
    return `<img src="/download?file=${encodeURIComponent(path.relative(__dirname, filePath))}" alt="Image" style="max-width:100%">`;
  }
  return `<p>File cannot be previewed (${formatSize(size)}). <a href="/download?file=${encodeURIComponent(path.relative(__dirname, filePath))}">Download</a></p>`;
}

// Creating server
const server = http.createServer((req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const query = parsedUrl.query;

  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // Handle home page with directory browsing
  if (pathname === '/' && req.method === 'GET') {
    const dirParam = query.dir || '.';
    const dirPath = getSafePath(dirParam);
    
    if (!dirPath || !fs.existsSync(dirPath) || !fs.statSync(dirPath).isDirectory()) {
      res.statusCode = 404;
      res.end('<h1>404 - Directory not found</h1>');
      return;
    }

    const breadcrumbs = dirParam === '.' ? '📁 Root' : dirParam.split('/').map((p, i, arr) => 
      `<a href="/?dir=${encodeURIComponent(arr.slice(0, i).join('/') || '.')}">${p}</a>`
    ).join(' / ');

    const filesHtml = buildDirectoryListing(dirPath, dirParam === '.' ? '' : dirParam);
    
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(`<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Static File Server</title>
  <link rel="stylesheet" href="/style.css">
</head>
<body>
  <div class="container">
    <header>
      <h1>📂 File Server</h1>
      <p class="breadcrumb">${breadcrumbs}</p>
    </header>
    
    <div class="upload-section">
      <form id="uploadForm" enctype="multipart/form-data">
        <input type="file" id="fileInput" multiple>
        <button type="submit">📤 Upload File</button>
      </form>
    </div>

    <table class="file-table">
      <thead>
        <tr>
          <th>📄 Name</th>
          <th>Type</th>
          <th>Size</th>
          <th>Modified</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody>
        ${filesHtml}
      </tbody>
    </table>
  </div>

  <script src="/script.js"></script>
</body>
</html>`);
  }

  // Handle file view
  else if (pathname === '/view' && req.method === 'GET') {
    const fileParam = query.file;
    if (!fileParam) {
      res.statusCode = 400;
      res.end('File parameter required');
      return;
    }

    const filePath = getSafePath(fileParam);
    if (!filePath || !fs.existsSync(filePath)) {
      res.statusCode = 404;
      res.end('<h1>404 - File not found</h1>');
      return;
    }

    const fileName = path.basename(filePath);
    const fileContent = fs.readFileSync(filePath);
    const preview = getPreview(filePath, fileContent);
    const backUrl = `/?dir=${encodeURIComponent(path.dirname(fileParam))}`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(`<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${fileName}</title>
  <link rel="stylesheet" href="/style.css">
</head>
<body>
  <div class="container">
    <header>
      <h1>📄 ${escapeHtml(fileName)}</h1>
      <a href="${backUrl}" class="back-link">← Back</a>
    </header>
    
    <div class="file-actions">
      <a href="/download?file=${encodeURIComponent(fileParam)}" class="btn">⬇️ Download</a>
      <a href="javascript:deleteItem('${escapeHtml(fileParam)}',false)" class="btn danger">❌ Delete</a>
    </div>

    <div class="file-preview">
      ${preview}
    </div>
  </div>

  <script src="/script.js"></script>
</body>
</html>`);
  }

  // Handle file download
  else if (pathname === '/download' && req.method === 'GET') {
    const fileParam = query.file;
    if (!fileParam) {
      res.statusCode = 400;
      res.end('File parameter required');
      return;
    }

    const filePath = getSafePath(fileParam);
    if (!filePath || !fs.existsSync(filePath)) {
      res.statusCode = 404;
      res.end('File not found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    res.setHeader('Content-Type', mimeType[ext] || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${path.basename(filePath)}"`);
    res.setHeader('Content-Length', fs.statSync(filePath).size);
    
    const stream = fs.createReadStream(filePath);
    stream.pipe(res);
  }

  // Handle file delete
  else if (pathname === '/delete' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk.toString());
    req.on('end', () => {
      const params = querystring.parse(body);
      const itemPath = getSafePath(params.path);

      if (!itemPath || !fs.existsSync(itemPath)) {
        res.statusCode = 404;
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not found' }));
        return;
      }

      try {
        if (fs.statSync(itemPath).isDirectory()) {
          fs.rmSync(itemPath, { recursive: true, force: true });
        } else {
          fs.unlinkSync(itemPath);
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true }));
      } catch (err) {
        res.statusCode = 500;
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
  }

  // Handle file upload
  else if (pathname === '/upload' && req.method === 'POST') {
    const dirParam = query.dir || '.';
    const dirPath = getSafePath(dirParam);

    if (!dirPath || !fs.existsSync(dirPath) || !fs.statSync(dirPath).isDirectory()) {
      res.statusCode = 404;
      res.end(JSON.stringify({ error: 'Directory not found' }));
      return;
    }

    let body = Buffer.alloc(0);
    req.on('data', chunk => body = Buffer.concat([body, chunk]));
    req.on('end', () => {
      try {
        const filename = req.headers['x-filename'] || 'uploaded_file';
        const filePath = path.join(dirPath, path.basename(filename));
        fs.writeFileSync(filePath, body);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, file: filename }));
      } catch (err) {
        res.statusCode = 500;
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
  }

  // Serve static files
  else if (req.method === 'GET') {
    const filePath = getSafePath(pathname);
    if (filePath && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const ext = path.extname(filePath).toLowerCase();
      res.setHeader('Content-Type', mimeType[ext] || 'application/octet-stream');
      const stream = fs.createReadStream(filePath);
      stream.pipe(res);
    } else {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'text/plain');
      res.end('404 - Not Found');
    }
  } else {
    res.statusCode = 405;
    res.end('Method Not Allowed');
  }
});

server.listen(PORT, () => {
  console.log(`✨ Server running at http://localhost:${PORT}/`);
  console.log(`Press Ctrl+C to stop`);
});
