import pandas as pd
import json
import os
import math

def clean_value(val):
    if pd.isna(val) or val == 'nan':
        return None
    if isinstance(val, float):
        # Convert float to int if it's a whole number
        if val.is_integer():
            return int(val)
    return str(val).strip()

def process_data(file_path):
    print("Loading Excel file...")
    pim_df = pd.read_excel(file_path, sheet_name='PIM')
    dam_df = pd.read_excel(file_path, sheet_name='DAM')
    
    # 1. Index DAM images by base filename (without extension)
    print("Indexing DAM images...")
    dam_mapping = {}
    for _, row in dam_df.iterrows():
        filename = clean_value(row['Filename'])
        if filename:
            basename = filename.rsplit('.', 1)[0]
            dam_mapping[basename] = {
                'original': clean_value(row['Original']),
                'webp': clean_value(row['WebP']),
                'webp_card': clean_value(row['WebP - Card']),
                'webp_square': clean_value(row['WebP - Square/Right/Fill']),
                'title': clean_value(row['Title'])
            }
            # Also map exact filename just in case
            dam_mapping[filename] = dam_mapping[basename]
            
    # 2. Process PIM products
    print(f"Processing {len(pim_df)} products from PIM...")
    products = []
    categories_set = set()
    
    # Identify attribute columns and asset columns
    attr_cols = [c for c in pim_df.columns if str(c).startswith('Attribute ')]
    asset_cols = [c for c in pim_df.columns if str(c).startswith('Asset ID')]
    
    for _, row in pim_df.iterrows():
        # Core identification
        item_number = clean_value(row.get('Item number'))
        if not item_number:
            continue
            
        sap_number = clean_value(row.get('SAP Material number'))
        gtin = clean_value(row.get('GTIN'))
        
        # Descriptions
        desc_en = clean_value(row.get('Short description (English)'))
        desc_es = clean_value(row.get('Short description (Spanish)')) # Might not exist
        desc_de = clean_value(row.get('Short description (German)'))
        
        name = desc_es if desc_es else (desc_en if desc_en else desc_de)
        if not name:
            name = f"Product {item_number}"
            
        # Categorization
        categories_raw = clean_value(row.get('Structure group(s) (Primary)'))
        categories = []
        if categories_raw:
            parts = [p.strip() for p in categories_raw.split(';')]
            for p in parts:
                if p:
                    categories.append(p)
                    categories_set.add(p)
                    
        # Technical attributes
        attributes = {}
        for col in attr_cols:
            val = clean_value(row[col])
            if val is not None and val != "":
                # Extract clean attribute name
                # e.g., "Attribute display value of Rack Height (English)" -> "Rack Height"
                attr_name = col.replace('Attribute display value of ', '') \
                               .replace('Attribute value of ', '') \
                               .split(' (')[0]
                attributes[attr_name] = val
                
        # Images (Multimedia)
        images = []
        seen_images = set() # Avoid duplicates
        for col in asset_cols:
            asset_id = clean_value(row[col])
            if asset_id:
                basename = asset_id.rsplit('.', 1)[0]
                # Try finding in DAM mapping
                img_data = dam_mapping.get(basename) or dam_mapping.get(asset_id)
                if img_data:
                    url = img_data['webp_card'] or img_data['webp'] or img_data['original']
                    if url and url not in seen_images:
                        images.append(img_data)
                        seen_images.add(url)
                else:
                    # Just keep the filename if not found in DAM mapping
                    images.append({'title': asset_id, 'missing_in_dam': True})
                    
        product = {
            'sku': item_number,
            'sap': sap_number,
            'gtin': gtin,
            'name': name,
            'descriptions': {
                'en': desc_en,
                'de': desc_de
            },
            'categories': categories,
            'attributes': attributes,
            'images': images
        }
        products.append(product)
        
    print(f"Extracted {len(products)} products and {len(categories_set)} categories.")
    
    # Sort categories to create a nice hierarchy later
    sorted_categories = sorted(list(categories_set))
    
    # Save arrays
    print("Saving to JSON...")
    
    # Create the output directory inside the data directory
    out_dir = 'catalog_data'
    if not os.path.exists(out_dir):
        os.makedirs(out_dir)
        
    with open(os.path.join(out_dir, 'products.json'), 'w', encoding='utf-8') as f:
        json.dump(products, f, indent=2, ensure_ascii=False)
        
    with open(os.path.join(out_dir, 'categories.json'), 'w', encoding='utf-8') as f:
        json.dump(sorted_categories, f, indent=2, ensure_ascii=False)
        
    print(f"Done! Files saved in '{out_dir}/'")

if __name__ == "__main__":
    process_data("schroff.xlsx")
