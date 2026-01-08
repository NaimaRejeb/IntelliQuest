import os
from dotenv import load_dotenv
try:
    from waitress import serve
    USE_WAITRESS = True
except ImportError:
    USE_WAITRESS = False
    print("⚠️  waitress not installed, using Flask development server")
    print("   Install with: pip install waitress")

from app import app

load_dotenv()

if __name__ == '__main__':
    port = int(os.getenv('PORT', 5001))
    print(f"🚀 Python Flask backend starting on http://0.0.0.0:{port}")
    print(f"📍 Health check: http://localhost:{port}/api/health")
    
    if USE_WAITRESS:
        print("🔧 Using Waitress WSGI server")
        serve(app, host='0.0.0.0', port=port, threads=4)
    else:
        print("🔧 Using Flask development server")
        app.run(host='0.0.0.0', port=port, debug=True, use_reloader=False)
