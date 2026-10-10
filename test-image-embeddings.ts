import { generateImageEmbedding } from './lib/ai';

async function run() {
  console.log("Starting Image Embedding Tests...");
  let passed = true;

  // 1. Valid image generates a finite 512-dimensional vector.
  try {
    // 1x1 white pixel JPEG
    const validImage = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
    const vector = await generateImageEmbedding(validImage);
    if (vector.length !== 512) {
      console.error(`❌ Expected 512 dimensions, got ${vector.length}`);
      passed = false;
    } else if (!vector.every(v => Number.isFinite(v))) {
      console.error(`❌ Expected finite values`);
      passed = false;
    } else {
      console.log(`✅ Valid image generates a finite 512-dimensional vector.`);
    }
  } catch (err) {
    console.error(`❌ Valid image test failed:`, err);
    passed = false;
  }

  // 2. Missing/empty image returns a graceful result (throws Error)
  try {
    await generateImageEmbedding("");
    console.error(`❌ Empty image test failed to throw.`);
    passed = false;
  } catch (err: any) {
    if (err.message.includes('Image input is required')) {
      console.log(`✅ Missing image returns a graceful result.`);
    } else {
      console.error(`❌ Empty image test threw unexpected error:`, err);
      passed = false;
    }
  }

  // 3. Invalid or malformed image is rejected safely.
  try {
    await generateImageEmbedding("data:image/png;base64,invalid_base64_string_xyz");
    console.error(`❌ Malformed image test failed to throw.`);
    passed = false;
  } catch (err: any) {
    console.log(`✅ Invalid or malformed image is rejected safely.`);
  }

  if (passed) {
    console.log("All tests passed!");
    process.exit(0);
  } else {
    process.exit(1);
  }
}

run();
