import os
from dotenv import load_dotenv

load_dotenv()

if __name__ == '__main__':
    from app_rag import app
    
    port = int(os.getenv('PORT', 5001))
    print(f"\n{'='*50}")
    print(f"🚀 Serveur RAG Backend")
    print(f"{'='*50}")
    print(f"📍 URL: http://localhost:{port}")
    print(f"📍 Health: http://localhost:{port}/api/health")
    print(f"{'='*50}\n")
    
    app.run(host='0.0.0.0', port=port, debug=False, use_reloader=False)
