const fs = require('fs');
const path = require('path');

function renameVideos() {
  const artifactDir = './test-result/artifacts';
  
  if (!fs.existsSync(artifactDir)) {
    console.log('Artifacts directory not found');
    return;
  }

  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];
  const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '-');
  const timestamp = `${dateStr}_${timeStr}`;

  const folders = fs.readdirSync(artifactDir);
  
  folders.forEach(folder => {
    const folderPath = path.join(artifactDir, folder);
    if (!fs.statSync(folderPath).isDirectory()) return;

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

renameVideos();

