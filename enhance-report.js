const fs = require('fs');
const path = require('path');

function enhanceReport() {
  const reportPath = './test-result/report/index.html';
  
  if (!fs.existsSync(reportPath)) {
    console.log('Report not found');
    return;
  }

  let html = fs.readFileSync(reportPath, 'utf-8');

  // Tambah custom CSS sederhana untuk video
  const customCSS = `
    <style>
      video {
        width: 100% !important;
        height: auto !important;
        max-width: 100% !important;
        display: block !important;
      }
    </style>
  `;

  // Inject CSS sebelum closing head tag
  html = html.replace('</head>', customCSS + '</head>');

  fs.writeFileSync(reportPath, html);
  console.log('✓ Report enhanced');
}

enhanceReport();

