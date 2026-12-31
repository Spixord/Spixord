import argparse
import csv
import json

parser = argparse.ArgumentParser()
parser.add_argument("--mapping", required=True)
parser.add_argument("--template", required=True)
parser.add_argument("--out", required=True)
args = parser.parse_args()

with open(args.mapping) as f:
    mapping = json.load(f)

with open(args.template) as fin:
    reader = csv.DictReader(fin)
    # Build new fieldnames: replace 'email' with 'owner_id'
    new_fields = ["owner_id" if f == "email" else f for f in reader.fieldnames]
    with open(args.out, "w", newline="") as fout:
        writer = csv.DictWriter(fout, fieldnames=new_fields)
        writer.writeheader()
        for row in reader:
            email = row.pop("email")
            row["owner_id"] = mapping.get(email, "")
            writer.writerow(row)
