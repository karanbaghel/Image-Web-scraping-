// // 5th try
// const axios = require("axios");
// const cheerio = require("cheerio");
// const fs = require("fs");
// const path = require("path");
// const { URL } = require("url");
// const sharp = require("sharp");

// class CompleteImageProcessor {
//   constructor() {
//     this.websiteUrl = "";
//     this.downloadFolder = "./downloaded_images";
//     this.webpFolder = "./webp_converted";
//     this.stats = {
//       totalFound: 0,
//       downloaded: 0,
//       skippedWebp: 0,
//       converted: 0,
//       skippedSVG: 0,
//       failed: 0,
//     };
//   }

//   // ✅ STEP 1: Download Image Function
//   async downloadImage(imageUrl) {
//     try {
//       const response = await axios({
//         url: imageUrl,
//         method: "GET",
//         responseType: "arraybuffer",
//         headers: {
//           "User-Agent":
//             "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
//         },
//         timeout: 10000,
//       });

//       const urlObj = new URL(imageUrl);
//       let fileName = path.basename(urlObj.pathname);

//       if (!fileName || fileName === "/") {
//         const ext = imageUrl.split(".").pop().split("?")[0].toLowerCase();
//         const validExt = [
//           "jpg",
//           "jpeg",
//           "png",
//           "gif",
//           "webp",
//           "bmp",
//           "svg",
//         ].includes(ext)
//           ? ext
//           : "jpg";
//         fileName = `image_${Date.now()}_${Math.random()
//           .toString(36)
//           .substr(2, 9)}.${validExt}`;
//       }

//       const filePath = path.join(this.downloadFolder, fileName);
//       fs.writeFileSync(filePath, response.data);

//       return { success: true, filePath, fileName };
//     } catch (error) {
//       return { success: false, error: error.message };
//     }
//   }

//   // ✅ STEP 2: Convert Image to WebP
//   async convertToWebp(inputPath, fileName) {
//     try {
//       const ext = path.extname(fileName).toLowerCase();

//       // SVG ko skip karo
//       if (ext === ".svg") {
//         return { success: false, reason: "SVG file", skipped: true };
//       }

//       // Sirf supported formats ko convert karo
//       const supportedFormats = [
//         ".jpg",
//         ".jpeg",
//         ".png",
//         ".gif",
//         ".bmp",
//         ".tiff",
//         ".tif",
//       ];
//       if (!supportedFormats.includes(ext)) {
//         return {
//           success: false,
//           reason: `Unsupported format: ${ext}`,
//           skipped: true,
//         };
//       }

//       const fileNameWithoutExt = path.basename(
//         fileName,
//         path.extname(fileName)
//       );
//       const outputPath = path.join(
//         this.webpFolder,
//         `${fileNameWithoutExt}.webp`
//       );

//       // Original file size
//       const originalStats = fs.statSync(inputPath);
//       const originalSize = originalStats.size;

//       // Convert to WebP
//       await sharp(inputPath).webp({ quality: 85 }).toFile(outputPath);

//       // WebP file size
//       const webpStats = fs.statSync(outputPath);
//       const webpSize = webpStats.size;
//       const reduction = (
//         ((originalSize - webpSize) / originalSize) *
//         100
//       ).toFixed(2);

//       return {
//         success: true,
//         originalSize,
//         webpSize,
//         reduction: parseFloat(reduction),
//         outputPath,
//       };
//     } catch (error) {
//       return { success: false, reason: error.message };
//     }
//   }

//   // ✅ Main Function: Find and Process Images from Website
//   async processWebsite(url) {
//     this.websiteUrl = url;

//     console.log("🚀 STARTING COMPLETE PROCESS");
//     console.log("=".repeat(60));
//     console.log(`🌐 Website: ${this.websiteUrl}`);
//     console.log("=".repeat(60));

//     // Create folders if they don't exist
//     if (!fs.existsSync(this.downloadFolder)) {
//       fs.mkdirSync(this.downloadFolder, { recursive: true });
//     }
//     if (!fs.existsSync(this.webpFolder)) {
//       fs.mkdirSync(this.webpFolder, { recursive: true });
//     }

//     try {
//       // 🔍 STEP 1: Fetch website and find images
//       console.log("\n📥 STEP 1: DOWNLOADING IMAGES FROM WEBSITE");
//       console.log("─".repeat(40));

//       const response = await axios.get(this.websiteUrl, {
//         headers: {
//           "User-Agent":
//             "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
//         },
//       });

//       const $ = cheerio.load(response.data);
//       const imageTags = $("img");
//       const allImageUrls = new Set();

//       console.log(`Found ${imageTags.length} image tags`);

//       // Collect all image URLs
//       imageTags.each((i, img) => {
//         const $img = $(img);
//         const possibleAttributes = [
//           "src",
//           "data-src",
//           "data-lazy-src",
//           "data-original",
//         ];

//         possibleAttributes.forEach((attr) => {
//           const src = $img.attr(attr);
//           if (src && !src.startsWith("data:")) {
//             allImageUrls.add(src);
//           }
//         });
//       });

//       // Filter out WebP images and get absolute URLs
//       const imagesToDownload = [];

//       for (const imgUrl of allImageUrls) {
//         try {
//           const absoluteUrl = new URL(imgUrl, this.websiteUrl).href;
//           const urlLower = absoluteUrl.toLowerCase();

//           // Skip WebP images
//           if (
//             !urlLower.includes(".webp") &&
//             !urlLower.includes("format=webp")
//           ) {
//             imagesToDownload.push(absoluteUrl);
//           } else {
//             this.stats.skippedWebp++;
//           }
//         } catch (error) {
//           // Skip invalid URLs
//         }
//       }

//       console.log(`Images to download: ${imagesToDownload.length}`);
//       console.log(`WebP images skipped: ${this.stats.skippedWebp}`);

//       // Download all non-WebP images
//       const downloadedFiles = [];

//       for (const imageUrl of imagesToDownload) {
//         console.log(`⬇️  Downloading: ${imageUrl.substring(0, 80)}...`);

//         const result = await this.downloadImage(imageUrl);

//         if (result.success) {
//           this.stats.downloaded++;
//           downloadedFiles.push({
//             path: result.filePath,
//             name: result.fileName,
//           });
//           console.log(`   ✅ Saved as: ${result.fileName}`);
//         } else {
//           this.stats.failed++;
//           console.log(`   ❌ Failed: ${result.error}`);
//         }
//       }

//       console.log(
//         `\n✅ Download Complete: ${this.stats.downloaded} images downloaded`
//       );

//       // ⏳ Wait for 3 seconds
//       console.log("\n⏳ Waiting 3 seconds before conversion...");
//       await new Promise((resolve) => setTimeout(resolve, 3000));

