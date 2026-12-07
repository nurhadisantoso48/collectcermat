const fs = require('fs');
const path = require('path');

class AutoVideoReporter {
  constructor() {
    this.videoMap = [];
  }

  onTestEnd(test, result) {
    const videoAttachment = result.attachments ? result.attachments.find(a => a.name === 'video') : null;
    
    // Extract spec filename without extension (e.g. LoginValidCredentials)
    const specName = path.basename(test.location.file).replace(/\.(spec|test)?\.[jt]s$/, '');
    
    let testName = specName;
    if (test.title && test.title !== 'test' && test.title !== specName) {
      const sanitizedTitle = test.title.replace(/[^a-zA-Z0-9_-]/g, '_');
      testName = specName === 'test' ? sanitizedTitle : `${specName}_${sanitizedTitle}`;
    }

    if (videoAttachment && videoAttachment.path) {
      this.videoMap.push({
        videoPath: videoAttachment.path,
        testName: testName
      });
    }
  }

  onEnd(result) {
    console.log('\n📹 Processing videos...');
    this.renameVideos();
    this.enhanceReport();
  }

  renameVideos() {
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '-');
    const timestamp = `${dateStr}_${timeStr}`;

    const processedDirs = new Set();

    // 1. Rename using collected test details
    if (this.videoMap && this.videoMap.length > 0) {
      this.videoMap.forEach(item => {
        if (fs.existsSync(item.videoPath)) {
          const dir = path.dirname(item.videoPath);
          const newFileName = `${item.testName}_${timestamp}.webm`;
          const newPath = path.join(dir, newFileName);
          try {
            fs.renameSync(item.videoPath, newPath);
            console.log(`✓ Renamed: video.webm → ${newFileName}`);
            processedDirs.add(dir);
          } catch (error) {
            console.error(`✗ Failed to rename video:`, error.message);
          }
        }
      });
    }

    // 2. Fallback folder scanner for any remaining video.webm
    const artifactDir = './test-result/artifacts';
    if (fs.existsSync(artifactDir)) {
      const folders = fs.readdirSync(artifactDir);
      folders.forEach(folder => {
        const folderPath = path.join(artifactDir, folder);
        if (!fs.statSync(folderPath).isDirectory() || processedDirs.has(folderPath)) return;

        const videoPath = path.join(folderPath, 'video.webm');
        if (!fs.existsSync(videoPath)) return;

        // Parse test name from folder name e.g. "login-LoginInvalidPassword-test-chromium"
        let cleanFolder = folder.replace(/-(chromium|firefox|webkit)$/i, '');
        const parts = cleanFolder.split('-');
        
        let testName;
        if (parts.length >= 2) {
          const specName = parts[1].replace(/\.(spec|test)$/i, '');
          const titleParts = parts.slice(2).filter(p => p !== 'test');
          if (titleParts.length > 0) {
            testName = `${specName}_${titleParts.join('_')}`;
          } else {
            testName = specName;
          }
        } else {
          testName = cleanFolder;
        }

        const newFileName = `${testName}_${timestamp}.webm`;
        const newPath = path.join(folderPath, newFileName);

        try {
          fs.renameSync(videoPath, newPath);
          console.log(`✓ Renamed: video.webm → ${newFileName}`);
        } catch (error) {
          console.error(`✗ Failed to rename video in ${folder}:`, error.message);
        }
      });
    }
  }

  enhanceReport() {
    const reportPath = './test-result/report/index.html';
    
    if (!fs.existsSync(reportPath)) {
      console.log('Report not found');
      return;
    }

    let html = fs.readFileSync(reportPath, 'utf-8');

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

    if (!html.includes(customCSS.trim())) {
      html = html.replace('</head>', customCSS + '</head>');
      fs.writeFileSync(reportPath, html);
    }
    console.log('✓ Report enhanced');
  }
}

module.exports = AutoVideoReporter;

