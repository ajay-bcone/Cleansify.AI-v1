"""
Gemini API proxy service - centralizes all AI calls.

Migrated from frontend services/geminiService.ts.
"""

import os
import json
import asyncio
from typing import List, Dict, Any
import google.generativeai as genai

# Configure Gemini
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY")

if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)
else:
    print("WARNING: GEMINI_API_KEY not set. AI features will be disabled.")


async def call_gemini_with_retry(fn, max_retries: int = 4):
    """
    Call Gemini with exponential backoff for rate limiting.
    """
    delay = 2500  # milliseconds
    
    for i in range(max_retries):
        try:
            return await asyncio.to_thread(fn)
        except Exception as error:
            error_msg = str(error)
            is_rate_limit = '429' in error_msg or 'RESOURCE_EXHAUSTED' in error_msg
            
            if is_rate_limit and i < max_retries - 1:
                # Add jitter to prevent thundering herd
                import random
                jitter = random.random() * 1000
                wait_time = (delay + jitter) / 1000  # Convert to seconds
                print(f"Gemini Rate Limit. Retrying in {wait_time:.2f}s... (Attempt {i + 1}/{max_retries})")
                await asyncio.sleep(wait_time)
                delay *= 2.5  # Aggressive backoff
                continue
            
            raise error


async def get_cleaning_suggestions_proxy(
    column_name: str,
    stats: Dict[str, Any],
    sample_data: List[Any]
) -> List[Dict[str, Any]]:
    """
    Get AI-powered cleaning suggestions for a column.
    """
    if not GEMINI_API_KEY:
        return []
    
    prompt = f"""
Analyze column "{column_name}" ({stats.get('dataType', 'unknown')}).
Sample: [{', '.join([f'"{v}"' for v in sample_data[:10]])}]

Return up to 3 cleaning steps in JSON array.
IMPORTANT: For REPLACE_VALUE actions, always set 'matchEntireCell': true to prevent partial match errors.
Only use false if the user specifically asks for partial string replacement.
NOTE: "Special characters" means anything that is NOT a letter (A-Z, a-z), NOT a number (0-9), and NOT a space. 
DO NOT remove numbers when asked to remove special characters.
DO NOT suggest renaming the column.

Return JSON array with format:
[
  {{
    "title": "Step title",
    "description": "What it does",
    "action": {{
      "type": "ACTION_TYPE",
      "params": {{
        "column": "{column_name}",
        ... other params
      }}
    }}
  }}
]
"""
    
    try:
        model = genai.GenerativeModel("gemini-2.0-flash-exp")
        
        def generate():
            response = model.generate_content(
                prompt,
                generation_config={
                    "response_mime_type": "application/json"
                }
            )
            return response.text
        
        json_text = await call_gemini_with_retry(generate)
        
        if json_text:
            return json.loads(json_text.strip())
        return []
    
    except Exception as error:
        print(f"Gemini suggestion error: {error}")
        if "429" in str(error) or "RATE_LIMIT" in str(error):
            raise Exception("RATE_LIMIT")
        raise Exception(f"FAILED: {str(error)}")


async def get_nl_transformations_proxy(
    command: str,
    headers: List[str],
    sample_data: List[Dict[str, Any]]
) -> List[Dict[str, Any]]:
    """
    Convert natural language command to transformation actions.
    """
    if not GEMINI_API_KEY:
        return []
    
    sample_text = json.dumps(sample_data[:3], indent=2) if sample_data else "[]"
    
    prompt = f"""
You are a data transformation assistant. Convert this natural language command into transformation actions.

Command: "{command}"
Available columns: {', '.join(headers)}
Sample data:
{sample_text}

Return a JSON array of transformation actions. Each action must have:
- type: The transformation type (UPPERCASE, LOWERCASE, REPLACE_VALUE, FILL_MISSING, etc.)
- params: Object with required parameters

Example format:
[
  {{
    "type": "UPPERCASE",
    "params": {{"column": "Name"}}
  }}
]

Common transformation types:
- UPPERCASE, LOWERCASE: Convert case
- REPLACE_VALUE: Find and replace (params: column, find, replace, matchEntireCell)
- FILL_MISSING: Fill empty values (params: column, value)
- RENAME_COLUMN: Rename column (params: oldName, newName)
- REMOVE_COLUMN: Delete column (params: column)
- FILTER_ROWS: Filter data (params: column, condition, value)
- DEDUPLICATE_ROWS: Remove duplicates (params: columns)

Return ONLY the JSON array, no explanation.
"""
    
    try:
        model = genai.GenerativeModel("gemini-2.0-flash-exp")
        
        def generate():
            response = model.generate_content(
                prompt,
                generation_config={
                    "response_mime_type": "application/json"
                }
            )
            return response.text
        
        json_text = await call_gemini_with_retry(generate)
        
        if json_text:
            actions = json.loads(json_text.strip())
            return actions if isinstance(actions, list) else []
        return []
    
    except Exception as error:
        print(f"Gemini NL transformation error: {error}")
        if "429" in str(error) or "RATE_LIMIT" in str(error):
            raise Exception("RATE_LIMIT")
        raise Exception(f"FAILED: {str(error)}")
