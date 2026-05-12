
import { DataRow, DuplicatePredictionResult, SimilarityScore } from '../types';

// ============================================================
// Helper functions (Translated from Python)
// ============================================================

function normalize_str(s: any): string {
    if (s === null || s === undefined) return "";
    let str = String(s).toLowerCase().trim();
    str = str.replace(/\s+/g, " ");
    return str;
}

function generate_block_key(s: any): string {
    if (s === null || s === undefined) return "";
    let str = normalize_str(s);
    // Remove all non-alphanumeric characters for a more robust blocking key
    str = str.replace(/[^a-z0-9]/g, "");
    return str;
}

function parseSpend(value: any): number {
    if (value === null || value === undefined) return 0;
    const str = String(value);
    // Remove currency symbols, commas, and spaces. Keep digits, dot, and minus.
    const clean = str.replace(/[^0-9.-]/g, '');
    const num = parseFloat(clean);
    return isNaN(num) ? 0 : num;
}


function levenshteinDistance(a: string, b: string): number {
    const an = a ? a.length : 0;
    const bn = b ? b.length : 0;
    if (an === 0) return bn;
    if (bn === 0) return an;
    const matrix = Array(bn + 1).fill(null).map(() => Array(an + 1).fill(null));
    for (let i = 0; i <= an; i += 1) {
        matrix[0][i] = i;
    }
    for (let j = 1; j <= bn; j += 1) {
        matrix[j][0] = j;
    }
    for (let j = 1; j <= bn; j += 1) {
        for (let i = 1; i <= an; i += 1) {
            const substitutionCost = a[i - 1] === b[j - 1] ? 0 : 1;
            matrix[j][i] = Math.min(
                matrix[j][i - 1] + 1,
                matrix[j - 1][i] + 1,
                matrix[j - 1][i - 1] + substitutionCost,
            );
        }
    }
    return matrix[bn][an];
}

function str_similarity(a: string, b: string): number {
    const s1 = normalize_str(a);
    const s2 = normalize_str(b);
    if (!s1 && !s2) return 0.0;
    const len = Math.max(s1.length, s2.length);
    if (len === 0) return 0.0;
    return 1.0 - (levenshteinDistance(s1, s2) / len);
}

function exact_match(a: any, b: any): number {
    const norm_a = normalize_str(a);
    const norm_b = normalize_str(b);
    if (!norm_a || !norm_b) return 0;
    return (norm_a === norm_b) ? 1.0 : 0.0;
}

function name_prefix(s: any, n: number = 3): string {
    return generate_block_key(s).substring(0, n);
}

// ============================================================
// Main duplicate prediction logic
// ============================================================

