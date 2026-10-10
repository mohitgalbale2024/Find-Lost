import { mergeUnifiedMatches, SuggestedMatch } from './lib/ai';

async function runTests() {
  console.log("Starting Unified Matching Tests...");

  const textMatches: SuggestedMatch[] = [
    { id: 1, type: 'lost', item: { item_name: 'Keys' } as any, confidenceScore: 0.8 },
    { id: 2, type: 'lost', item: { item_name: 'Wallet' } as any, confidenceScore: 0.6 },
    { id: 4, type: 'lost', item: { item_name: 'Phone' } as any, confidenceScore: 0.5 },
  ];

  const visualMatches: SuggestedMatch[] = [
    { id: 1, type: 'lost', item: { item_name: 'Keys' } as any, confidenceScore: 0.9 }, // Both scores
    { id: 3, type: 'lost', item: { item_name: 'Bag' } as any, confidenceScore: 0.7 }, // Only visual
  ];

  const result = mergeUnifiedMatches(textMatches, visualMatches);

  // Test 1: Both scores available
  const keys = result.find(m => m.id === 1);
  if (keys) {
    // 0.60 * 0.8 + 0.40 * 0.9 = 0.48 + 0.36 = 0.84
    const expected = 0.60 * 0.8 + 0.40 * 0.9;
    if (Math.abs(keys.confidenceScore - expected) < 0.0001) {
      console.log("✅ Both scores correctly combined");
    } else {
      console.error(`❌ Both scores failed. Expected ${expected}, got ${keys.confidenceScore}`);
    }
  } else {
    console.error("❌ Item 1 (Keys) not found in results");
  }

  // Test 2: Text-only match
  const wallet = result.find(m => m.id === 2);
  if (wallet && wallet.confidenceScore === 0.6) {
    console.log("✅ Text-only score handled correctly");
  } else {
    console.error("❌ Text-only match failed");
  }

  // Test 3: Visual-only match
  const bag = result.find(m => m.id === 3);
  if (bag && bag.confidenceScore === 0.7) {
    console.log("✅ Visual-only score handled correctly");
  } else {
    console.error("❌ Visual-only match failed");
  }

  // Test 4: Deduplication (size should be 4)
  if (result.length === 4) {
    console.log("✅ Deduplication successful, correct number of items");
  } else {
    console.error(`❌ Deduplication failed. Expected 4, got ${result.length}`);
  }

  // Test 5: Sorting
  const sortedCorrectly = result.every((val, i, arr) => !i || val.confidenceScore <= arr[i - 1].confidenceScore);
  if (sortedCorrectly) {
    console.log("✅ Results are sorted descending by combined score");
  } else {
    console.error("❌ Sorting failed");
  }

  // Test 6: Empty candidate lists
  const emptyResult = mergeUnifiedMatches([], []);
  if (emptyResult.length === 0) {
    console.log("✅ Empty lists handled correctly");
  } else {
    console.error("❌ Empty lists failed");
  }

  console.log("Finished Unified Matching Tests.");
}

runTests().catch(console.error);