//       // 🔄 STEP 2: Convert to WebP
//       console.log("\n🔄 STEP 2: CONVERTING TO WEBP FORMAT");
//       console.log("─".repeat(40));

//       if (downloadedFiles.length === 0) {
//         console.log("⚠️  No images to convert");
//         return;
//       }

//       console.log(`Processing ${downloadedFiles.length} downloaded images...`);

//       let totalOriginalSize = 0;
//       let totalWebpSize = 0;
//       const conversionResults = [];

//       for (const file of downloadedFiles) {
//         console.log(`🔄 Converting: ${file.name}`);

//         const result = await this.convertToWebp(file.path, file.name);

//         if (result.success) {
//           this.stats.converted++;
//           totalOriginalSize += result.originalSize;
//           totalWebpSize += result.webpSize;

//           conversionResults.push({
//             file: file.name,
//             originalSize: result.originalSize,
//             webpSize: result.webpSize,
//             reduction: result.reduction,
//           });

//           console.log(`   ✅ Converted (${result.reduction}% smaller)`);
//         } else if (result.skipped) {
//           if (result.reason === "SVG file") {
//             this.stats.skippedSVG++;
//             console.log(`   ⏭️  Skipped: SVG file`);
//           } else {
//             console.log(`   ⏭️  Skipped: ${result.reason}`);
//           }
//         } else {
//           this.stats.failed++;
//           console.log(`   ❌ Failed: ${result.reason}`);
//         }
//       }

//       // 📊 Display Final Summary
//       this.displayFinalSummary(
//         totalOriginalSize,
//         totalWebpSize,
//         conversionResults
//       );
//     } catch (error) {
//       console.log(`❌ Error: ${error.message}`);
//     }
//   }

//   // 📊 Display Final Summary
//   displayFinalSummary(totalOriginalSize, totalWebpSize, conversionResults) {
//     console.log("\n" + "=".repeat(60));
//     console.log("📈 FINAL SUMMARY");
//     console.log("=".repeat(60));

//     console.log(`📥 Downloaded: ${this.stats.downloaded} images`);
//     console.log(`🔄 Converted to WebP: ${this.stats.converted} images`);
//     console.log(`⏭️  Skipped (SVG): ${this.stats.skippedSVG}`);
//     console.log(`⏭️  Skipped (WebP): ${this.stats.skippedWebp}`);
//     console.log(`❌ Failed: ${this.stats.failed}`);

//     if (this.stats.converted > 0) {
//       const totalReduction = (
//         ((totalOriginalSize - totalWebpSize) / totalOriginalSize) *
//         100
//       ).toFixed(2);

//       console.log("\n💾 SIZE STATISTICS:");
//       console.log(
//         `📦 Total Original Size: ${this.formatBytes(totalOriginalSize)}`
//       );
//       console.log(`📦 Total WebP Size: ${this.formatBytes(totalWebpSize)}`);
//       console.log(`🎯 Total Space Saved: ${totalReduction}%`);

//       // Show top 5 best compression
//       if (conversionResults.length > 0) {
//         const sortedResults = [...conversionResults].sort(
//           (a, b) => b.reduction - a.reduction
//         );

//         console.log("\n🏆 TOP 5 BEST COMPRESSION:");
//         sortedResults.slice(0, 5).forEach((item, index) => {
//           console.log(`${index + 1}. ${item.file}: ${item.reduction}% smaller`);
//         });
//       }
//     }

//     console.log("\n📁 FOLDERS:");
//     console.log(`📂 Downloaded Images: ${path.resolve(this.downloadFolder)}`);
//     console.log(`📂 WebP Images: ${path.resolve(this.webpFolder)}`);

//     console.log("\n✅ PROCESS COMPLETED SUCCESSFULLY!");
//     console.log("=".repeat(60));
//   }

//   // Helper: Format bytes to human readable
//   formatBytes(bytes) {
//     if (bytes === 0) return "0 Bytes";
//     const k = 1024;
//     const sizes = ["Bytes", "KB", "MB", "GB"];
//     const i = Math.floor(Math.log(bytes) / Math.log(k));
//     return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
//   }
// }

// // 🚀 Main Execution
// (async () => {
//   // Get URL from command line or use default
//   const url =
//     process.argv[2] ||
//     "https://www.orangemantra.com/smart-automated-application/smart-warehouse-solutions";

//   // Check if sharp is installed
//   try {
//     require.resolve("sharp");
//   } catch (error) {
//     console.log("❌ Error: sharp package is not installed");
//     console.log("💡 Please run: npm install sharp");
//     process.exit(1);
//   }

//   const processor = new CompleteImageProcessor();
//   await processor.processWebsite(url);
// })();














 
// 5th try

// const axios = require("axios");
// const cheerio = require("cheerio");
// const fs = require("fs");
// const path = require("path");
// const { URL } = require("url");
// const sharp = require("sharp");
 
// class CompleteImagePr

 
// // 5th try
// const axios = require("axios");
// const cheerio = require("cheerio");
// const fs = require("fs");
// const path = require("path");
// const { URL } = require("url");
// const sharp = require("sharp");
 
// class CompleteImageProcessor {
//   constructor() {
//     this.websiteUrl = "";
//     this.downloadFolder = "./downloaded_images";
//     this.webpFolder = "./webp_converted";
//     this.stats = {
//       totalFound: 0,
//       downloaded: 0,
//       skippedWebp: 0,
//       converted: 0,
//       skippedSVG: 0,
//       failed: 0,
//     };
//   }
 
//   // ✅ STEP 1: Download Image Function
//   async downloadImage(imageUrl) {
//     try {
//       const response = await axios({
//         url: imageUrl,
//         method: "GET",
//         responseType: "arraybuffer",
//         headers: {
//           "User-Agent":
//             "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
//         },
//         timeout: 10000,
//       });
 
//       const urlObj = new URL(imageUrl);
//       let fileName = path.basename(urlObj.pathname);
 
//       if (!fileName || fileName === "/") {
//         const ext = imageUrl.split(".").pop().split("?")[0].toLowerCase();
//         const validExt = [
//           "jpg",
//           "jpeg",
//           "png",
//           "gif",
//           "webp",
//           "bmp",
//           "svg",
//         ].includes(ext)
//           ? ext
//           : "jpg";
//         fileName = `image_${Date.now()}_${Math.random()
//           .toString(36)
//           .substr(2, 9)}.${validExt}`;
//       }
 
//       const filePath = path.join(this.downloadFolder, fileName);
//       fs.writeFileSync(filePath, response.data);
 
//       return { success: true, filePath, fileName };
//     } catch (error) {
//       return { success: false, error: error.message };
//     }
//   }
 
//   // ✅ STEP 2: Convert Image to WebP
//   async convertToWebp(inputPath, fileName) {
//     try {
//       const ext = path.extname(fileName).toLowerCase();
 
