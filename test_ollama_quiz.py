"""
Test direct de génération de quiz avec Ollama
"""
import ollama

# Contenu de test
content = """
Le chocolat est fabriqué à partir de fèves de cacao. 
L'ajout de lait au chocolat a commencé au XVIIe siècle en Europe.
Le chocolat noir contient plus de cacao que le chocolat au lait.
"""

prompt = f"""Génère 2 questions QCM en français basées sur ce document.

Document:
{content}

Niveau: facile - Questions simples sur des faits directs

Format STRICT pour CHAQUE question:

QUESTION 1:
Question: [ta question précise]
A) [option 1]
B) [option 2]
C) [option 3]
D) [option 4]
REPONSE: [A, B, C ou D - la lettre de la bonne réponse]

QUESTION 2:
...

Règles IMPORTANTES:
1. Base-toi UNIQUEMENT sur le contenu du document
2. Une seule réponse est correcte par question
3. Indique clairement la lettre de la bonne réponse (REPONSE: X)
4. Les mauvaises réponses doivent être plausibles
5. Sois précis et factuel

Génère exactement 2 questions maintenant:"""

print("=" * 80)
print("PROMPT ENVOYÉ:")
print("=" * 80)
print(prompt)
print()

try:
    response = ollama.chat(
        model='mistral',
        messages=[{'role': 'user', 'content': prompt}],
        options={'temperature': 0.7}
    )
    
    quiz_text = response['message']['content'].strip()
    
    print("=" * 80)
    print("RÉPONSE D'OLLAMA:")
    print("=" * 80)
    print(quiz_text)
    print()
    print("=" * 80)
    print(f"Longueur: {len(quiz_text)} caractères")
    print()
    
    # Test du parsing
    print("=" * 80)
    print("TEST DU PARSING:")
    print("=" * 80)
    
    parts = quiz_text.split('QUESTION')
    print(f"Nombre de parties après split('QUESTION'): {len(parts)}")
    print()
    
    for i, part in enumerate(parts):
        print(f"--- Partie {i} ---")
        print(part[:200] if len(part) > 200 else part)
        print()
    
except Exception as e:
    print(f"❌ Erreur: {e}")
    import traceback
    traceback.print_exc()
