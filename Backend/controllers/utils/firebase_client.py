import os

import firebase_admin
from firebase_admin import credentials, firestore
from dotenv import load_dotenv


def get_firestore_client():
    """
    Uses a Firebase service account JSON to create a Firestore client.

    Required env var:
    - FIREBASE_SERVICE_ACCOUNT_PATH: absolute path to serviceAccountKey.json
    """
    # Make standalone scripts work without manually calling load_dotenv()
    load_dotenv()

    if not firebase_admin._apps:
        sa_path = os.getenv("FIREBASE_SERVICE_ACCOUNT_PATH")
        if not sa_path:
            raise RuntimeError(
                "Missing FIREBASE_SERVICE_ACCOUNT_PATH env var (path to service account JSON)."
            )
        cred = credentials.Certificate(sa_path)
        firebase_admin.initialize_app(cred)

    return firestore.client()