//       // SVG ko skip karo
//       if (ext === ".svg") {
//         return { success: false, reason: "SVG file", skipped: true };
//       }
 
//       // Sirf supported formats ko convert karo
//       const supportedFormats = [
//         ".jpg",
//         ".jpeg",
//         ".png",
//         ".gif",
//         ".bmp",
//         ".tiff",
//         ".tif",
//       ];
//       if (!supportedFormats.includes(ext)) {
//         return {
//           success: false,
//           reason: `Unsupported format: ${ext}`,
//           skipped: true,
//         };
//       }
 
//       const fileNameWithoutExt = path.basename(
//         fileName,
//         path.extname(fileName)
//       );
//       const outputPath = path.join(
//         this.webpFolder,
//         `${fileNameWithoutExt}.webp`
//       );
 
//       // Original file size
//       const originalStats = fs.statSync(inputPath);
//       const originalSize = originalStats.size;
 
//       // Convert to WebP
//       await sharp(inputPath).webp({ quality: 85 }).toFile(outputPath);
 
//       // WebP file size
//       const webpStats = fs.statSync(outputPath);
//       const webpSize = webpStats.size;
//       const reduction = (
//         ((originalSize - webpSize) / originalSize) *
//         100
//       ).toFixed(2);
 
//       return {
//         success: true,
//         originalSize,
//         webpSize,
//         reduction: parseFloat(reduction),
//         outputPath,
//       };
//     } catch (error) {
//       return { success: false, reason: error.message };
//     }
//   }
 
//   // ✅ Main Function: Find and Process Images from Website
//   async processWebsite(url) {
//     this.websiteUrl = url;
 
//     console.log("🚀 STARTING COMPLETE PROCESS");
//     console.log("=".repeat(60));
//     console.log(`🌐 Website: ${this.websiteUrl}`);
//     console.log("=".repeat(60));
 
//     // Create folders if they don't exist
//     if (!fs.existsSync(this.downloadFolder)) {
//       fs.mkdirSync(this.downloadFolder, { recursive: true });
//     }
//     if (!fs.existsSync(this.webpFolder)) {
//       fs.mkdirSync(this.webpFolder, { recursive: true });
//     }
 
//     try {
//       // 🔍 STEP 1: Fetch website and find images
//       console.log("\n📥 STEP 1: DOWNLOADING IMAGES FROM WEBSITE");
//       console.log("─".repeat(40));
 
//       const response = await axios.get(this.websiteUrl, {
//         headers: {
//           "User-Agent":
//             "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
//         },
//       });
 
//       const $ = cheerio.load(response.data);
//       const imageTags = $("img");
//       const allImageUrls = new Set();
 
//       console.log(`Found ${imageTags.length} image tags`);
 
//       // Collect all image URLs
//       imageTags.each((i, img) => {
//         const $img = $(img);
//         const possibleAttributes = [
//           "src",
//           "data-src",
//           "data-lazy-src",
//           "data-original",
//         ];
 
//         possibleAttributes.forEach((attr) => {
//           const src = $img.attr(attr);
//           if (src && !src.startsWith("data:")) {
//             allImageUrls.add(src);
//           }
//         });
//       });
 
//       // Filter out WebP images and get absolute URLs
//       const imagesToDownload = [];
 
//       for (const imgUrl of allImageUrls) {
//         try {
//           const absoluteUrl = new URL(imgUrl, this.websiteUrl).href;
//           const urlLower = absoluteUrl.toLowerCase();
 
//           // Skip WebP images
//           if (
//             !urlLower.includes(".webp") &&
//             !urlLower.includes("format=webp")
//           ) {
//             imagesToDownload.push(absoluteUrl);
//           } else {
//             this.stats.skippedWebp++;
//           }
//         } catch (error) {
//           // Skip invalid URLs
//         }
//       }
 
//       console.log(`Images to download: ${imagesToDownload.length}`);
//       console.log(`WebP images skipped: ${this.stats.skippedWebp}`);
 
//       // Download all non-WebP images
//       const downloadedFiles = [];
 
//       for (const imageUrl of imagesToDownload) {
//         console.log(`⬇️  Downloading: ${imageUrl.substring(0, 80)}...`);
 
//         const result = await this.downloadImage(imageUrl);
 
//         if (result.success) {
//           this.stats.downloaded++;
//           downloadedFiles.push({
//             path: result.filePath,
//             name: result.fileName,
//           });
//           console.log(`   ✅ Saved as: ${result.fileName}`);
//         } else {
//           this.stats.failed++;
//           console.log(`   ❌ Failed: ${result.error}`);
//         }
//       }
 
//       console.log(
//         `\n✅ Download Complete: ${this.stats.downloaded} images downloaded`
//       );
 
//       // ⏳ Wait for 3 seconds
//       console.log("\n⏳ Waiting 3 seconds before conversion...");
//       await new Promise((resolve) => setTimeout(resolve, 3000));
 
//       // 🔄 STEP 2: Convert to WebP
//       console.log("\n🔄 STEP 2: CONVERTING TO WEBP FORMAT");
//       console.log("─".repeat(40));
 
//       if (downloadedFiles.length === 0) {
//         console.log("⚠️  No images to convert");
//         return;
//       }
 
//       console.log(`Processing ${downloadedFiles.length} downloaded images...`);
 
//       let totalOriginalSize = 0;
//       let totalWebpSize = 0;
//       const conversionResults = [];
 
//       for (const file of downloadedFiles) {
//         console.log(`🔄 Converting: ${file.name}`);
 
//         const result = await this.convertToWebp(file.path, file.name);
 
//         if (result.success) {
//           this.stats.converted++;
//           totalOriginalSize += result.originalSize;
//           totalWebpSize += result.webpSize;
 
//           conversionResults.push({
//             file: file.name,
//             originalSize: result.originalSize,
//             webpSize: result.webpSize,
//             reduction: result.reduction,
//           });
 
//           console.log(`   ✅ Converted (${result.reduction}% smaller)`);
//         } else if (result.skipped) {
//           if (result.reason === "SVG file") {
//             this.stats.skippedSVG++;
//             console.log(`   ⏭️  Skipped: SVG file`);
//           } else {
//             console.log(`   ⏭️  Skipped: ${result.reason}`);
//           }
//         } else {
//           this.stats.failed++;
//           console.log(`   ❌ Failed: ${result.reason}`);
//         }
//       }
 
//       // 📊 Display Final Summary
//       this.displayFinalSummary(
//         totalOriginalSize,
//         totalWebpSize,
//         conversionResults
//       );
//     } catch (error) {
//       console.log(`❌ Error: ${error.message}`);
//     }
//   }
 
