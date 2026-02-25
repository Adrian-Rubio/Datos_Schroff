import pandas as pd

def analyze_descriptions(file_path):
    print("Loading Excel file...")
    df = pd.read_excel(file_path, sheet_name='PIM')
    
    print("\n--- Samples of Short description (English) ---")
    samples = df['Short description (English)'].dropna().head(20).tolist()
    for s in samples:
        print(s)
        
    print("\n--- Samples of Structure groups ---")
    print("Primary:", df.get('Structure group(s) (Primary)', pd.Series([])).dropna().head(5).tolist())
    print("Schroff commercial:", df.get('Structure group(s) (Schroff commercial)', pd.Series([])).dropna().head(5).tolist())

if __name__ == "__main__":
    analyze_descriptions("schroff.xlsx")
