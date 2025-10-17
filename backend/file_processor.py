import pandas as pd
import pdfplumber
import pytesseract
from PIL import Image
from io import BytesIO
from docx import Document
from pptx import Presentation

async def process_file(file) -> str:
    """
    Reads a file and extracts text content as string.
    """
    filename = file.filename.lower()
    content = await file.read()
    
    # CSV / Excel
    if filename.endswith(".csv"):
        df = pd.read_csv(BytesIO(content))
        return df.to_string()
    elif filename.endswith((".xls", ".xlsx")):
        df = pd.read_excel(BytesIO(content))
        return df.to_string()
    
    # PDF
    elif filename.endswith(".pdf"):
        text = ""
        with pdfplumber.open(BytesIO(content)) as pdf:
            for page in pdf.pages:
                text += page.extract_text() or ""
        return text
    
    # Word
    elif filename.endswith(".docx"):
        doc = Document(BytesIO(content))
        return "\n".join([p.text for p in doc.paragraphs])
    
    # PPT
    elif filename.endswith(".pptx"):
        prs = Presentation(BytesIO(content))
        text = ""
        for slide in prs.slides:
            for shape in slide.shapes:
                if hasattr(shape, "text"):
                    text += shape.text + "\n"
        return text
    
    # Image
    elif filename.endswith((".png", ".jpg", ".jpeg", ".bmp")):
        image = Image.open(BytesIO(content))
        return pytesseract.image_to_string(image)
    
    else:
        return "Unsupported file format"
