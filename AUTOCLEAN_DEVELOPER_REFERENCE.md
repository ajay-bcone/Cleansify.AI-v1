# 🔧 AUTO_CLEAN Developer Reference

## 📁 File Structure

```
python_backend/
├── utils/
│   └── data_cleaning_utils.py      ← NEW: 450+ lines of cleaning logic
├── services/
│   └── transformation_service.py   ← MODIFIED: Enhanced AUTO_CLEAN handler
└── requirements.txt                ← MODIFIED: Added rapidfuzz
```

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    FRONTEND (React)                          │
│  User clicks "Auto Clean" → Sends transformation request    │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│              transformation_service.py                       │
│  Detects AUTO_CLEAN → Routes to AutoCleanEngine            │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│            data_cleaning_utils.py                           │
│  ┌───────────────────────────────────────────────┐          │
│  │  AutoCleanEngine (High-level)                 │          │
│  │  - auto_clean_column()                        │          │
│  │  - apply_manual_replacements()                │          │
│  └────────────────┬──────────────────────────────┘          │
│                   │                                          │
│                   ▼                                          │
│  ┌───────────────────────────────────────────────┐          │
│  │  DataCleaningEngine (Low-level)               │          │
│  │  - normalize_string()                         │          │
│  │  - fuzzy_match()                              │          │
│  │  - build_standardization_map()                │          │
│  │  - clean_value()                              │          │
│  └───────────────────────────────────────────────┘          │
│                   │                                          │
│                   ▼                                          │
│  ┌───────────────────────────────────────────────┐          │
│  │  rapidfuzz (External Library)                 │          │
│  │  - fuzz.token_sort_ratio()                    │          │
│  │  - process.extractOne()                       │          │
│  └───────────────────────────────────────────────┘          │
└─────────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                    CLEANED DATA                              │
│  Returns to frontend with statistics                        │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔍 Code Walkthrough

### **1. Data Flow**

```python
# STEP 1: Frontend sends request
POST /api/transformations/apply
{
  "data": [...rows...],
  "transformations": [{
    "type": "AUTO_CLEAN",
    "payload": {
      "column": "Company",
      "strategy": "fuzzy",
      "threshold": 0.8
    }
  }]
}

# STEP 2: transformation_service.py receives
elif action_type == "AUTO_CLEAN":
    if isinstance(payload, dict):  # New intelligent mode
        transformed_data, stats = AutoCleanEngine.auto_clean_column(...)

# STEP 3: AutoCleanEngine processes
def auto_clean_column(data, column, strategy, threshold, ...):
    # Extract column values
    column_values = [row.get(column) for row in data]
    
    # Build standardization map
    map = DataCleaningEngine.build_standardization_map(...)
    
    # Apply cleaning
    for row in data:
        if str(row[column]) in map:
            row[column] = map[str(row[column])]
    
    return cleaned_data, stats

# STEP 4: DataCleaningEngine uses fuzzy matching
def build_standardization_map(values, strategy='fuzzy', threshold=0.8):
    if strategy == 'fuzzy':
        for value in values:
            # Find similar values
            match = fuzzy_match(value, other_values, threshold)
            if match:
                map[value] = match[0]
    
    return map

# STEP 5: rapidfuzz library does the heavy lifting
def fuzzy_match(value, candidates, threshold):
    result = process.extractOne(
        value,
        candidates,
        scorer=fuzz.token_sort_ratio
    )
    return result
```

---

## 📚 Key Functions Explained

### **AutoCleanEngine.auto_clean_column()**

**Purpose:** Main entry point for intelligent cleaning

**Parameters:**
- `data` - List of row dictionaries
- `column` - Column name to clean
- `strategy` - 'fuzzy', 'frequency', 'exact'
- `threshold` - Similarity threshold (0-1)
- `case_strategy` - 'lower', 'upper', 'title', 'original'
- `clean_config` - Additional cleaning options

**Returns:**
- Tuple of `(cleaned_data, statistics)`

**What it does:**
1. Extracts all values from the specified column
2. Builds a standardization map (which values to replace)
3. Applies the map to all rows
4. Returns cleaned data + stats

**Example:**
```python
cleaned_data, stats = AutoCleanEngine.auto_clean_column(
    data=[
        {"Company": "Google"},
        {"Company": "Gooogle"},
        {"Company": "Microsoft"}
    ],
    column="Company",
    strategy="fuzzy",
    threshold=0.8
)

# Result:
# cleaned_data = [
#   {"Company": "Google"},
#   {"Company": "Google"},  ← Fixed!
#   {"Company": "Microsoft"}
# ]
# stats = {
#   "changes_made": 1,
#   "standardization_map": {"Gooogle": "Google"}
# }
```

---

### **DataCleaningEngine.build_standardization_map()**

**Purpose:** Create mapping of wrong → correct values

**Parameters:**
- `column_values` - All values in the column
- `strategy` - How to group similar values
- `threshold` - Fuzzy match threshold
- `case_strategy` - Case normalization

