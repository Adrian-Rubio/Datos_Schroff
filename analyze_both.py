import pandas as pd
import json

def analyze_sheets(file_path):
    xls = pd.ExcelFile(file_path)
    print(f"Sheets: {xls.sheet_names}")
    
    for sheet in xls.sheet_names:
        print(f"\n{'='*50}")
        print(f"SHEET: {sheet}")
        print(f"{'='*50}")
        df = pd.read_excel(xls, sheet_name=sheet)
        print(f"Shape: {df.shape}")
        print(f"Columns: {list(df.columns)}")
        print("\nFirst row sample:")
        sample_json = df.head(1).to_json(orient='records', force_ascii=False)
        print(json.dumps(json.loads(sample_json), indent=2, ensure_ascii=False))
        
        # for PIM, let's print unique values of some potential category columns
        if sheet == 'PIM':
            print("\nPotential categorization columns in PIM:")
            for col in df.columns:
                num_unique = df[col].nunique()
                if num_unique < 50 and num_unique > 1:
                    print(f"  - {col} ({num_unique} unique): {df[col].dropna().unique().tolist()[:5]}")

if __name__ == "__main__":
    analyze_sheets("schroff.xlsx")
