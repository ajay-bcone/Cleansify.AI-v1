
import { GoogleGenAI, Type } from "@google/genai";
import { ColumnStats, GeminiSuggestion, Transformation, DataRow, SapMigrationPlan } from "../types";

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY;

if (!API_KEY) {
  console.warn("Gemini API key not found. AI features will be disabled.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY || "dummy_key" });

/**
 * Enhanced helper to call Gemini with exponential backoff and jitter for 429 errors.
 */
async function callGeminiWithRetry(fn: () => Promise<any>, maxRetries = 4): Promise<any> {
    let delay = 2500; // Increased base delay
    for (let i = 0; i < maxRetries; i++) {
        try {
            return await fn();
        } catch (error: any) {
            const errorMsg = error?.message || "";
            const isRateLimit = errorMsg.includes('429') || error?.status === 'RESOURCE_EXHAUSTED' || error?.code === 429;
            
            if (isRateLimit && i < maxRetries - 1) {
                // Add jitter to prevent "thundering herd" problem
                const jitter = Math.random() * 1000;
                console.warn(`Gemini Rate Limit. Retrying in ${Math.round(delay + jitter)}ms... (Attempt ${i + 1}/${maxRetries})`);
                await new Promise(resolve => setTimeout(resolve, delay + jitter));
                delay *= 2.5; // Aggressive backoff
                continue;
            }
            throw error;
        }
    }
}

export async function getCleaningSuggestions(
  columnName: string,
  stats: ColumnStats,
  sampleData: (string | number | null | boolean)[]
): Promise<GeminiSuggestion[]> {
  if (!API_KEY) return [];

  const prompt = `
    Analyze column "${columnName}" (${stats.dataType}). 
    Sample: [${sampleData.map(v => `"${v}"`).join(', ')}]
    
    Return up to 3 cleaning steps in JSON array. 
    IMPORTANT: For REPLACE_VALUE actions, always set 'matchEntireCell': true to prevent partial match errors (e.g. changing 0 to 0.1 shouldn't affect 20).
    Only use false if the user specifically asks for partial string replacement.
    NOTE: "Special characters" means anything that is NOT a letter (A-Z, a-z), NOT a number (0-9), and NOT a space. Do NOT remove numbers when asked to remove special characters.
    DO NOT suggest renaming the column (e.g., do not suggest changing 'Old_name' to 'new name').
  `;
  
  try {
    const response = await callGeminiWithRetry(() => ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              action: {
                type: Type.OBJECT,
                properties: {
                  type: { type: Type.STRING },
                  params: { 
                    type: Type.OBJECT,
                    properties: {
                      newName: { type: Type.STRING },
                      toType: { type: Type.STRING },
                      value: { type: Type.STRING },
                      columns: { type: Type.ARRAY, items: { type: Type.STRING } },
                      find: { type: Type.STRING },
                      replace: { type: Type.STRING },
                      useRegex: { type: Type.BOOLEAN },
                      matchEntireCell: { type: Type.BOOLEAN },
                    }
                  }
                },
                required: ['type', 'params']
              }
            },
            required: ['title', 'description', 'action']
          }
        },
      },
    }));

    const jsonText = response.text?.trim();
    return jsonText ? JSON.parse(jsonText) : [];
  } catch (error: any) {
    console.error("Gemini suggestion error:", error);
    throw new Error(error.message.includes('429') ? "RATE_LIMIT" : "FAILED");
  }
}

export async function getAutoCleanSuggestions(
  violations: { column: string, value: any, rule: string, message: string }[]
): Promise<{ column: string, value: any, newValue: any, confidence: number, rule: string }[]> {
  if (!API_KEY || violations.length === 0) return [];

  const prompt = `
    You are an expert data cleaner. I have a list of unique data validation violations.
    For each violation, propose a corrected value and assign a confidence score (0-100).
    
    Rules for fixing:
    - REQUIRED -> fill default / derived value (e.g., "Unknown", 0)
    - FORMAT -> trim, normalize text, standardize casing
    - TYPE -> convert data types (string -> number/date)
    - RANGE -> clamp values within limits
    - LOOKUP -> map to allowed values (fix typos)
    - PATTERN -> clean using regex
    - FUZZY MATCH -> correct misspelled values using similarity
    
    Violations:
    ${JSON.stringify(violations, null, 2)}
    
    Return a JSON array of objects with:
    - column (string)
    - value (string, number, or boolean - the original value)
    - rule (string)
    - newValue (string, number, or boolean)
    - confidence (number 0-100)
  `;
  
  try {
    const response = await callGeminiWithRetry(() => ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              column: { type: Type.STRING },
              value: { type: Type.STRING },
              rule: { type: Type.STRING },
              newValue: { type: Type.STRING }, // We'll parse it back if needed
              confidence: { type: Type.NUMBER }
            },
            required: ['column', 'value', 'rule', 'newValue', 'confidence']
          }
        },
      },
    }));

    const jsonText = response.text?.trim();
    return jsonText ? JSON.parse(jsonText) : [];
  } catch (error: any) {
    console.error("Gemini auto-clean error:", error);
    return [];
  }
}