**Returns:**
- Dictionary mapping original → standardized values

**Strategies:**

#### **A. Fuzzy Strategy**
```python
# Groups by similarity
values = ["Google", "Gooogle", "Googel"]

# Step 1: For each value, find similar ones
for value in values:
    similar = find_similar(value, threshold=0.8)
    # "Gooogle" is 90% similar to "Google"
    # "Googel" is 85% similar to "Google"

# Step 2: Group them
groups = {
    "Google": ["Google", "Gooogle", "Googel"]
}

# Step 3: Use most frequent as standard
map = {
    "Gooogle": "Google",
    "Googel": "Google"
}
```

#### **B. Frequency Strategy**
```python
# Groups by case-insensitive match
values = ["john", "JOHN", "John", "john", "john"]

# Step 1: Group by lowercase key
groups = {
    "john": ["john" (3x), "JOHN" (1x), "John" (1x)]
}

# Step 2: Most frequent wins
map = {
    "JOHN": "john",
    "John": "john"
}
```

#### **C. Exact Strategy**
```python
# No grouping, just clean each value
values = ["  john  ", "john", "JOHN"]

# Apply cleaning rules:
map = {
    "  john  ": "john",  # Trimmed
    "JOHN": "john"       # Case normalized
}
```

---

### **DataCleaningEngine.fuzzy_match()**

**Purpose:** Find best matching candidate using AI

**Parameters:**
- `value` - String to match
- `candidates` - List of possible matches
- `threshold` - Minimum similarity (0-1)

**Returns:**
- Tuple of `(best_match, score)` or `None`

**How it works:**
```python
# Input
value = "Gooogle"
candidates = ["Google", "Microsoft", "Amazon"]

# Step 1: Normalize
normalized_value = "gooogle"
normalized_candidates = ["google", "microsoft", "amazon"]

# Step 2: Calculate similarity scores
scores = {
    "google": 90%,      # Very similar!
    "microsoft": 20%,   # Not similar
    "amazon": 10%       # Not similar
}

# Step 3: Return best match if above threshold
if 90% > 80%:
    return ("Google", 0.90)
```

**Fuzzy Algorithm (token_sort_ratio):**
```python
# Example: "New York" vs "York New"

# Step 1: Tokenize
tokens1 = ["New", "York"]
tokens2 = ["York", "New"]

# Step 2: Sort alphabetically
sorted1 = ["New", "York"]
sorted2 = ["New", "York"]

# Step 3: Compare character by character
"New York" == "New York"  # 100% match!

# This handles word reordering
```

---

### **DataCleaningEngine.normalize_string()**

**Purpose:** Clean and normalize a string value

**Parameters:**
- `value` - Any value to normalize

**Returns:**
- Clean string

**What it does:**
```python
# Input: "  Hello   World  "

# Step 1: Convert to string
text = str(value)  # "  Hello   World  "

# Step 2: Strip leading/trailing
text = text.strip()  # "Hello   World"

# Step 3: Collapse multiple spaces
text = re.sub(r'\s+', ' ', text)  # "Hello World"

# Return: "Hello World"
```

**Handles edge cases:**
```python
normalize_string(None)      # → ""
normalize_string("")        # → ""
normalize_string("  ")      # → ""
normalize_string(123)       # → "123"
normalize_string("test")    # → "test"
```

---

## 🧪 Testing the Code

### **Test 1: Unit Test for Fuzzy Match**

```python
from utils.data_cleaning_utils import DataCleaningEngine

# Test fuzzy matching
result = DataCleaningEngine.fuzzy_match(
    "Gooogle",
    ["Google", "Microsoft"],
    threshold=0.8
)

print(result)  # ('Google', 0.93)
```

### **Test 2: Unit Test for Standardization Map**

```python
values = ["Google", "Gooogle", "Googel", "Microsoft", "Microsft"]

map = DataCleaningEngine.build_standardization_map(
    values,
    strategy='fuzzy',
    threshold=0.8
)

print(map)
# {
#   'Gooogle': 'Google',
#   'Googel': 'Google',
#   'Microsft': 'Microsoft'
# }
```

### **Test 3: Integration Test via API**

```bash
# Test via curl
curl -X POST http://localhost:8000/api/transformations/apply \
  -H "Content-Type: application/json" \
  -d '{
    "data": [
      {"Company": "Google"},
      {"Company": "Gooogle"},
      {"Company": "Microsoft"},
      {"Company": "Microsft"}
    ],
    "transformations": [{
      "type": "AUTO_CLEAN",
      "payload": {
        "column": "Company",
        "strategy": "fuzzy",
        "threshold": 0.8
      }
    }]
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "data": [
    {"Company": "Google"},
    {"Company": "Google"},
    {"Company": "Microsoft"},
    {"Company": "Microsoft"}
  ],
  "headers": ["Company"]
}
```

---

## 🔧 Extending the Code

