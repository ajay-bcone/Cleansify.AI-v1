from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
import pandas as pd
import io
import json

from services.gemini_service import get_cleaning_suggestions

app = FastAPI(title="DataPrep AI Backend")

# Allow CORS for the React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, replace with your frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ColumnAnalysisRequest(BaseModel):
    column: str
    sample_data: List[Any]
    stats: Dict[str, Any]

@app.get("/api/health")
async def health_check():
    return {"status": "ok", "message": "Python Backend is running"}

@app.post("/api/upload")
async def upload_file(file: UploadFile = File(...)):
    """
    Endpoint to process uploaded CSV/Excel files using Pandas.
    """
    try:
        contents = await file.read()
        if file.filename.endswith('.csv'):
            df = pd.read_csv(io.BytesIO(contents))
        elif file.filename.endswith(('.xls', '.xlsx')):
            df = pd.read_excel(io.BytesIO(contents))
        else:
            raise HTTPException(status_code=400, detail="Unsupported file format. Please upload CSV or Excel.")
        
        # Replace NaN with None for JSON serialization
        df = df.where(pd.notnull(df), None)
        
        return {
            "filename": file.filename,
            "headers": df.columns.tolist(),
            "data": df.to_dict(orient="records")
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/analyze-column")
async def analyze_column(request: ColumnAnalysisRequest):
    """
    Endpoint to analyze a column and get AI cleaning suggestions via Gemini.
    """
    try:
        suggestions = await get_cleaning_suggestions(
            request.column, 
            request.stats, 
            request.sample_data
        )
        return {"suggestions": suggestions}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
