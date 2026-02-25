import pandas as pd
import json

def extract_logic(file_path):
    df = pd.read_excel(file_path, sheet_name='Widen Assets')
    
    # We will sample 50 random rows to see patterns in Filename and Title
    sample_df = df.sample(50, random_state=42)
    
    print("Sample Filenames and Titles:")
    for _, row in sample_df.iterrows():
        filename = str(row['Filename'])
        title = str(row['Title'])
        
        # Remove extension
        if '.' in filename:
            name_no_ext = filename.rsplit('.', 1)[0]
        else:
            name_no_ext = filename
            
        parts = name_no_ext.split('-')
        print(f"File: {filename}")
        print(f"Title: {title}")
        print(f"Parts length: {len(parts)} -> {parts}")
        print("-" * 50)

if __name__ == "__main__":
    extract_logic("schroff.xlsx")