export async function extractEntities(
  columnName: string,
  data: DataRow[],
  entityDescription: string
): Promise<{ recordId: string, extractedValue: string }[]> {
  if (!API_KEY || data.length === 0) return [];

  // Process in batches if data is large, but for now just take first 100 rows to avoid huge prompts
  const sample = data.slice(0, 100).map(r => ({ id: r._recordId, val: r[columnName] }));

  const prompt = `
    Extract "${entityDescription}" from the following data.
    If not found, return null for that row.
    
    Data:
    ${JSON.stringify(sample)}
    
    Return a JSON array of objects with:
    - recordId (string)
    - extractedValue (string or null)
  `;

  try {
    const response = await callGeminiWithRetry(() => ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              recordId: { type: Type.STRING },
              extractedValue: { type: Type.STRING }
            },
            required: ['recordId']
          }
        },
      },
    }));

    const jsonText = response.text?.trim();
    return jsonText ? JSON.parse(jsonText) : [];
  } catch (error: any) {
    console.error("Gemini extract error:", error);
    return [];
  }
}

export async function standardizeFormat(
  columnName: string,
  data: DataRow[],
  formatDescription: string
): Promise<{ recordId: string, formattedValue: string }[]> {
  if (!API_KEY || data.length === 0) return [];

  const sample = data.slice(0, 100).map(r => ({ id: r._recordId, val: r[columnName] }));

  const prompt = `
    Standardize the format of the following data to: "${formatDescription}".
    If a value cannot be formatted, return the original value.
    
    Data:
    ${JSON.stringify(sample)}
    
    Return a JSON array of objects with:
    - recordId (string)
    - formattedValue (string)
  `;

  try {
    const response = await callGeminiWithRetry(() => ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              recordId: { type: Type.STRING },
              formattedValue: { type: Type.STRING }
            },
            required: ['recordId', 'formattedValue']
          }
        },
      },
    }));

    const jsonText = response.text?.trim();
    return jsonText ? JSON.parse(jsonText) : [];
  } catch (error: any) {
    console.error("Gemini format error:", error);
    return [];
  }
}

export async function getTransformationsFromNL(
  command: string,
  headers: string[],
  sampleData: DataRow[]
): Promise<Pick<Transformation, 'action' | 'description'>[]> {
  if (!API_KEY) return [];

  const prompt = `
    User command: "${command}"
    Columns: [${headers.join(', ')}]
    Data Sample: ${JSON.stringify(sampleData.slice(0, 3))}
    
    Return a JSON array of transformations to apply.
    
    SUPPORTED TRANSFORMATION TYPES AND THEIR PAYLOADS:
    - REMOVE_COLUMN: { column: string }
    - RENAME_COLUMN: { oldName: string, newName: string }
    - CHANGE_TYPE: { column: string, newType: 'string' | 'number' | 'boolean' }
    - FILL_MISSING: { column: string, value: string | number }
    - REMOVE_ROWS_WITH_MISSING: { column: string }
    - FILTER_ROWS: { column: string, value: string, condition: 'equals' | 'not_equals' | 'contains' | 'greater_than' | 'less_than' }
    - UPPERCASE: { column: string }
    - LOWERCASE: { column: string }
    - USPS_ABBREVIATION: { column: string }
    - REMOVE_WHITESPACE: { column: string }
    - REMOVE_SPECIAL_CHARS: { column: string }
    - REPLACE_VALUE: { column: string | string[], find: string, replace: string, useRegex?: boolean, caseSensitive?: boolean, wholeWord?: boolean, matchEntireCell?: boolean }
    - DEDUPLICATE_ROWS: { columns: string[] }
    - ADD_COLUMN: { columnName: string, defaultValue: string | number | null }
    - MATH_OPERATION: { column1: string, operator: '+' | '-' | '*' | '/', column2?: string, constant?: number, newColumn: string }
    - EXTRACT_PATTERN: { column: string, pattern: string, newColumn: string }
    - PREDICT_DUPLICATES: { threshold?: 'all' | '100' | '90' | '75' }
    
    RULES:
    1. For REPLACE_VALUE, always include "matchEntireCell": true unless the user says "contains" or "partial". This prevents '0' matching inside '20' or '100'.
    2. "Special characters" refers ONLY to characters that are NOT letters (a-z, A-Z), NOT numbers (0-9), and NOT spaces. Do NOT remove numbers when asked to remove special characters.
    3. For MATH_OPERATION, if the user asks to multiply a column by a number, use 'constant' and 'column1'.
    4. For EXTRACT_PATTERN, provide a valid JavaScript regex pattern.
    5. For PREDICT_DUPLICATES, if the user specifies a similarity threshold (e.g., 75%, 90%, 100%), set the 'threshold' payload accordingly. Default is 'all'.
    6. CRITICAL: If the user asks to "find duplicate suppliers", "predict duplicates", or "identify duplicates", ALWAYS use PREDICT_DUPLICATES, NOT DEDUPLICATE_ROWS. DEDUPLICATE_ROWS is only for exact row removal.
  `;

  try {
    const response = await callGeminiWithRetry(() => ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        description: { type: Type.STRING },
                        action: {
                            type: Type.OBJECT,
                            properties: {
                                type: { type: Type.STRING },
                                payload: { 
                                  type: Type.OBJECT,
                                  properties: {
                                    column: { type: Type.STRING },
                                    columns: { type: Type.ARRAY, items: { type: Type.STRING } },
                                    oldName: { type: Type.STRING },
                                    newName: { type: Type.STRING },
                                    newType: { type: Type.STRING },
                                    value: { type: Type.STRING },
                                    condition: { type: Type.STRING },
                                    find: { type: Type.STRING },
                                    replace: { type: Type.STRING },
                                    useRegex: { type: Type.BOOLEAN },
                                    matchEntireCell: { type: Type.BOOLEAN },
                                    column1: { type: Type.STRING },
                                    column2: { type: Type.STRING },
                                    operator: { type: Type.STRING },
                                    constant: { type: Type.NUMBER },
                                    newColumn: { type: Type.STRING },
                                    pattern: { type: Type.STRING },
                                    columnName: { type: Type.STRING },
                                    defaultValue: { type: Type.STRING }
                                  }
                                }
                            },
                            required: ['type', 'payload']
                        }
                    },
                    required: ['description', 'action']
                }
            }
        }
    }));
    const jsonText = response.text?.trim();
    return jsonText ? JSON.parse(jsonText) : [];
  } catch (error: any) {
    console.error("Gemini NL error:", error);
    throw new Error(error.message.includes('429') ? "RATE_LIMIT" : "FAILED");
  }
}