//   // 📊 Display Final Summary
//   displayFinalSummary(totalOriginalSize, totalWebpSize, conversionResults) {
//     console.log("\n" + "=".repeat(60));
//     console.log("📈 FINAL SUMMARY");
//     console.log("=".repeat(60));
 
//     console.log(`📥 Downloaded: ${this.stats.downloaded} images`);
//     console.log(`🔄 Converted to WebP: ${this.stats.converted} images`);
//     console.log(`⏭️  Skipped (SVG): ${this.stats.skippedSVG}`);
//     console.log(`⏭️  Skipped (WebP): ${this.stats.skippedWebp}`);
//     console.log(`❌ Failed: ${this.stats.failed}`);
 
//     if (this.stats.converted > 0) {
//       const totalReduction = (
//         ((totalOriginalSize - totalWebpSize) / totalOriginalSize) *
//         100
//       ).toFixed(2);
 
//       console.log("\n💾 SIZE STATISTICS:");
//       console.log(
//         `📦 Total Original Size: ${this.formatBytes(totalOriginalSize)}`
//       );
//       console.log(`📦 Total WebP Size: ${this.formatBytes(totalWebpSize)}`);
//       console.log(`🎯 Total Space Saved: ${totalReduction}%`);
 
//       // Show top 5 best compression
//       if (conversionResults.length > 0) {
//         const sortedResults = [...conversionResults].sort(
//           (a, b) => b.reduction - a.reduction
//         );
 
//         console.log("\n🏆 TOP 5 BEST COMPRESSION:");
//         sortedResults.slice(0, 5).forEach((item, index) => {
//           console.log(`${index + 1}. ${item.file}: ${item.reduction}% smaller`);
//         });
//       }
//     }
 
//     console.log("\n📁 FOLDERS:");
//     console.log(`📂 Downloaded Images: ${path.resolve(this.downloadFolder)}`);
//     console.log(`📂 WebP Images: ${path.resolve(this.webpFolder)}`);
 
//     console.log("\n✅ PROCESS COMPLETED SUCCESSFULLY!");
//     console.log("=".repeat(60));
//   }
 
//   // Helper: Format bytes to human readable
//   formatBytes(bytes) {
//     if (bytes === 0) return "0 Bytes";
//     const k = 1024;
//     const sizes = ["Bytes", "KB", "MB", "GB"];
//     const i = Math.floor(Math.log(bytes) / Math.log(k));
//     return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
//   }
// }
 
// // 🚀 Main Execution
// (async () => {
//   // Get URL from command line or use default
//   const url =
//     process.argv[2] ||
//     "https://www.orangemantra.com/smart-automated-application/smart-warehouse-solutions";
 
//   // Check if sharp is installed
//   try {
//     require.resolve("sharp");
//   } catch (error) {
//     console.log("❌ Error: sharp package is not installed");
//     console.log("💡 Please run: npm install sharp");
//     process.exit(1);
//   }
 
//   const processor = new CompleteImageProcessor();
//   await processor.processWebsite(url);
// })();
// ocessor {
//   constructor() {
//     this.websiteUrl = "";
//     this.downloadFolder = "./downloaded_images";
//     this.webpFolder = "./webp_converted";
//     this.stats = {
//       totalFound: 0,
//       downloaded: 0,
//       skippedWebp: 0,
//       converted: 0,
//       skippedSVG: 0,
//       failed: 0,
//     };
//   }
 
//   // ✅ STEP 1: Download Image Function
//   async downloadImage(imageUrl) {
//     try {
//       const response = await axios({
//         url: imageUrl,
//         method: "GET",
//         responseType: "arraybuffer",
//         headers: {
//           "User-Agent":
//             "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
//         },
//         timeout: 10000,
//       });
 
//       const urlObj = new URL(imageUrl);
//       let fileName = path.basename(urlObj.pathname);
 
//       if (!fileName || fileName === "/") {
//         const ext = imageUrl.split(".").pop().split("?")[0].toLowerCase();
//         const validExt = [
//           "jpg",
//           "jpeg",
//           "png",
//           "gif",
//           "webp",
//           "bmp",
//           "svg",
//         ].includes(ext)
//           ? ext
//           : "jpg";
//         fileName = `image_${Date.now()}_${Math.random()
//           .toString(36)
//           .substr(2, 9)}.${validExt}`;
//       }
 
//       const filePath = path.join(this.downloadFolder, fileName);
//       fs.writeFileSync(filePath, response.data);
 
//       return { success: true, filePath, fileName };
//     } catch (error) {
//       return { success: false, error: error.message };
//     }
//   }
 
//   // ✅ STEP 2: Convert Image to WebP
//   async convertToWebp(inputPath, fileName) {
//     try {
//       const ext = path.extname(fileName).toLowerCase();
 
//       // SVG ko skip karo
//       if (ext === ".svg") {
//         return { success: false, reason: "SVG file", skipped: true };
//       }
 
//       // Sirf supported formats ko convert karo
//       const supportedFormats = [
//         ".jpg",
//         ".jpeg",
//         ".png",
//         ".gif",
//         ".bmp",
//         ".tiff",
//         ".tif",
//       ];
//       if (!supportedFormats.includes(ext)) {
//         return {
//           success: false,
//           reason: `Unsupported format: ${ext}`,
//           skipped: true,
//         };
//       }
 
//       const fileNameWithoutExt = path.basename(
//         fileName,
//         path.extname(fileName)
//       );
//       const outputPath = path.join(
//         this.webpFolder,
//         `${fileNameWithoutExt}.webp`
//       );
 
//       // Original file size
//       const originalStats = fs.statSync(inputPath);
//       const originalSize = originalStats.size;
 
//       // Convert to WebP
//       await sharp(inputPath).webp({ quality: 85 }).toFile(outputPath);
 
//       // WebP file size
//       const webpStats = fs.statSync(outputPath);
//       const webpSize = webpStats.size;
//       const reduction = (
//         ((originalSize - webpSize) / originalSize) *
//         100
//       ).toFixed(2);
 
//       return {
//         success: true,
//         originalSize,
//         webpSize,
//         reduction: parseFloat(reduction),
//         outputPath,
//       };
//     } catch (error) {
//       return { success: false, reason: error.message };
//     }
//   }
 
//   // ✅ Main Function: Find and Process Images from Website
//   async processWebsite(url) {
//     this.websiteUrl = url;
 
//     console.log("🚀 STARTING COMPLETE PROCESS");
//     console.log("=".repeat(60));
//     console.log(`🌐 Website: ${this.websiteUrl}`);
//     console.log("=".repeat(60));
 
//     // Create folders if they don't exist
//     if (!fs.existsSync(this.downloadFolder)) {
//       fs.mkdirSync(this.downloadFolder, { recursive: true });
//     }
//     if (!fs.existsSync(this.webpFolder)) {
//       fs.mkdirSync(this.webpFolder, { recursive: true });
//     }
 
