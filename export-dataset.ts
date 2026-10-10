import * as fs from 'fs';
import * as path from 'path';
import { UnifiedMatch } from './lib/ai';

interface RawExportItem {
  id: number | string;
  user_id?: string;
  item_name?: string;
  description?: string;
  brand?: string;
  location?: string;
  reward?: string;
  images?: string[];
  date_lost?: string;
  time_lost?: string;
  created_at?: string;
  // Included fields
  category: string;
  color: string;
  building: string;
}

interface ExportedItem {
  id: number | string;
  category: string;
  color: string;
  building: string;
}

interface EvaluationQueryExport {
  queryId: any;
  groupId?: string; // Grouping identifier for leakage prevention (not yet parsed by the evaluator script, but required for manual splitting)
  sourceItem: ExportedItem;
  relevantCandidateIds: any[];
  uncertainCandidateIds: any[];
  candidates: {
    item: ExportedItem;
    unifiedMatch: UnifiedMatch;
  }[];
}

function sanitizeItem(item: RawExportItem): ExportedItem {
  return {
    id: item.id,
    category: item.category || 'Unknown',
    color: item.color || 'Unknown',
    building: item.building || 'Unknown',
  };
}

// Generate a deterministic groupId based on user, time (approx), and category
// Note: Since user_id and timestamps are stripped from output, this hash allows
// dataset splitting without leaking the underlying PII.
function generateGroupId(item: RawExportItem): string {
    const userStr = item.user_id || 'unknown_user';
    const catStr = item.category || 'unknown_cat';
    // Highly simplified clustering logic for demonstration
    // Real clustering would group within a 48h window.
    const dateStr = item.date_lost || 'unknown_date';
    
    // Hash combination (naive implementation for local testing)
    const raw = `${userStr}_${catStr}_${dateStr}`;
    let hash = 0;
    for (let i = 0; i < raw.length; i++) {
        hash = ((hash << 5) - hash) + raw.charCodeAt(i);
        hash |= 0;
    }
    return `group_${Math.abs(hash)}`;
}

export function buildExportedDataset(rawInput: any[]): EvaluationQueryExport[] {
    const exported: EvaluationQueryExport[] = [];
    
    for (const raw of rawInput) {
        if (!raw.queryId || !raw.sourceItem) continue;

        const groupId = generateGroupId(raw.sourceItem);
        const sourceItem = sanitizeItem(raw.sourceItem);
        
        const candidates = (raw.candidates || []).map((c: any) => {
            const item = sanitizeItem(c.item);
            
            // Reconstruct a privacy-safe unifiedMatch
            const unifiedMatch: UnifiedMatch = {
                id: c.unifiedMatch?.id ?? c.item.id,
                type: c.unifiedMatch?.type || 'found',
                item: item as any, // Use the sanitized item
                confidenceScore: c.unifiedMatch?.confidenceScore ?? 0,
                textScore: c.unifiedMatch?.textScore,
                imageScore: c.unifiedMatch?.imageScore
            };
            
            return { item, unifiedMatch };
        });

        exported.push({
            queryId: raw.queryId,
            groupId,
            sourceItem,
            relevantCandidateIds: Array.isArray(raw.relevantCandidateIds) ? raw.relevantCandidateIds : [],
            uncertainCandidateIds: Array.isArray(raw.uncertainCandidateIds) ? raw.uncertainCandidateIds : [],
            candidates
        });
    }

    return exported;
}

function run() {
    const args = process.argv.slice(2);
    const dryRun = args.includes('--dry-run');
    const inputIndex = args.findIndex(a => !a.startsWith('--'));
    
    if (inputIndex === -1) {
        console.error("Usage: npx tsx export-dataset.ts [--dry-run] <input-raw-data.json>");
        process.exit(1);
    }
    
    const inputPath = args[inputIndex];
    
    console.log(`Starting Local Export Utility... (Dry Run: ${dryRun})`);
    
    let rawInput;
    try {
        const rawText = fs.readFileSync(inputPath, 'utf8');
        rawInput = JSON.parse(rawText);
    } catch (err: any) {
        console.error(`❌ Failed to read input file: ${err.message}`);
        process.exit(1);
    }
    
    if (!Array.isArray(rawInput)) {
        console.error("❌ Input must be a JSON array.");
        process.exit(1);
    }
    
    const exportedDataset = buildExportedDataset(rawInput);
    
    // Quick validation before write
    if (exportedDataset.length === 0) {
        console.error("❌ No valid queries could be exported.");
        process.exit(1);
    }
    
    let candidateCount = 0;
    const groupIds = new Set<string>();
    
    for (const q of exportedDataset) {
        candidateCount += q.candidates.length;
        if (q.groupId) groupIds.add(q.groupId);
        // Ensure PII didn't slip through
        if ((q.sourceItem as any).user_id || (q.sourceItem as any).description || (q.sourceItem as any).images) {
            console.error("❌ CRITICAL: PII leaked into the export payload! Aborting.");
            process.exit(1);
        }
    }
    
    console.log(`Export parsed: ${exportedDataset.length} queries, ${candidateCount} total candidates.`);
    console.log(`Clustered into ${groupIds.size} unique incident groups.`);
    
    if (dryRun) {
        console.log("✅ Dry run successful. No files were written.");
        process.exit(0);
    }
    
    const outPath = path.join(process.cwd(), `exported-dataset-${Date.now()}.json`);
    const tempPath = `${outPath}.tmp`;
    
    try {
        // Write atomically
        fs.writeFileSync(tempPath, JSON.stringify(exportedDataset, null, 2), 'utf8');
        fs.renameSync(tempPath, outPath);
        console.log(`✅ Successfully exported to ${outPath}`);
    } catch (err: any) {
        console.error(`❌ Failed to write export file: ${err.message}`);
        if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
        process.exit(1);
    }
}

run();
