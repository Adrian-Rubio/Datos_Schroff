import pandas as pd
import json
import sys

def analyze_excel(file_path):
    try:
        xls = pd.ExcelFile(file_path)
        print("Sheets in Excel file:", xls.sheet_names)
        
        for sheet_name in xls.sheet_names:
            print(f"\n--- Analysis of sheet: {sheet_name} ---")
            df = pd.read_excel(xls, sheet_name=sheet_name)
            print(f"Shape (rows, columns): {df.shape}")
            print(f"Columns:\n{list(df.columns)}")
            
            # Print first 2 rows as json for better readability
            print("First 2 rows:")
            head_json = df.head(2).to_json(orient='records', force_ascii=False)
            print(json.dumps(json.loads(head_json), indent=2, ensure_ascii=False))
            
            # Print number of unique values per column to understand potential categorizations
            print("\nUnique values per column (sample):")
            for col in df.columns:
                num_unique = df[col].nunique()
                print(f"  - {col}: {num_unique} unique values")
                if num_unique < 20 and num_unique > 0:
                    print(f"    Possible values: {df[col].dropna().unique().tolist()[:10]}")

    except Exception as e:
        print(f"Error analyzing Excel file: {e}")
        sys.exit(1)

if __name__ == "__main__":
    analyze_excel("schroff.xlsx")