//     try {
//       // 🔍 STEP 1: Fetch website and find images
//       console.log("\n📥 STEP 1: DOWNLOADING IMAGES FROM WEBSITE");
//       console.log("─".repeat(40));
 
//       const response = await axios.get(this.websiteUrl, {
//         headers: {
//           "User-Agent":
//             "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
//         },
//       });
 
//       const $ = cheerio.load(response.data);
//       const imageTags = $("img");
//       const allImageUrls = new Set();
 
//       console.log(`Found ${imageTags.length} image tags`);
 
//       // Collect all image URLs
//       imageTags.each((i, img) => {
//         const $img = $(img);
//         const possibleAttributes = [
//           "src",
//           "data-src",
//           "data-lazy-src",
//           "data-original",
//         ];
 
//         possibleAttributes.forEach((attr) => {
//           const src = $img.attr(attr);
//           if (src && !src.startsWith("data:")) {
//             allImageUrls.add(src);
//           }
//         });
//       });
 
//       // Filter out WebP images and get absolute URLs
//       const imagesToDownload = [];
 
//       for (const imgUrl of allImageUrls) {
//         try {
//           const absoluteUrl = new URL(imgUrl, this.websiteUrl).href;
//           const urlLower = absoluteUrl.toLowerCase();
 
//           // Skip WebP images
//           if (
//             !urlLower.includes(".webp") &&
//             !urlLower.includes("format=webp")
//           ) {
//             imagesToDownload.push(absoluteUrl);
//           } else {
//             this.stats.skippedWebp++;
//           }
//         } catch (error) {
//           // Skip invalid URLs
//         }
//       }
 
//       console.log(`Images to download: ${imagesToDownload.length}`);
//       console.log(`WebP images skipped: ${this.stats.skippedWebp}`);
 
//       // Download all non-WebP images
//       const downloadedFiles = [];
 
//       for (const imageUrl of imagesToDownload) {
//         console.log(`⬇️  Downloading: ${imageUrl.substring(0, 80)}...`);
 
//         const result = await this.downloadImage(imageUrl);
 
//         if (result.success) {
//           this.stats.downloaded++;
//           downloadedFiles.push({
//             path: result.filePath,
//             name: result.fileName,
//           });
//           console.log(`   ✅ Saved as: ${result.fileName}`);
//         } else {
//           this.stats.failed++;
//           console.log(`   ❌ Failed: ${result.error}`);
//         }
//       }
 
//       console.log(
//         `\n✅ Download Complete: ${this.stats.downloaded} images downloaded`
//       );
 
//       // ⏳ Wait for 3 seconds
//       console.log("\n⏳ Waiting 3 seconds before conversion...");
//       await new Promise((resolve) => setTimeout(resolve, 3000));
 
//       // 🔄 STEP 2: Convert to WebP
//       console.log("\n🔄 STEP 2: CONVERTING TO WEBP FORMAT");
//       console.log("─".repeat(40));
 
//       if (downloadedFiles.length === 0) {
//         console.log("⚠️  No images to convert");
//         return;
//       }
 
//       console.log(`Processing ${downloadedFiles.length} downloaded images...`);
 
//       let totalOriginalSize = 0;
//       let totalWebpSize = 0;
//       const conversionResults = [];
 
//       for (const file of downloadedFiles) {
//         console.log(`🔄 Converting: ${file.name}`);
 
//         const result = await this.convertToWebp(file.path, file.name);
 
//         if (result.success) {
//           this.stats.converted++;
//           totalOriginalSize += result.originalSize;
//           totalWebpSize += result.webpSize;
 
//           conversionResults.push({
//             file: file.name,
//             originalSize: result.originalSize,
//             webpSize: result.webpSize,
//             reduction: result.reduction,
//           });
 
//           console.log(`   ✅ Converted (${result.reduction}% smaller)`);
//         } else if (result.skipped) {
//           if (result.reason === "SVG file") {
//             this.stats.skippedSVG++;
//             console.log(`   ⏭️  Skipped: SVG file`);
//           } else {
//             console.log(`   ⏭️  Skipped: ${result.reason}`);
//           }
//         } else {
//           this.stats.failed++;
//           console.log(`   ❌ Failed: ${result.reason}`);
//         }
//       }
 
//       // 📊 Display Final Summary
//       this.displayFinalSummary(
//         totalOriginalSize,
//         totalWebpSize,
//         conversionResults
//       );
//     } catch (error) {
//       console.log(`❌ Error: ${error.message}`);
//     }
//   }
 
//   // 📊 Display Final Summary
//   displayFinalSummary(totalOriginalSize, totalWebpSize, conversionResults) {
//     console.log("\n" + "=".repeat(60));
//     console.log("📈 FINAL SUMMARY");
//     console.log("=".repeat(60));
 
//     console.log(`📥 Downloaded: ${this.stats.downloaded} images`);
//     console.log(`🔄 Converted to WebP: ${this.stats.converted} images`);
//     console.log(`⏭️  Skipped (SVG): ${this.stats.skippedSVG}`);
//     console.log(`⏭️  Skipped (WebP): ${this.stats.skippedWebp}`);
//     console.log(`❌ Failed: ${this.stats.failed}`);
 
//     if (this.stats.converted > 0) {
//       const totalReduction = (
//         ((totalOriginalSize - totalWebpSize) / totalOriginalSize) *
//         100
//       ).toFixed(2);
 
//       console.log("\n💾 SIZE STATISTICS:");
//       console.log(
//         `📦 Total Original Size: ${this.formatBytes(totalOriginalSize)}`
//       );
//       console.log(`📦 Total WebP Size: ${this.formatBytes(totalWebpSize)}`);
//       console.log(`🎯 Total Space Saved: ${totalReduction}%`);
 
//       // Show top 5 best compression
//       if (conversionResults.length > 0) {
//         const sortedResults = [...conversionResults].sort(
//           (a, b) => b.reduction - a.reduction
//         );
 
//         console.log("\n🏆 TOP 5 BEST COMPRESSION:");
//         sortedResults.slice(0, 5).forEach((item, index) => {
//           console.log(`${index + 1}. ${item.file}: ${item.reduction}% smaller`);
//         });
//       }
//     }
 
//     console.log("\n📁 FOLDERS:");
//     console.log(`📂 Downloaded Images: ${path.resolve(this.downloadFolder)}`);
//     console.log(`📂 WebP Images: ${path.resolve(this.webpFolder)}`);
 
//     console.log("\n✅ PROCESS COMPLETED SUCCESSFULLY!");
//     console.log("=".repeat(60));
//   }
 