export async function generateSapMigrationPlan(
  data: DataRow[],
  rules: any[],
  promptCommand: string
): Promise<SapMigrationPlan | null> {
  if (!API_KEY || data.length === 0) return null;

  const sampleData = data.slice(0, 10).map(r => {
      const newRow = { ...r };
      Object.keys(newRow).forEach(k => {
          if (k.startsWith('_')) delete newRow[k];
      });
      return newRow;
  });

  const prompt = `
    You are an expert SAP Data Migration Consultant specializing in Material Master (MARA & MARC).
    
    User Command: "${promptCommand}"
    
    Your task is to prepare a dataset for SAP Material Master upload based on the provided sample data and RULES DATA.
    
    RULES DATA:
    ${JSON.stringify(rules.slice(0, 50))} // Limiting rules to avoid prompt size limits
    
    SAMPLE DATA:
    ${JSON.stringify(sampleData)}
    
    YOUR OBJECTIVE:
    Analyze both the dataset and rules, then generate a structured transformation plan to make the dataset SAP-ready.
    
    IMPORTANT RULES:
    1. Always prioritize RULES DATA over assumptions.
    2. If rules define mapping, use them strictly.
    3. If rules are missing, infer using SAP standards (e.g. Material Number -> MATNR, Material Type -> MTART, Base Unit -> MEINS).
    4. Normalize values based on rules (e.g., kg -> KG).
    5. Be deterministic and structured. Do NOT hallucinate fields not present in the sample data.
    6. Always include confidence scores (0-100).
    7. Always include at least one recommended action.
    
    Return a JSON object strictly matching this structure:
    {
      "mappings": [{ "sourceColumn": "string", "targetColumn": "string", "confidence": number, "reasoning": "string" }],
      "standardizations": [{ "column": "string", "find": "string", "replace": "string", "confidence": number, "reasoning": "string" }],
      "validations": [{ "column": "string", "rule": { "type": "string", "maxLength": number, "required": boolean }, "confidence": number, "reasoning": "string" }]
    }
  `;

  try {
    const response = await callGeminiWithRetry(() => ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            mappings: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  sourceColumn: { type: Type.STRING },
                  targetColumn: { type: Type.STRING },
                  confidence: { type: Type.NUMBER },
                  reasoning: { type: Type.STRING }
                },
                required: ["sourceColumn", "targetColumn", "confidence", "reasoning"]
              }
            },
            standardizations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  column: { type: Type.STRING },
                  find: { type: Type.STRING },
                  replace: { type: Type.STRING },
                  confidence: { type: Type.NUMBER },
                  reasoning: { type: Type.STRING }
                },
                required: ["column", "find", "replace", "confidence", "reasoning"]
              }
            },
            validations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  column: { type: Type.STRING },
                  rule: {
                    type: Type.OBJECT,
                    properties: {
                      type: { type: Type.STRING },
                      maxLength: { type: Type.NUMBER },
                      required: { type: Type.BOOLEAN },
                      pattern: { type: Type.STRING }
                    }
                  },
                  confidence: { type: Type.NUMBER },
                  reasoning: { type: Type.STRING }
                },
                required: ["column", "rule", "confidence", "reasoning"]
              }
            }
          },
          required: ["mappings", "standardizations", "validations"]
        }
      }
    }));

    const jsonText = response.text?.trim();
    return jsonText ? JSON.parse(jsonText) : null;
  } catch (error: any) {
    console.error("Gemini SAP Migration error:", error);
    throw new Error(error.message.includes('429') ? "RATE_LIMIT" : "FAILED");
  }
}
