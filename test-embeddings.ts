import { generateEmbedding, cosineSimilarity } from './lib/ai';
import assert from 'assert';

async function runTests() {
  console.log("Starting Embedding Tests...");
  try {
    // 1. Empty input handling
    let emptyError = false;
    try {
      await generateEmbedding("");
    } catch (e) {
      emptyError = true;
    }
    assert(emptyError, "Should throw error for empty input");
    console.log("✅ Empty input handled correctly");

    // 2. Correct dimensions and finite values
    const emb1 = await generateEmbedding("Black leather wallet with an ID card");
    assert(emb1.length === 384, `Expected 384 dimensions, got ${emb1.length}`);
    assert(emb1.every(val => Number.isFinite(val)), "All values should be finite");
    console.log(`✅ Correct dimensions (384) and finite values`);

    // 3. Similar descriptions
    const emb2 = await generateEmbedding("Dark leather purse containing an ID");
    const similaritySimilar = cosineSimilarity(emb1, emb2);
    
    // 4. Unrelated descriptions
    const emb3 = await generateEmbedding("Blue water bottle plastic 750ml");
    const similarityUnrelated = cosineSimilarity(emb1, emb3);
    
    console.log(`Similarity (Similar items): ${similaritySimilar.toFixed(4)}`);
    console.log(`Similarity (Unrelated items): ${similarityUnrelated.toFixed(4)}`);
    
    assert(similaritySimilar > similarityUnrelated, "Similar items should have higher cosine similarity than unrelated items");
    assert(similaritySimilar > 0.5, "Similar items should have > 0.5 similarity score");
    console.log("✅ Similarity scores are meaningful");

    console.log("All tests passed!");
  } catch (err) {
    console.error("Test failed:", err);
    process.exit(1);
  }
}

runTests();

