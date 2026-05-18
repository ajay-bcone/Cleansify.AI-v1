import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
import pandas as pd
import io
import json
from routes.analytics import router as analytics_router
from services.gemini_service import get_cleaning_suggestions
from routes.find_replace import router as find_replace_router
from routes.sap_autoclean import router as sap_router
from routes.validation import router as validation_router
from routes.column_analysis import router as column_analysis_router
from routes.pivot import router as pivot_router
from routes.ingestion import router as ingestion_router
from routes.transformation_routes import router as transformation_router
from routes.duplicate_routes import router as duplicate_router
from routes.join_routes import router as join_router
from routes.export_routes import router as export_router
from routes.autoclean_routes import router as autoclean_router
from routes.ai_routes import router as ai_router
from routes.login import router as login_router
from dotenv import load_dotenv


load_dotenv()

app = FastAPI(title="DataPrep AI Backend")
app.include_router(analytics_router)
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

@app.get("/")
def root():
    return {"status": "Backend running"}

app.include_router(
    find_replace_router,
    prefix="/api/find-replace",
    tags=["Find Replace"]
)

app.include_router(sap_router, prefix="/api")

app.include_router(
    validation_router,
    prefix="/api/validation",
    tags=["Validation"]
)

app.include_router(column_analysis_router)


app.include_router(pivot_router)

app.include_router(
    ingestion_router,
    prefix="/ingestion",
    tags=["Ingestion"]
)

app.include_router(
    transformation_router,
    prefix="/api/transformations",
    tags=["Transformations"]
)


app.include_router(
    duplicate_router,
    prefix="/api/duplicates",
    tags=["Duplicates"]
)

app.include_router(
    join_router,
    prefix="/joins",
    tags=["Joins"]
)

app.include_router(
    export_router,
    prefix="/exports",
    tags=["Exports"]
)

app.include_router(
    autoclean_router,
    prefix="/api/autoclean",
    tags=["Auto Clean"]
)

app.include_router(
    ai_router,
    prefix="/api/ai",
    tags=["AI Services"]
)

app.include_router(
    login_router,
    tags=["Authentication"]
)