import hmac
import hashlib
from functools import wraps
from flask import request, jsonify, current_app
import logging

logger = logging.getLogger(__name__)


def signature_required(f):
    """
    Decorator to verify the X-Hub-Signature header from WhatsApp webhook.
    
    This ensures that incoming webhook events are genuinely from Meta/Facebook
    by verifying the HMAC signature using the app secret.
    """
    @wraps(f)
    def decorated_function(*args, **kwargs):
        signature = request.headers.get("X-Hub-Signature-256")
        
        if not signature:
            logger.warning("Missing X-Hub-Signature-256 header")
            return jsonify({"error": "Missing signature header"}), 401
        
        # Get the app secret from environment
        app_secret = current_app.config.get("APP_SECRET") or ""
        
        # Get request body as bytes
        body = request.get_data()
        
        # Calculate expected signature
        expected_signature = f"sha256={hmac.new(
            app_secret.encode('utf-8'),
            body,
            hashlib.sha256
        ).hexdigest()}"
        
        # Compare signatures (constant-time comparison to prevent timing attacks)
        if not hmac.compare_digest(signature, expected_signature):
            logger.warning(f"Invalid signature. Expected: {expected_signature}, Got: {signature}")
            return jsonify({"error": "Invalid signature"}), 403
        
        return f(*args, **kwargs)
    
    return decorated_function