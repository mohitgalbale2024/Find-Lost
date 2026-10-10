import * as fs from 'fs';

function validateDataset(datasetPath: string) {
  let raw: string;
  try {
    raw = fs.readFileSync(datasetPath, 'utf-8');
  } catch (err: any) {
    console.error(`❌ Validation Failed: Could not read file at ${datasetPath}. (${err.message})`);
    process.exit(1);
  }

  let queries: any[];
  try {
    queries = JSON.parse(raw);
  } catch (err: any) {
    console.error(`❌ Validation Failed: File is not valid JSON. (${err.message})`);
    process.exit(1);
  }

  if (!Array.isArray(queries)) {
    console.error("❌ Validation Failed: Dataset root must be a JSON array.");
    process.exit(1);
  }

  let errors = 0;
  let warnings = 0;
  const queryIds = new Set<string>();

  queries.forEach((q, index) => {
    // 1. Check Query ID
    if (q.queryId === undefined || q.queryId === null) {
      console.error(`❌ Error in query index ${index}: Missing queryId.`);
      errors++;
    } else {
      const qid = String(q.queryId);
      if (queryIds.has(qid)) {
        console.error(`❌ Error in query index ${index}: Duplicate queryId '${qid}'.`);
        errors++;
      }
      queryIds.add(qid);
    }

    // 2. Check sourceItem
    if (!q.sourceItem || typeof q.sourceItem !== 'object') {
      console.error(`❌ Error in query ${q.queryId}: Missing or invalid sourceItem.`);
      errors++;
    }

    // 3. Check relevantCandidateIds
    if (!Array.isArray(q.relevantCandidateIds)) {
      console.error(`❌ Error in query ${q.queryId}: relevantCandidateIds must be an array.`);
      errors++;
    } else if (q.relevantCandidateIds.length === 0) {
      console.warn(`⚠️ Warning in query ${q.queryId}: No relevant candidates found. Query will be ignored in metric averages.`);
      warnings++;
    }

    // Check uncertainCandidateIds
    if (q.uncertainCandidateIds !== undefined && !Array.isArray(q.uncertainCandidateIds)) {
      console.error(`❌ Error in query ${q.queryId}: uncertainCandidateIds must be an array.`);
      errors++;
    }
    
    if (q.uncertainCandidateIds && q.relevantCandidateIds) {
      const intersect = q.uncertainCandidateIds.filter((id: any) => q.relevantCandidateIds.includes(id));
      if (intersect.length > 0) {
        console.error(`❌ Error in query ${q.queryId}: Candidates cannot be both relevant and uncertain (${intersect.join(', ')}).`);
        errors++;
      }
    }

    // 4. Check candidates
    if (!Array.isArray(q.candidates)) {
      console.error(`❌ Error in query ${q.queryId}: candidates must be an array.`);
      errors++;
      return; // Skip further candidate checks for this query
    }

    const candidateIds = new Set<string>();
    let hasRelevantInCandidates = false;

    q.candidates.forEach((c: any, cIndex: number) => {
      if (!c.item || typeof c.item !== 'object' || c.item.id === undefined) {
        console.error(`❌ Error in query ${q.queryId}, candidate ${cIndex}: Missing item or item.id.`);
        errors++;
        return;
      }
      
      const cid = String(c.item.id);
      if (candidateIds.has(cid)) {
        console.error(`❌ Error in query ${q.queryId}, candidate ${cIndex}: Duplicate candidate ID '${cid}'. Evaluator will deduplicate this, but dataset should be clean.`);
        errors++;
      }
      candidateIds.add(cid);

      if (q.relevantCandidateIds && q.relevantCandidateIds.map(String).includes(cid)) {
        hasRelevantInCandidates = true;
      }

      if (!c.unifiedMatch || typeof c.unifiedMatch !== 'object') {
        console.error(`❌ Error in query ${q.queryId}, candidate ${cIndex}: Missing or invalid unifiedMatch.`);
        errors++;
      } else {
        const match = c.unifiedMatch;
        // Validate score ranges
        if (match.textScore !== undefined && (typeof match.textScore !== 'number' || match.textScore < -1 || match.textScore > 1.01 || isNaN(match.textScore))) {
           console.error(`❌ Error in query ${q.queryId}, candidate ${cIndex}: textScore out of bounds, NaN or invalid (${match.textScore}).`);
           errors++;
        }
        if (match.imageScore !== undefined && (typeof match.imageScore !== 'number' || match.imageScore < -1 || match.imageScore > 1.01 || isNaN(match.imageScore))) {
           console.error(`❌ Error in query ${q.queryId}, candidate ${cIndex}: imageScore out of bounds, NaN or invalid (${match.imageScore}).`);
           errors++;
        }
      }
    });

    // Label consistency check
    if (q.relevantCandidateIds && q.relevantCandidateIds.length > 0 && !hasRelevantInCandidates) {
      console.warn(`⚠️ Warning in query ${q.queryId}: A relevantCandidateId is listed, but that ID does not exist in the candidates array.`);
      warnings++;
    }
  });

  console.log(`\nValidation Complete. Queries: ${queries.length} | Errors: ${errors} | Warnings: ${warnings}`);
  if (errors > 0) {
    console.error("❌ Dataset is INVALID.");
    process.exit(1);
  } else {
    console.log("✅ Dataset is VALID.");
  }
}

const args = process.argv.slice(2);
if (args.length !== 1) {
  console.log("Usage: npx tsx validate-dataset.ts <path/to/dataset.json>");
  process.exit(1);
}

validateDataset(args[0]);
