// File Server Script - Upload, Delete, Preview

// Upload file
document.getElementById('uploadForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const files = document.getElementById('fileInput').files;
  
  if (files.length === 0) {
    alert('Please select a file to upload');
    return;
  }

  const urlParams = new URLSearchParams(window.location.search);
  const dir = urlParams.get('dir') || '.';

  for (const file of files) {
    try {
      const response = await fetch(`/upload?dir=${encodeURIComponent(dir)}`, {
        method: 'POST',
        headers: {
          'X-Filename': file.name
        },
        body: file
      });

      if (response.ok) {
        console.log(`Uploaded: ${file.name}`);
      }
    } catch (err) {
      alert(`Error uploading ${file.name}: ${err.message}`);
    }
  }

  alert(`Uploaded ${files.length} file(s) successfully!`);
  setTimeout(() => location.reload(), 500);
});

// Delete file or folder
async function deleteItem(itemPath, isFolder) {
  if (!confirm(`Are you sure you want to delete this ${isFolder ? 'folder' : 'file'}?`)) {
    return;
  }

  try {
    const response = await fetch('/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `path=${encodeURIComponent(itemPath)}`
    });

    const result = await response.json();
    
    if (result.success) {
      alert('Deleted successfully!');
      setTimeout(() => location.reload(), 300);
    } else {
      alert(`Error: ${result.error}`);
    }
  } catch (err) {
    alert(`Error: ${err.message}`);
  }
}

// Make deleteItem available globally
window.deleteItem = deleteItem;
