import json
import os
from datetime import datetime, timezone

from dotenv import load_dotenv

from utils.firebase_client import get_firestore_client


DATA_DIR = os.path.join(os.path.dirname(__file__), "data")
META_COLLECTION = "_files"


def _read_json(path: str):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def _collection_name(filename: str) -> str:
    base = os.path.basename(filename)
    name, _ = os.path.splitext(base)
    return name


def _pick_doc_id(item: dict, fallback: str) -> str:
    for key in ("student_id", "assignment_id", "sr_no", "id"):
        v = item.get(key)
        if v is not None and str(v).strip() != "":
            return str(v)
    return fallback


def migrate_file(db, filepath: str):
    filename = os.path.basename(filepath)
    collection = _collection_name(filename)
    payload = _read_json(filepath)

    now = datetime.now(timezone.utc)

    # Strategy:
    # - If top-level is a list of objects -> write each element as a document in a collection named after the file.
    # - Otherwise -> store as a single doc under collection "__files__" with doc id = filename base.
    if isinstance(payload, list) and all(isinstance(x, dict) for x in payload):
        col_ref = db.collection(collection)
        batch = db.batch()
        ops = 0

        for idx, item in enumerate(payload):
            doc_id = _pick_doc_id(item, str(idx))
            doc_ref = col_ref.document(doc_id)
            batch.set(doc_ref, {**item, "_source_file": filename, "_updated_at": now})
            ops += 1

            # Firestore batch limit: 500 writes
            if ops >= 450:
                batch.commit()
                batch = db.batch()
                ops = 0

        if ops:
            batch.commit()

        # Index doc for visibility
        db.collection(META_COLLECTION).document(collection).set(
            {
                "type": "collection",
                "source_file": filename,
                "items": len(payload),
                "updated_at": now,
            },
            merge=True,
        )
        return {"collection": collection, "documents": len(payload)}

    db.collection(META_COLLECTION).document(collection).set(
        {"type": "document", "source_file": filename, "data": payload, "updated_at": now},
        merge=True,
    )
    return {"document": f"{META_COLLECTION}/{collection}", "stored_as": type(payload).__name__}


def main():
    # Load Backend/controllers/.env so FIREBASE_SERVICE_ACCOUNT_PATH is available
    load_dotenv()

    if not os.path.isdir(DATA_DIR):
        raise RuntimeError(f"Data dir not found: {DATA_DIR}")

    db = get_firestore_client()

    files = [
        os.path.join(DATA_DIR, f)
        for f in os.listdir(DATA_DIR)
        if f.lower().endswith(".json")
    ]
    files.sort()

    results = []
    for fp in files:
        results.append({os.path.basename(fp): migrate_file(db, fp)})

    print(json.dumps({"status": "ok", "migrated": results}, indent=2, default=str))


if __name__ == "__main__":
    main()

