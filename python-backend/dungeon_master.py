"""
AI Dungeon Master - Générateur d'aventures interactives avec GPT-2
"""
import torch
from transformers import GPT2LMHeadModel, GPT2Tokenizer
import os
import random

class DungeonMaster:
    def __init__(self, model_dir='../custom_gpt2/model'):
        self.model_dir = model_dir
        self.model = None
        self.tokenizer = None
        self.model_loaded = False
        
        # Prompts de démarrage pour différents genres
        self.story_starters = {
            'fantasy': [
                "Tu te réveilles dans une forêt mystérieuse. Un chemin pavé de pierres lumineuses s'étend devant toi.",
                "L'odeur de soufre emplit l'air. Tu es face à l'entrée d'un donjon ancien.",
                "Un parchemin apparaît devant toi : 'Héros recherché pour sauver le royaume'."
            ],
            'scifi': [
                "Le vaisseau spatial tremble. L'alarme retentit : 'Système critique défaillant'.",
                "Tu te réveilles dans une capsule cryogénique. L'année : 2547.",
                "Signal de détresse capté. Coordonnées : Secteur X-9. Mission : Sauvetage."
            ],
            'mystery': [
                "Un cri déchire la nuit. Tu es le seul détective disponible ce soir.",
                "La lettre anonyme disait : 'Rendez-vous à minuit au vieux manoir'.",
                "Le tableau a disparu. Le musée compte sur toi pour le retrouver."
            ],
            'horror': [
                "La porte de la maison abandonnée s'ouvre lentement. Un murmure t'appelle.",
                "Le brouillard est si épais que tu ne vois plus le chemin. Quelque chose bouge.",
                "Minuit. Le miroir reflète une silhouette qui n'est pas la tienne."
            ]
        }
        
        # Actions suggérées par contexte
        self.action_suggestions = [
            "Avancer prudemment",
            "Examiner les environs",
            "Parler à quelqu'un",
            "Ouvrir/Fouiller",
            "Utiliser un objet",
            "Fuir/Se cacher",
            "Attaquer/Défendre",
            "Attendre/Observer"
        ]
    
    def load_model(self):
        """Charge le modèle GPT-2 entraîné"""
        if self.model_loaded:
            return
        
        try:
            print("🎮 Chargement du Dungeon Master (GPT-2)...")
            
            # Utiliser TOUJOURS le modèle français pré-entraîné (plus stable)
            model_name = "dbddv01/gpt2-french-small"
            print(f"📥 Utilisation du modèle GPT-2 français: {model_name}")
            
            self.tokenizer = GPT2Tokenizer.from_pretrained(model_name)
            self.model = GPT2LMHeadModel.from_pretrained(model_name)
            
            # Ajouter le token de padding
            if self.tokenizer.pad_token is None:
                self.tokenizer.pad_token = self.tokenizer.eos_token
            
            # Mode évaluation
            self.model.eval()
            
            # GPU si disponible
            if torch.cuda.is_available():
                self.model = self.model.cuda()
                print("✅ Dungeon Master chargé sur GPU")
            else:
                print("✅ Dungeon Master chargé sur CPU")
            
            self.model_loaded = True
            
        except Exception as e:
            print(f"❌ Erreur lors du chargement : {e}")
            raise
    
    def start_adventure(self, genre='fantasy'):
        """Démarre une nouvelle aventure"""
        if not self.model_loaded:
            self.load_model()
        
        # Choisir un début aléatoire selon le genre
        starter = random.choice(self.story_starters.get(genre, self.story_starters['fantasy']))
        
        return {
            'story': starter,
            'genre': genre,
            'history': [starter],
            'turn': 1
        }
    
    def continue_story(self, context, player_action, max_length=150):
        """Continue l'histoire en fonction de l'action du joueur"""
        
        # Utiliser des templates narratifs au lieu de GPT-2 pour garantir la stabilité
        templates = {
            'Avancer': [
                "Tu avances prudemment. Devant toi, un passage s'ouvre sur une pièce sombre.",
                "Tes pas résonnent dans le couloir. Une lueur étrange apparaît au loin.",
                "Le chemin te mène à une intersection. Trois portes se dressent devant toi."
            ],
            'Examiner': [
                "En examinant les lieux, tu découvres des inscriptions anciennes sur les murs.",
                "Ton regard tombe sur un objet brillant dans l'ombre.",
                "Tu remarques des traces de pas récentes. Quelqu'un est passé ici."
            ],
            'Parler': [
                "Une voix rauque te répond : 'Qui ose me déranger ?'",
                "Le silence te répond. Mais tu sens une présence.",
                "Une silhouette encapuchonnée s'approche lentement."
            ],
            'Ouvrir': [
                "La porte grince sinistrement en s'ouvrant. Une odeur étrange s'échappe.",
                "Tu découvres un coffre rempli d'objets mystérieux.",
                "Le passage révèle une salle immense aux murs couverts de runes."
            ],
            'Utiliser': [
                "L'objet émet une lueur vive. Quelque chose a changé.",
                "Rien ne se passe. Peut-être faut-il l'utiliser ailleurs.",
                "L'objet réagit à ta présence et se met à vibrer."
            ],
            'Fuir': [
                "Tu cours sans te retourner. Le danger semble s'éloigner.",
                "Ta fuite te mène dans une direction inconnue.",
                "Tu t'échappes de justesse par un passage étroit."
            ],
            'Attaquer': [
                "Ton attaque atteint sa cible ! Un cri retentit.",
                "Le combat est intense. Tu parviens à te défendre.",
                "Ton adversaire recule, surpris par ta détermination."
            ],
            'Attendre': [
                "Tu observes en silence. La situation évolue.",
                "Le temps passe. Quelque chose s'approche lentement.",
                "En attendant, tu entends des bruits étranges."
            ]
        }
        
        # Trouver le template correspondant à l'action
        template_key = None
        for key in templates.keys():
            if key.lower() in player_action.lower():
                template_key = key
                break
        
        # Si aucun match, utiliser un template générique
        if template_key is None:
            generic_templates = [
                f"Tu décides de {player_action}. L'aventure prend un tournant inattendu.",
                f"Après avoir {player_action}, tu remarques que l'environnement a changé.",
                f"Ton action de {player_action} produit un résultat surprenant."
            ]
            response = random.choice(generic_templates)
        else:
            response = random.choice(templates[template_key])
        
        print(f"✅ Génération: {response}")
        return response
    
    def get_action_suggestions(self, context):
        """Génère des suggestions d'actions basées sur le contexte"""
        # Pour l'instant, retourner 4 actions aléatoires
        # TODO: Améliorer avec analyse du contexte
        suggestions = random.sample(self.action_suggestions, 4)
        return suggestions

# Instance globale
dungeon_master = DungeonMaster()