export function predictSupplierDuplicates(data: DataRow[], columnMapping: { [key: string]: string }): DuplicatePredictionResult {
    const indexedData: (DataRow & { originalIndex: number })[] = data.map((row, index) => ({ ...row, originalIndex: index }));
    const duplicateIndices = new Set<number>();
    const similarityScores = new Map<string, SimilarityScore>();
    const seen_pairs = new Set<string>();
    
    // Disjoint Set Union (DSU) for grouping
    const parent = Array.from({ length: data.length }, (_, i) => i);
    const find = (i: number): number => {
        if (parent[i] === i) return i;
        return parent[i] = find(parent[i]);
    };
    const union = (i: number, j: number) => {
        const rootI = find(i);
        const rootJ = find(j);
        if (rootI !== rootJ) parent[rootJ] = rootI;
    };


    // Multi-pass blocking
    const blocks: Map<string, any[]>[] = [];

    // Pass 1: Name prefix + Country
    const block1 = new Map<string, any[]>();
    indexedData.forEach(row => {
        const name = columnMapping.name ? row[columnMapping.name] : undefined;
        const country = columnMapping.country ? row[columnMapping.country] : undefined;
        const key = "B1|" + name_prefix(name, 3) + "|" + normalize_str(country);
        if (generate_block_key(name)) {
            if (!block1.has(key)) block1.set(key, []);
            block1.get(key)!.push(row);
        }
    });
    blocks.push(block1);

    // Pass 2: Tax ID (Strict match blocks)
    const block2 = new Map<string, any[]>();
    indexedData.forEach(row => {
        const tax = columnMapping.tax_id ? row[columnMapping.tax_id] : undefined;
        const key = "B2|" + normalize_str(tax);
        if (normalize_str(tax)) {
            if (!block2.has(key)) block2.set(key, []);
            block2.get(key)!.push(row);
        }
    });
    blocks.push(block2);

    // Pass 3: Bank Account (Strict match blocks)
    const block3 = new Map<string, any[]>();
    indexedData.forEach(row => {
        const bank = columnMapping.bank_account ? row[columnMapping.bank_account] : undefined;
        const key = "B3|" + normalize_str(bank);
        if (normalize_str(bank)) {
            if (!block3.has(key)) block3.set(key, []);
            block3.get(key)!.push(row);
        }
    });
    blocks.push(block3);

    // Pass 4: Email (Strict match blocks)
    const block4 = new Map<string, any[]>();
    indexedData.forEach(row => {
        const email = columnMapping.email ? row[columnMapping.email] : undefined;
        const key = "B4|" + normalize_str(email);
        if (normalize_str(email)) {
            if (!block4.has(key)) block4.set(key, []);
            block4.get(key)!.push(row);
        }
    });
    blocks.push(block4);

    // Pass 5: Phone (Strict match blocks)
    const block5 = new Map<string, any[]>();
    indexedData.forEach(row => {
        const phone = columnMapping.phone ? row[columnMapping.phone] : undefined;
        const key = "B5|" + generate_block_key(phone);
        if (generate_block_key(phone)) {
            if (!block5.has(key)) block5.set(key, []);
            block5.get(key)!.push(row);
        }
    });
    blocks.push(block5);

    // Pass 6: Website (Strict match blocks)
    const block6 = new Map<string, any[]>();
    indexedData.forEach(row => {
        const website = columnMapping.website ? row[columnMapping.website] : undefined;
        const key = "B6|" + normalize_str(website);
        if (normalize_str(website)) {
            if (!block6.has(key)) block6.set(key, []);
            block6.get(key)!.push(row);
        }
    });
    blocks.push(block6);

    // Pass 7: City + Postal Code
    const block7 = new Map<string, any[]>();
    indexedData.forEach(row => {
        const city = columnMapping.city ? row[columnMapping.city] : undefined;
        const postal = columnMapping.postal_code ? row[columnMapping.postal_code] : undefined;
        const key = "B7|" + normalize_str(city) + "|" + generate_block_key(postal);
        if (normalize_str(city) && generate_block_key(postal)) {
            if (!block7.has(key)) block7.set(key, []);
            block7.get(key)!.push(row);
        }
    });
    blocks.push(block7);

    // Pass 8: Name prefix (1st char) + City
    const block8 = new Map<string, any[]>();
    indexedData.forEach(row => {
        const name = columnMapping.name ? row[columnMapping.name] : undefined;
        const city = columnMapping.city ? row[columnMapping.city] : undefined;
        const key = "B8|" + name_prefix(name, 1) + "|" + normalize_str(city);
        if (generate_block_key(name) && normalize_str(city)) {
            if (!block8.has(key)) block8.set(key, []);
            block8.get(key)!.push(row);
        }
    });
    blocks.push(block8);

    // Process blocks and find duplicates
    for (const block of blocks) {
        for (const group of block.values()) {
            if (group.length < 2) continue;
            
            for (let i = 0; i < group.length; i++) {
                for (let j = i + 1; j < group.length; j++) {
                    const v1 = group[i];
                    const v2 = group[j];
                    const idx1 = v1.originalIndex;
                    const idx2 = v2.originalIndex;

                    const key = [idx1, idx2].sort((a,b) => a-b).join('-');
                    if (seen_pairs.has(key)) continue;
                    seen_pairs.add(key);
                    
                    const name1 = v1[columnMapping.name] || "";
                    const name2 = v2[columnMapping.name] || "";
                    
                    const addr1 = [v1[columnMapping.address], v1[columnMapping.city], v1[columnMapping.postal_code]].filter(Boolean).join(' ');
                    const addr2 = [v2[columnMapping.address], v2[columnMapping.city], v2[columnMapping.postal_code]].filter(Boolean).join(' ');

                    const tax1 = columnMapping.tax_id ? v1[columnMapping.tax_id] : "";
                    const tax2 = columnMapping.tax_id ? v2[columnMapping.tax_id] : "";

                    const bank1 = columnMapping.bank_account ? v1[columnMapping.bank_account] : "";
                    const bank2 = columnMapping.bank_account ? v2[columnMapping.bank_account] : "";

                    const vendorId1 = columnMapping.vendor_id ? v1[columnMapping.vendor_id] : "";
                    const vendorId2 = columnMapping.vendor_id ? v2[columnMapping.vendor_id] : "";

                    const email1 = columnMapping.email ? v1[columnMapping.email] : "";
                    const email2 = columnMapping.email ? v2[columnMapping.email] : "";
                    
                    const phone1 = columnMapping.phone ? v1[columnMapping.phone] : "";
                    const phone2 = columnMapping.phone ? v2[columnMapping.phone] : "";
                    
                    const website1 = columnMapping.website ? v1[columnMapping.website] : "";
                    const website2 = columnMapping.website ? v2[columnMapping.website] : "";

                    const name_sim = str_similarity(name1, name2);
                    const address_sim = str_similarity(addr1, addr2);
                    const tax_id_match = exact_match(tax1, tax2);
                    const bank_match = exact_match(bank1, bank2);
                    const vendor_id_match = exact_match(vendorId1, vendorId2);
                    const email_match = exact_match(email1, email2);
                    const phone_sim = str_similarity(phone1, phone2);
                    const website_match = exact_match(website1, website2);

                    // Weighted average for total score
                    // High weight on specific identifiers
                    let total_score = 0;
                    if (tax_id_match === 1.0 || bank_match === 1.0 || email_match === 1.0 || website_match === 1.0) {
                        total_score = 1.0;
                    } else {
                        // Fuzzy Logic
                        let score = 0;
                        let weight = 0;
                        
                        if (name1 || name2) {
                            score += name_sim * 0.5;
                            weight += 0.5;
                        }
                        if (addr1 || addr2) {
                            score += address_sim * 0.3;
                            weight += 0.3;
                        }
                        if (phone1 || phone2) {
                            score += phone_sim * 0.2;
                            weight += 0.2;
                        }
                        
                        if (weight > 0) {
                            total_score = score / weight;
                        }
                    }
                    
                    // Confidence Threshold (matches > 70% overall)
                    if (total_score >= 0.7) {
                        duplicateIndices.add(idx1);
                        duplicateIndices.add(idx2);
                        union(idx1, idx2);
                        similarityScores.set(key, {
                            total: total_score,
                            breakdown: {
                                name: name_sim,
                                address: address_sim,
                                tax_id: tax_id_match,
                                bank_account: bank_match,
                                vendor_id: vendor_id_match,
                                email: email_match,
                                phone: phone_sim,
                                website: website_match
                            }
                        });
                    }
                }
            }
        }
    }
    
    // Build final groups from DSU structure
    const duplicateGroups = new Map<number, number[]>();
    for (const index of Array.from(duplicateIndices)) {
        const root = find(index);
        if (!duplicateGroups.has(root)) {
            duplicateGroups.set(root, []);
        }
        duplicateGroups.get(root)!.push(index);
    }
    
    // Filter out groups with only one member
    for (const [key, group] of duplicateGroups.entries()) {
        if (group.length < 2) {
            duplicateGroups.delete(key);
        }
    }

    // Calculate Opportunity
    const groupTotalSpends = new Map<number, number>();
    const groupDirectSpends = new Map<number, number>();
    const groupIndirectSpends = new Map<number, number>();
    
    let totalOpportunity = 0;
    let totalDirectOpportunity = 0;
    let totalIndirectOpportunity = 0;
    
    duplicateGroups.forEach((indices, groupKey) => {
        let grpDirect = 0;
        let grpIndirect = 0;

        indices.forEach(idx => {
            const row = data[idx];
            if (columnMapping.directSpend) grpDirect += parseSpend(row[columnMapping.directSpend]);
            if (columnMapping.indirectSpend) grpIndirect += parseSpend(row[columnMapping.indirectSpend]);
        });
        
        groupTotalSpends.set(groupKey, grpDirect + grpIndirect);
        groupDirectSpends.set(groupKey, grpDirect);
        groupIndirectSpends.set(groupKey, grpIndirect);

        totalOpportunity += (grpDirect + grpIndirect);
        totalDirectOpportunity += grpDirect;
        totalIndirectOpportunity += grpIndirect;
    });

    // Fixed: Added missing 'combinedData' property to fulfill DuplicatePredictionResult interface.
    return { 
        duplicateIndices, 
        duplicateGroups, 
        similarityScores, 
        groupTotalSpends,
        groupDirectSpends,
        groupIndirectSpends,
        totalOpportunity,
        totalDirectOpportunity,
        totalIndirectOpportunity,
        combinedData: data
    };
}
