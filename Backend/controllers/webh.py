import logging
import json
from flask import Blueprint, request, jsonify, current_app

from decorators.security import signature_required
from utils.whatsapp_utils import (
    process_whatsapp_message,
    is_valid_whatsapp_message,
)

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Create Blueprint
webhook_bp = Blueprint("webhook", __name__, url_prefix="/webhook")


@webhook_bp.route("", methods=["GET"])
def verify_webhook():
    """
    Verify webhook with Meta/WhatsApp.
    
    Meta sends a GET request with verification parameters.
    We must respond with the challenge token to confirm webhook ownership.
    """
    mode = request.args.get("hub.mode")
    token = request.args.get("hub.verify_token")
    challenge = request.args.get("hub.challenge")
    
    # Check if parameters are present
    if not mode or not token:
        logger.warning("Missing webhook verification parameters")
        return jsonify({"error": "Missing parameters"}), 400
    
    # Verify the token matches our stored token
    verify_token = current_app.config.get("VERIFY_TOKEN")
    
    # Debug logging
    logger.info(f"DEBUG: Received token: '{token}'")
    logger.info(f"DEBUG: Expected token: '{verify_token}'")
    logger.info(f"DEBUG: Mode: '{mode}'")
    
    if mode == "subscribe" and token == verify_token:
        logger.info("✅ WEBHOOK_VERIFIED")
        return challenge, 200
    else:
        logger.warning(f"❌ VERIFICATION_FAILED - Token mismatch or wrong mode")
        logger.warning(f"   Mode check: {mode} == 'subscribe' -> {mode == 'subscribe'}")
        logger.warning(f"   Token check: '{token}' == '{verify_token}' -> {token == verify_token}")
        return jsonify({"error": "Verification failed"}), 403


@webhook_bp.route("", methods=["POST"])
@signature_required
def handle_webhook():
    """
    Handle incoming WhatsApp webhook events.
    
    This endpoint receives:
    - Message events (incoming messages)
    - Status events (sent, delivered, read)
    - Other Meta events
    
    The @signature_required decorator ensures the request is genuine from Meta.
    """
    try:
        body = request.get_json()
        logger.info(f"Webhook received: {json.dumps(body, indent=2)}")
        
        # Check if this is a status update (not a message)
        if (
            body.get("entry", [{}])[0]
            .get("changes", [{}])[0]
            .get("value", {})
            .get("statuses")
        ):
            logger.info("📊 Received a WhatsApp status update (sent/delivered/read)")
            return jsonify({"status": "ok"}), 200
        
        # Check if this is a message event
        try:
            if is_valid_whatsapp_message(body):
                logger.info("💬 Processing incoming message...")
                result = process_whatsapp_message(body)
                logger.info(f"Message processed: {result}")
                return jsonify({"status": "ok"}), 200
            else:
                logger.warning("Received invalid/unrecognized WhatsApp message format")
                return jsonify({
                    "status": "error",
                    "message": "Not a valid WhatsApp message"
                }), 400
        
        except json.JSONDecodeError:
            logger.error("Failed to decode JSON from WhatsApp webhook")
            return jsonify({"status": "error", "message": "Invalid JSON"}), 400
        
        except Exception as e:
            logger.error(f"Error processing message: {str(e)}")
            return jsonify({
                "status": "error",
                "message": f"Processing failed: {str(e)}"
            }), 500
    
    except Exception as e:
        logger.error(f"Unexpected error in webhook handler: {str(e)}")
        return jsonify({"status": "error", "message": "Unexpected error"}), 500


# Health check endpoint
@webhook_bp.route("/health", methods=["GET"])
def webhook_health():
    """Health check endpoint to verify webhook is running"""
    return jsonify({"status": "ok", "service": "WhatsApp Webhook"}), 200