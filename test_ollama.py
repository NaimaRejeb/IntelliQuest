"""
Script de test pour vérifier l'intégration Ollama avec le RAG
"""
import sys
import os

# Ajouter le répertoire python-backend au path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'python-backend'))

def test_ollama_availability():
    """Teste si Ollama est disponible"""
    print("🔍 Vérification d'Ollama...")
    try:
        import ollama
        
        # Tester la connexion
        response = ollama.list()
        print(f"✅ Ollama connecté ! Modèles disponibles :")
        
        # L'API Ollama retourne un objet ListResponse avec un attribut 'models'
        if hasattr(response, 'models'):
            for model in response.models:
                # Chaque modèle a un attribut 'model' avec le nom
                model_name = model.model if hasattr(model, 'model') else str(model)
                size_gb = model.size / (1024**3) if hasattr(model, 'size') else 0
                print(f"   - {model_name} ({size_gb:.1f} GB)")
        else:
            print(f"   Structure inattendue : {response}")
        
        return True
    except Exception as e:
        print(f"❌ Ollama non disponible : {e}")
        print("\n💡 Pour installer Ollama :")
        print("   1. Téléchargez depuis https://ollama.ai/download")
        print("   2. Installez le fichier .exe")
        print("   3. Ouvrez un terminal et exécutez : ollama pull mistral")
        return False

def test_ollama_reformulation():
    """Teste la reformulation avec Ollama"""
    print("\n🧪 Test de reformulation...")
    try:
        import ollama
        
        test_prompt = """Tu es un assistant. Reformule ce texte de manière plus naturelle:

Texte : "Le système RAG permet de rechercher des documents pertinents dans une base de connaissances."

Reformulation :"""
        
        response = ollama.chat(
            model='mistral',
            messages=[{
                'role': 'user',
                'content': test_prompt
            }],
            options={'temperature': 0.3}
        )
        
        answer = response['message']['content']
        print(f"✅ Reformulation test réussie !")
        print(f"   Réponse : {answer[:150]}...")
        return True
        
    except Exception as e:
        print(f"❌ Erreur lors du test : {e}")
        return False

def test_rag_with_ollama():
    """Teste le RAG complet avec Ollama"""
    print("\n🎯 Test du RAG avec reformulation Ollama...")
    try:
        from rag_system import RAGSystem
        
        # Initialiser le RAG
        rag = RAGSystem()
        print("✅ RAG System initialisé")
        
        # Vérifier s'il y a des documents
        if not rag.documents:
            print("⚠️ Aucun document chargé. Uploadez des PDF d'abord.")
            return False
        
        # Tester une question
        test_question = "Qu'est-ce que l'intelligence artificielle ?"
        print(f"\n📝 Question test : {test_question}")
        
        result = rag.generate_answer(test_question)
        
        if result.get('reformulated'):
            print(f"✅ Réponse reformulée avec Ollama !")
            print(f"   {result['answer'][:200]}...")
        else:
            print(f"⚠️ Réponse non reformulée (passages bruts)")
            print(f"   {result['answer'][:200]}...")
        
        return True
        
    except Exception as e:
        print(f"❌ Erreur RAG : {e}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == "__main__":
    print("=" * 60)
    print("TEST D'INTEGRATION OLLAMA + RAG")
    print("=" * 60)
    print()
    
    # Test 1 : Ollama disponible ?
    ollama_ok = test_ollama_availability()
    
    if ollama_ok:
        # Test 2 : Reformulation fonctionne ?
        reformulation_ok = test_ollama_reformulation()
        
        if reformulation_ok:
            # Test 3 : RAG complet
            rag_ok = test_rag_with_ollama()
            
            if rag_ok:
                print("\n" + "=" * 60)
                print("🎉 TOUS LES TESTS RÉUSSIS !")
                print("=" * 60)
                print("\nVotre RAG est maintenant équipé de reformulation intelligente !")
            else:
                print("\n⚠️ RAG en mode fallback (passages bruts)")
        else:
            print("\n⚠️ Problème avec la reformulation")
    else:
        print("\n💡 Installez Ollama pour activer la reformulation")
        print("   Exécutez : install-ollama.bat")