### **Add a New Cleaning Strategy**

```python
# In data_cleaning_utils.py

@staticmethod
def build_standardization_map(...):
    # ... existing code ...
    
    elif strategy == 'phonetic':  # NEW STRATEGY
        # Use phonetic matching (sounds similar)
        import phonetics
        
        phonetic_groups = {}
        for value in clean_values:
            # Group by sound
            sound = phonetics.metaphone(value)
            if sound not in phonetic_groups:
                phonetic_groups[sound] = []
            phonetic_groups[sound].append(value)
        
        # Standardize each group
        for group in phonetic_groups.values():
            if len(group) > 1:
                standard = get_most_frequent_value(group)
                for v in group:
                    if v != standard:
                        standardization_map[v] = standard
```

### **Add a New Cleaning Rule**

```python
# In DataCleaningEngine

@staticmethod
def remove_numbers(value: str) -> str:
    """Remove all numeric characters."""
    if not value:
        return value
    return re.sub(r'\d', '', value)

# Then use it in clean_value():
def clean_value(value, config):
    # ... existing code ...
    
    if config.get('remove_numbers', False):
        result = DataCleaningEngine.remove_numbers(result)
```

---

## 💡 Performance Tips

### **1. Cache Standardization Maps**

```python
# For repeated cleanings, cache the map
standardization_cache = {}

def auto_clean_column_cached(data, column, strategy, threshold):
    cache_key = f"{column}_{strategy}_{threshold}"
    
    if cache_key not in standardization_cache:
        column_values = [row.get(column) for row in data]
        standardization_cache[cache_key] = build_standardization_map(
            column_values, strategy, threshold
        )
    
    map = standardization_cache[cache_key]
    # Apply map...
```

### **2. Process in Batches**

```python
# For large datasets
def auto_clean_large_dataset(data, column, batch_size=1000):
    results = []
    
    for i in range(0, len(data), batch_size):
        batch = data[i:i+batch_size]
        cleaned, _ = auto_clean_column(batch, column, ...)
        results.extend(cleaned)
    
    return results
```

### **3. Parallel Processing**

```python
from multiprocessing import Pool

def auto_clean_parallel(data, columns):
    with Pool(processes=4) as pool:
        results = pool.starmap(
            auto_clean_column,
            [(data, col, 'fuzzy', 0.8) for col in columns]
        )
    return results
```

---

## 📊 Monitoring & Debugging

### **Add Detailed Logging**

```python
import logging

logger = logging.getLogger(__name__)

def auto_clean_column(...):
    logger.info(f"Starting auto-clean on column: {column}")
    logger.info(f"Strategy: {strategy}, Threshold: {threshold}")
    
    # Build map
    map = build_standardization_map(...)
    logger.info(f"Built standardization map with {len(map)} entries")
    
    # Apply cleaning
    changes = 0
    for row in data:
        if str(row[column]) in map:
            old_value = row[column]
            new_value = map[str(old_value)]
            logger.debug(f"Changed: {old_value} → {new_value}")
            changes += 1
    
    logger.info(f"Completed: {changes} changes made")
```

### **Track Performance Metrics**

```python
import time

def auto_clean_column_with_metrics(...):
    start = time.time()
    
    # ... cleaning logic ...
    
    end = time.time()
    duration = end - start
    
    metrics = {
        'duration_seconds': duration,
        'rows_per_second': len(data) / duration,
        'changes_made': changes_made
    }
    
    return cleaned_data, metrics
```

---

## 🐛 Common Issues & Solutions

### **Issue 1: Fuzzy matching too aggressive**
**Symptom:** Unrelated words getting matched  
**Solution:** Increase threshold from 0.8 to 0.9

### **Issue 2: Fuzzy matching too strict**
**Symptom:** Obvious typos not getting fixed  
**Solution:** Decrease threshold from 0.8 to 0.7

### **Issue 3: Case preservation needed**
**Symptom:** Losing original case  
**Solution:** Use `case_strategy: 'original'`

### **Issue 4: Special characters needed**
**Symptom:** Removing important punctuation  
**Solution:** Set `remove_special_chars: false`

### **Issue 5: Performance slow on large data**
**Symptom:** Cleaning takes too long  
**Solution:** Use `strategy: 'frequency'` instead of 'fuzzy' (faster)

---

## ✅ Checklist for Production

- [ ] Test with real production data
- [ ] Benchmark performance (aim for < 1s per 1000 rows)
- [ ] Add error handling and logging
- [ ] Cache standardization maps for repeated use
- [ ] Monitor false positive matches
- [ ] Tune threshold based on data quality
- [ ] Add unit tests for edge cases
- [ ] Document any custom strategies added
- [ ] Set up alerting for cleaning failures

---

**Developer Notes:**
- Code is modular and extensible
- All functions have docstrings
- Follows PEP 8 style guidelines
- Uses type hints for better IDE support
- Handles edge cases gracefully

**Last Updated:** May 15, 2026
