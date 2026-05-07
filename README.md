# Instructions for running the Python Backend locally

1. **Navigate to the backend folder:**
   ```bash
   cd python_backend
   ```

2. **Create a virtual environment (optional but recommended):**
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows use: venv\Scripts\activate
   ```

3. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Set your Gemini API Key:**
   ```bash
   export GEMINI_API_KEY="your_api_key_here"  # On Windows use: set GEMINI_API_KEY="your_api_key_here"
   ```

5. **Run the FastAPI server:**
   ```bash
   python main.py
   ```

6. **Update the Frontend:**
   In your React frontend code, locate `src/apiClient.ts` and set `USE_PYTHON_BACKEND = true`.
   This will route all heavy data processing and AI calls to your local Python server running at `http://localhost:8000`.
