import logging
import requests
import os
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

PHONE_NUMBER_ID = os.getenv("PHONE_NUMBER_ID")
ACCESS_TOKEN = os.getenv("ACCESS_TOKEN")
VERSION = os.getenv("META_GRAPH_API_VERSION", "v22.0")
RECIPIENT_WAID = os.getenv("RECIPIENT_WAID")


def is_valid_whatsapp_message(body):
    """
    Validate that the incoming request is a WhatsApp message event.
    
    Checks:
    - Entry and changes exist
    - Value contains messages array
    - Message contains text body
    """
    try:
        return (
            body.get("entry", [{}])[0]
            .get("changes", [{}])[0]
            .get("value", {})
            .get("messages", [{}])[0]
            .get("text", {})
            .get("body")
        ) is not None
    except (IndexError, TypeError, AttributeError):
        return False


def process_whatsapp_message(body):
    """
    Process incoming WhatsApp message.
    
    Extract message details and handle them based on the message content.
    Can be extended to:
    - Parse message intent
    - Query information
    - Send automated responses
    """
    try:
        # Extract message details
        message = body["entry"][0]["changes"][0]["value"]["messages"][0]
        message_id = message.get("id")
        sender_phone = message.get("from")
        message_text = message.get("text", {}).get("body", "")
        timestamp = message.get("timestamp")
        
        logger.info(f"Received message from {sender_phone}: {message_text}")
        
        # Process message based on content
        response = generate_response(message_text)
        
        # Send response back
        send_whatsapp_message(phone_number=sender_phone, message_text=response)
        
        return {
            "status": "processed",
            "message_id": message_id,
            "from": sender_phone,
            "text": message_text
        }
        
    except Exception as e:
        logger.error(f"Error processing WhatsApp message: {str(e)}")
        raise


def generate_response(user_message):
    """
    Generate a response based on user message.
    
    This is a simple implementation. You can extend it to:
    - Use LLM/AI for intelligent responses
    - Query database for information
    - Route to different handlers based on intent
    """
    user_message_lower = user_message.lower().strip()
    
    # Simple pattern matching
    if "hello" in user_message_lower or "hi" in user_message_lower:
        return "Hello! 👋 How can I help you today?"
    
    elif "schedule" in user_message_lower or "timetable" in user_message_lower:
        return "📅 Please provide your student ID to view your schedule."
    
    elif "assignment" in user_message_lower:
        return "📝 Please provide your student ID to view your assignments."
    
    elif "help" in user_message_lower:
        return (
            "📚 I can help you with:\n"
            "• View your schedule (type 'schedule')\n"
            "• Check assignments (type 'assignment')\n"
            "• Get notifications\n\n"
            "What would you like?"
        )
    
    else:
        return (
            "I didn't understand that. Type 'help' for available commands."
        )


def send_whatsapp_message(phone_number, message_text, message_type="text"):
    """
    Send a WhatsApp message via Meta Graph API.
    
    Args:
        phone_number: Recipient's WhatsApp phone number (with country code)
        message_text: The message text to send
        message_type: Type of message ('text', 'template', 'button', etc.)
    
    Returns:
        Response from Meta API
    """
    try:
        url = f"https://graph.facebook.com/{VERSION}/{PHONE_NUMBER_ID}/messages"
        
        headers = {
            "Authorization": f"Bearer {ACCESS_TOKEN}",
            "Content-Type": "application/json",
        }
        
        if message_type == "text":
            data = {
                "messaging_product": "whatsapp",
                "recipient_type": "individual",
                "to": phone_number,
                "type": "text",
                "text": {
                    "preview_url": False,
                    "body": message_text
                }
            }
        elif message_type == "template":
            data = {
                "messaging_product": "whatsapp",
                "to": phone_number,
                "type": "template",
                "template": {
                    "name": "hello_world",
                    "language": {"code": "en_US"}
                }
            }
        else:
            logger.error(f"Unsupported message type: {message_type}")
            return None
        
        response = requests.post(url, json=data, headers=headers)
        
        if response.status_code == 200:
            logger.info(f"Message sent successfully to {phone_number}")
            return response.json()
        else:
            logger.error(
                f"Failed to send message: {response.status_code} - {response.text}"
            )
            return None
            
    except Exception as e:
        logger.error(f"Error sending WhatsApp message: {str(e)}")
        return None


def send_template_message(phone_number, template_name="hello_world", language_code="en_US"):
    """
    Send a pre-approved template message via WhatsApp.
    
    Args:
        phone_number: Recipient's WhatsApp number
        template_name: Name of the template (must be approved by Meta)
        language_code: Language code (e.g., 'en_US')
    
    Returns:
        API response
    """
    try:
        url = f"https://graph.facebook.com/{VERSION}/{PHONE_NUMBER_ID}/messages"
        
        headers = {
            "Authorization": f"Bearer {ACCESS_TOKEN}",
            "Content-Type": "application/json",
        }
        
        data = {
            "messaging_product": "whatsapp",
            "to": phone_number,
            "type": "template",
            "template": {
                "name": template_name,
                "language": {"code": language_code}
            }
        }
        
        response = requests.post(url, json=data, headers=headers)
        logger.info(f"Template message response: {response.status_code}")
        return response.json() if response.status_code == 200 else None
        
    except Exception as e:
        logger.error(f"Error sending template message: {str(e)}")
        return None