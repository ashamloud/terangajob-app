const fs = require('fs');
const path = require('path');

// Dynamically resolve sharp or gracefully fail
let sharp;
try {
    sharp = require('sharp');
} catch (e) {
    console.error("sharp module not found. Please install it first using: npm i -D sharp");
    process.exit(1);
}

const assetsDir = path.join(__dirname, 'assets');

async function processImages() {
    const files = fs.readdirSync(assetsDir).filter(f => f.endsWith('.png'));
    
    for (const file of files) {
        const filePath = path.join(assetsDir, file);
        const tempPath = path.join(assetsDir, `temp_${file}`);
        
        try {
            const metadata = await sharp(filePath).metadata();
            const width = metadata.width;
            
            console.log(`Processing ${file}: ${metadata.width}x${metadata.height} -> ${width}x${width}`);
            
            await sharp(filePath)
                .resize({
                    width: width,
                    height: width,
                    fit: sharp.fit.cover,
                    position: sharp.strategy.attention // or 'center'
                })
                .toFile(tempPath);
                
            // Replace original with cropped
            fs.renameSync(tempPath, filePath);
            console.log(`Successfully cropped ${file}`);
        } catch (err) {
            console.error(`Error processing ${file}:`, err);
        }
    }
}

processImages();