//   // Helper: Format bytes to human readable
//   formatBytes(bytes) {
//     if (bytes === 0) return "0 Bytes";
//     const k = 1024;
//     const sizes = ["Bytes", "KB", "MB", "GB"];
//     const i = Math.floor(Math.log(bytes) / Math.log(k));
//     return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
//   }
// }
 
// // 🚀 Main Execution
// (async () => {
//   // Get URL from command line or use default
//   const url =
//     process.argv[2] ||
//     "https://www.orangemantra.com/smart-automated-application/smart-warehouse-solutions";
 
//   // Check if sharp is installed
//   try {
//     require.resolve("sharp");
//   } catch (error) {
//     console.log("❌ Error: sharp package is not installed");
//     console.log("💡 Please run: npm install sharp");
//     process.exit(1);
//   }
 
//   const processor = new CompleteImageProcessor();
//   await processor.processWebsite(url);
// })();
 
 
const axios = require("axios");
const cheerio = require("cheerio");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");
const sharp = require("sharp");

class CompleteImageProcessor {
  constructor() {
    this.websiteUrl = "";
    this.downloadFolder = "./downloaded_images";
    this.webpFolder = "./webp_converted";
    this.stats = {
      totalFound: 0,
      downloaded: 0,
      skippedWebp: 0,
      converted: 0,
      skippedSVG: 0,
      failed: 0,
    };

    // ✅ ALL Image Formats to Download
    this.allImageExtensions = new Set([
      // Standard formats
      "jpg", "jpeg", "png", "gif", "webp", "svg", "bmp", "tiff", "tif",
      "heif", "heic", "avif",
      
      // RAW camera formats
      "raw", "cr2", "cr3", "nef", "arw", "orf", "raf", "rw2", "dng",
      "srw", "pef", "x3f", "mrw", "mef", "dcr", "kdc", "erf", "mdc",
      
      // Adobe / design formats
      "psd", "psb", "ai", "eps", "indd", "pdf", "xcf",
      
      // Vector formats
      "svgz", "cgm", "emf", "wmf", "dxf", "dwg",
      
      // Icon formats
      "ico", "icns", "cur",
      
      // Specialized formats
      "tga", "pcx", "ppm", "pgm", "pbm", "pnm", "xbm", "xpm", "hdr",
      "jxr", "jp2", "j2k", "jpf", "jpx", "jpm", "mj2"
    ]);
  }

  // Check if URL is an image
  isImageUrl(url) {
    const urlLower = url.toLowerCase();
    
    // Check for image extensions
    for (const ext of this.allImageExtensions) {
      if (urlLower.includes(`.${ext}`) || urlLower.endsWith(`.${ext}`)) {
        return true;
      }
    }
    
    // Check for image path patterns
    const imagePathPatterns = [
      /\/images?\//i,
      /\/img\//i,
      /\/assets\//i,
      /\/media\//i,
      /\/uploads\//i,
      /\/photos?\//i,
      /\/gallery\//i,
      /\/pictures?\//i
    ];
    
    return imagePathPatterns.some(pattern => pattern.test(urlLower));
  }

  // Get file extension from URL
  getFileExtension(url) {
    const urlLower = url.toLowerCase();
    
    for (const ext of this.allImageExtensions) {
      if (urlLower.includes(`.${ext}`)) {
        const match = urlLower.match(new RegExp(`\\.${ext}(?:[?#]|$)`));
        if (match) return ext;
      }
    }
    
    // Try to extract from URL path
    try {
      const urlObj = new URL(url);
      const pathname = urlObj.pathname;
      const extMatch = pathname.match(/\.([a-zA-Z0-9]+)(?:[?#]|$)/);
      if (extMatch) {
        const ext = extMatch[1].toLowerCase();
        if (this.allImageExtensions.has(ext)) {
          return ext;
        }
      }
    } catch (error) {
      // Ignore URL parsing errors
    }
    
    return "jpg"; // Default
  }

  // ✅ STEP 1: Download Image Function
  async downloadImage(imageUrl) {
    try {
      const response = await axios({
        url: imageUrl,
        method: "GET",
        responseType: "arraybuffer",
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
        },
        timeout: 15000,
      });

      const urlObj = new URL(imageUrl);
      let fileName = path.basename(urlObj.pathname);

      if (!fileName || fileName === "/" || fileName.trim() === "") {
        const ext = this.getFileExtension(imageUrl);
        fileName = `image_${Date.now()}_${Math.random()
          .toString(36)
          .substr(2, 9)}.${ext}`;
      } else {
        // Ensure proper extension
        const currentExt = path.extname(fileName).toLowerCase().replace('.', '');
        if (!currentExt || !this.allImageExtensions.has(currentExt)) {
          const ext = this.getFileExtension(imageUrl);
          const nameWithoutExt = path.basename(fileName, path.extname(fileName));
          fileName = `${nameWithoutExt}.${ext}`;
        }
      }

      const filePath = path.join(this.downloadFolder, fileName);
      fs.writeFileSync(filePath, response.data);

      return { success: true, filePath, fileName };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // ✅ STEP 2: Convert Image to WebP
  async convertToWebp(inputPath, fileName) {
    try {
      const ext = path.extname(fileName).toLowerCase();

      // SVG ko skip karo
      if (ext === ".svg" || ext === ".svgz") {
        return { success: false, reason: "SVG file", skipped: true };
      }

      // Sirf supported formats ko convert karo
      const supportedFormats = [
        ".jpg",
        ".jpeg",
        ".png",
        ".gif",
        ".bmp",
        ".tiff",
        ".tif",
        ".webp" // Can re-encode webp
      ];
      
      // Unsupported formats (RAW, Adobe, etc.)
      const unsupportedFormats = [
        ".raw", ".cr2", ".cr3", ".nef", ".arw", ".orf", ".raf", ".rw2", ".dng",
        ".psd", ".psb", ".ai", ".eps", ".indd", ".pdf",
        ".dxf", ".dwg", ".ico", ".icns"
      ];

      if (unsupportedFormats.includes(ext)) {
        return {
          success: false,
          reason: `Unsupported format: ${ext}`,
          skipped: true,
        };
      }

      if (!supportedFormats.includes(ext)) {
        return {
          success: false,
          reason: `Format not convertible: ${ext}`,
          skipped: true,
        };
      }

      const fileNameWithoutExt = path.basename(
        fileName,
        path.extname(fileName)
      );
      const outputPath = path.join(
        this.webpFolder,
        `${fileNameWithoutExt}.webp`
      );

      // Original file size
      const originalStats = fs.statSync(inputPath);
      const originalSize = originalStats.size;

      // Convert to WebP
      await sharp(inputPath).webp({ 
        quality: 85,
        effort: 6 
      }).toFile(outputPath);

      // WebP file size
      const webpStats = fs.statSync(outputPath);
      const webpSize = webpStats.size;
      const reduction = (
        ((originalSize - webpSize) / originalSize) *
        100
      ).toFixed(2);

      return {
        success: true,
        originalSize,
        webpSize,
        reduction: parseFloat(reduction),
        outputPath,
      };
    } catch (error) {
      return { success: false, reason: error.message };
    }
  }

  // ✅ Main Function: Find and Process Images from Website
  async processWebsite(url) {
    this.websiteUrl = url;

    console.log("🚀 COMPLETE IMAGE PROCESSOR");
    console.log("=".repeat(70));
    console.log(`🌐 Website: ${this.websiteUrl}`);
    console.log(`📁 Supported formats: ${this.allImageExtensions.size} types`);
    console.log("=".repeat(70));

    // Create folders if they don't exist
    if (!fs.existsSync(this.downloadFolder)) {
      fs.mkdirSync(this.downloadFolder, { recursive: true });
      console.log(`📁 Created folder: ${this.downloadFolder}`);
    }
    if (!fs.existsSync(this.webpFolder)) {
      fs.mkdirSync(this.webpFolder, { recursive: true });
      console.log(`📁 Created folder: ${this.webpFolder}`);
    }

    try {
      // 🔍 STEP 1: Fetch website and find images
      console.log("\n📥 STEP 1: DOWNLOADING IMAGES FROM WEBSITE");
      console.log("─".repeat(50));

      const response = await axios.get(this.websiteUrl, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
        },
        timeout: 20000
      });

      const $ = cheerio.load(response.data);
      const imageTags = $("img");
      const allImageUrls = new Set();

      console.log(`Found ${imageTags.length} image tags`);

      // Collect all image URLs
      imageTags.each((i, img) => {
        const $img = $(img);
        const possibleAttributes = [
          "src",
          "data-src",
          "data-lazy-src",
          "data-original",
          "srcset"
        ];

        possibleAttributes.forEach((attr) => {
          let src = $img.attr(attr);
          if (src) {
            // Handle srcset (contains multiple URLs)
            if (attr === "srcset") {
              const srcsetUrls = src.split(',')
                .map(item => item.trim().split(' ')[0])
                .filter(url => url && !url.startsWith('data:'));
              
              srcsetUrls.forEach(url => {
                if (this.isImageUrl(url)) {
                  allImageUrls.add(url);
                }
              });
            } else if (src && !src.startsWith("data:")) {
              if (this.isImageUrl(src)) {
                allImageUrls.add(src);
              }
            }
          }
        });
      });

      // Also check for CSS background images
      $('*').each((i, element) => {
        const $elem = $(element);
        const style = $elem.attr('style');
        if (style) {
          const bgMatch = style.match(/background(?:-image)?\s*:\s*url\(['"]?([^'")]+)['"]?\)/i);
          if (bgMatch && bgMatch[1] && !bgMatch[1].startsWith('data:')) {
            if (this.isImageUrl(bgMatch[1])) {
              allImageUrls.add(bgMatch[1]);
            }
          }
        }
      });

      console.log(`Found ${allImageUrls.size} potential image URLs`);

      // Filter out WebP images and get absolute URLs
      const imagesToDownload = [];
      const foundFormats = {};

      for (const imgUrl of allImageUrls) {
        try {
          const absoluteUrl = new URL(imgUrl, this.websiteUrl).href;
          const urlLower = absoluteUrl.toLowerCase();

          // Skip WebP images during download (we'll convert existing webp later)
          const isWebp = urlLower.includes(".webp") || urlLower.includes("format=webp");
          
          // Get file extension
          const ext = this.getFileExtension(absoluteUrl);
          
          // Track found formats
          if (!foundFormats[ext]) foundFormats[ext] = 0;
          foundFormats[ext]++;

          if (!isWebp) {
            imagesToDownload.push(absoluteUrl);
          } else {
            this.stats.skippedWebp++;
          }
        } catch (error) {
          // Skip invalid URLs
        }
      }

      // Display found formats
      console.log("\n📊 DETECTED IMAGE FORMATS:");
      Object.entries(foundFormats)
        .sort((a, b) => b[1] - a[1])
        .forEach(([format, count]) => {
          console.log(`   .${format}: ${count} files`);
        });

      console.log(`\n📥 Images to download: ${imagesToDownload.length}`);
      console.log(`⏭️  WebP images skipped: ${this.stats.skippedWebp}`);

      // Download all non-WebP images
      const downloadedFiles = [];

      for (const imageUrl of imagesToDownload) {
        const fileNamePreview = path.basename(imageUrl) || "image";
        console.log(`⬇️  Downloading: ${fileNamePreview.substring(0, 50)}...`);

        const result = await this.downloadImage(imageUrl);

        if (result.success) {
          this.stats.downloaded++;
          downloadedFiles.push({
            path: result.filePath,
            name: result.fileName,
          });
          console.log(`   ✅ Saved as: ${result.fileName}`);
        } else {
          this.stats.failed++;
          console.log(`   ❌ Failed: ${result.error}`);
        }
      }

      console.log(
        `\n✅ Download Complete: ${this.stats.downloaded} images downloaded`
      );

      // ⏳ Wait for 3 seconds
      console.log("\n⏳ Waiting 3 seconds before conversion...");
      await new Promise((resolve) => setTimeout(resolve, 3000));

      // 🔄 STEP 2: Convert to WebP
      console.log("\n🔄 STEP 2: CONVERTING TO WEBP FORMAT");
      console.log("─".repeat(50));

      if (downloadedFiles.length === 0) {
        console.log("⚠️  No images to convert");
        return;
      }

      console.log(`Processing ${downloadedFiles.length} downloaded images...\n`);

      let totalOriginalSize = 0;
      let totalWebpSize = 0;
      const conversionResults = [];
      const formatStats = {};

      for (const file of downloadedFiles) {
        console.log(`🔄 Converting: ${file.name}`);

        const result = await this.convertToWebp(file.path, file.name);

        // Track format statistics
        const ext = path.extname(file.name).toLowerCase().replace('.', '');
        if (!formatStats[ext]) formatStats[ext] = { total: 0, converted: 0, skipped: 0 };
        formatStats[ext].total++;

        if (result.success) {
          this.stats.converted++;
          totalOriginalSize += result.originalSize;
          totalWebpSize += result.webpSize;
          formatStats[ext].converted++;

          conversionResults.push({
            file: file.name,
            originalSize: result.originalSize,
            webpSize: result.webpSize,
            reduction: result.reduction,
            format: ext
          });

          console.log(`   ✅ Converted (${result.reduction}% smaller)`);
        } else if (result.skipped) {
          if (result.reason === "SVG file") {
            this.stats.skippedSVG++;
            formatStats[ext].skipped++;
            console.log(`   ⏭️  Skipped: SVG file`);
          } else {
            formatStats[ext].skipped++;
            console.log(`   ⏭️  Skipped: ${result.reason}`);
          }
        } else {
          this.stats.failed++;
          console.log(`   ❌ Failed: ${result.reason}`);
        }
      }

      // 📊 Display Final Summary
      this.displayFinalSummary(
        totalOriginalSize,
        totalWebpSize,
        conversionResults,
        formatStats
      );
    } catch (error) {
      console.log(`❌ Error: ${error.message}`);
    }
  }

  // 📊 Display Final Summary
  displayFinalSummary(
    totalOriginalSize,
    totalWebpSize,
    conversionResults,
    formatStats
  ) {
    console.log("\n" + "=".repeat(70));
    console.log("📈 FINAL SUMMARY");
    console.log("=".repeat(70));

    console.log(`📥 Downloaded: ${this.stats.downloaded} images`);
    console.log(`🔄 Converted to WebP: ${this.stats.converted} images`);
    console.log(`⏭️  Skipped (SVG): ${this.stats.skippedSVG}`);
    console.log(`⏭️  Skipped (WebP during download): ${this.stats.skippedWebp}`);
    console.log(`❌ Failed: ${this.stats.failed}`);

    // Format statistics
    if (Object.keys(formatStats).length > 0) {
      console.log("\n📊 FORMAT STATISTICS:");
      console.log("─".repeat(40));
      
      Object.entries(formatStats)
        .sort((a, b) => b[1].total - a[1].total)
        .forEach(([format, stats]) => {
          const conversionRate = stats.total > 0 
            ? ((stats.converted / stats.total) * 100).toFixed(1)
            : 0;
          const status = stats.converted > 0 ? "✅" : stats.skipped > 0 ? "⏭️" : "❌";
          console.log(`   ${status} .${format.padEnd(6)}: ${stats.converted}/${stats.total} converted (${conversionRate}%)`);
        });
    }

    if (this.stats.converted > 0) {
      const totalReduction = (
        ((totalOriginalSize - totalWebpSize) / totalOriginalSize) *
        100
      ).toFixed(2);

      console.log("\n💾 SIZE STATISTICS:");
      console.log(
        `📦 Total Original Size: ${this.formatBytes(totalOriginalSize)}`
      );
      console.log(`📦 Total WebP Size: ${this.formatBytes(totalWebpSize)}`);
      console.log(`🎯 Total Space Saved: ${totalReduction}%`);

      // Show top 5 best compression
      if (conversionResults.length > 0) {
        const sortedResults = [...conversionResults].sort(
          (a, b) => b.reduction - a.reduction
        );

        console.log("\n🏆 TOP 5 BEST COMPRESSION:");
        sortedResults.slice(0, 5).forEach((item, index) => {
          console.log(`${index + 1}. ${item.file}: ${item.reduction}% smaller (${item.format})`);
        });
      }
    }

    console.log("\n📁 FOLDERS:");
    console.log(`📂 Downloaded Images: ${path.resolve(this.downloadFolder)}`);
    console.log(`📂 WebP Images: ${path.resolve(this.webpFolder)}`);

    console.log("\n✅ PROCESS COMPLETED SUCCESSFULLY!");
    console.log("=".repeat(70));
  }

  // Helper: Format bytes to human readable
  formatBytes(bytes) {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  }
}

// 🚀 Main Execution
(async () => {
  // Get URL from command line or use default
  const url =
    process.argv[2] ||
    "https://www.orangemantra.com/smart-automated-application/smart-warehouse-solutions";

  // Check if sharp is installed
  try {
    require.resolve("sharp");
  } catch (error) {
    console.log("❌ Error: sharp package is not installed");
    console.log("💡 Please run: npm install sharp");
    process.exit(1);
  }

  const processor = new CompleteImageProcessor();
  await processor.processWebsite(url);
})();




// class WebPConverter {
//     constructor() {
//         this.sourceFolder = "./downloaded_images";
//         this.outputFolder = "./webp_converted";
//     }

//     async convertAllImages() {
//         console.log('🔄 CONVERTING LOCAL IMAGES TO WEBP');
//         console.log('='.repeat(50));

//         // Check if source folder exists
//         if (!fs.existsSync(this.sourceFolder)) {
//             console.log(`❌ Folder not found: ${this.sourceFolder}`);
//             console.log('💡 Run download.js first to download images');
//             return;
//         }

//         // Create output folder
//         if (!fs.existsSync(this.outputFolder)) {
//             fs.mkdirSync(this.outputFolder, { recursive: true });
//         }

//         // Get all files
//         const files = fs.readdirSync(this.sourceFolder);
//         console.log(`📊 Found ${files.length} files in ${this.sourceFolder}`);

//         let converted = 0;
//         let skippedSVG = 0;
//         let skippedOther = 0;
//         let failed = 0;

//         console.log('\nStarting conversion...');
//         console.log('─'.repeat(40));

//         for (const file of files) {
//             const filePath = path.join(this.sourceFolder, file);
//             const ext = path.extname(file).toLowerCase();

//             // Skip SVG
//             if (ext === '.svg') {
//                 console.log(`⏭️  Skipped (SVG): ${file}`);
//                 skippedSVG++;
//                 continue;
//             }

//             // Check if it's a supported image
//             const supported = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff', '.tif'];
//             if (!supported.includes(ext)) {
//                 console.log(`⏭️  Skipped (Unsupported): ${file}`);
//                 skippedOther++;
//                 continue;
//             }

//             // Convert to WebP
//             try {
//                 const outputName = path.basename(file, ext) + '.webp';
//                 const outputPath = path.join(this.outputFolder, outputName);

//                 console.log(`🔄 Converting: ${file}`);

//                 await sharp(filePath)
//                     .webp({ quality: 85 })
//                     .toFile(outputPath);

//                 console.log(`   ✅ Saved as: ${outputName}`);
//                 converted++;

//             } catch (error) {
//                 console.log(`   ❌ Failed: ${file} - ${error.message}`);
//                 failed++;
//             }
//         }

//         // Summary
//         console.log('\n' + '='.repeat(50));
//         console.log('📈 CONVERSION COMPLETE');
//         console.log('='.repeat(50));
//         console.log(`✅ Converted: ${converted} images`);
//         console.log(`⏭️  Skipped SVG: ${skippedSVG}`);
//         console.log(`⏭️  Skipped Other: ${skippedOther}`);
//         console.log(`❌ Failed: ${failed}`);
//         console.log(`📁 WebP images saved to: ${path.resolve(this.outputFolder)}`);
//         console.log('='.repeat(50));
//     }
// }

// // Run converter
// (async () => {
//     const converter = new WebPConverter();
//     await converter.convertAllImages();
// })();
