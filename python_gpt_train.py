# train_gpt2_from_scratch.py
import os
import torch
from datasets import load_dataset
from transformers import (
    GPT2Config,
    GPT2LMHeadModel,
    GPT2TokenizerFast,
    Trainer,
    TrainingArguments,
    DataCollatorForLanguageModeling
)

# Configuration des chemins
DATA_DIR = "./data"
MODEL_DIR = "./custom_gpt2"
TOKENIZER_PATH = os.path.join(MODEL_DIR, "tokenizer")
MODEL_PATH = os.path.join(MODEL_DIR, "model")

# Créer les dossiers nécessaires
os.makedirs(DATA_DIR, exist_ok=True)
os.makedirs(MODEL_DIR, exist_ok=True)
os.makedirs(TOKENIZER_PATH, exist_ok=True)
os.makedirs(MODEL_PATH, exist_ok=True)

def load_and_prepare_data():
    """Charge et prépare les données d'entraînement"""
    print("[1/5] Chargement du dataset wikitext-2...")
    dataset = load_dataset("wikitext", "wikitext-2-raw-v1", cache_dir=DATA_DIR)
    
    # Filtrer les textes vides
    dataset = dataset.filter(lambda x: len(x["text"]) > 50)
    return dataset["train"]

def create_custom_tokenizer(train_data):
    """Crée un tokenizer personnalisé adapté à nos données"""
    print("[2/5] Création du tokenizer personnalisé...")
    tokenizer = GPT2TokenizerFast.from_pretrained("gpt2")
    
    # Ajouter des tokens spéciaux
    tokenizer.add_special_tokens({
        "pad_token": "<|pad|>",
        "bos_token": "<|startoftext|>",
        "eos_token": "<|endoftext|>"
    })
    
    # Sauvegarder le tokenizer
    tokenizer.save_pretrained(TOKENIZER_PATH)
    print(f"Tokenizer sauvegardé dans {TOKENIZER_PATH}")
    return tokenizer

def tokenize_function(tokenizer):
    """Fonction de tokenisation pour le dataset"""
    def _tokenize(examples):
        return tokenizer(
            examples["text"],
            padding="max_length",
            truncation=True,
            max_length=128,  # Réduit pour l'entraînement sur CPU/faible GPU
            return_special_tokens_mask=True
        )
    return _tokenize

def create_model(tokenizer):
    """Initialise un nouveau modèle GPT-2 avec configuration personnalisée"""
    print("[3/5] Configuration du modèle GPT-2 personnalisé...")
    config = GPT2Config(
        vocab_size=len(tokenizer),
        n_positions=128,      # Longueur de contexte réduite
        n_embd=256,           # Taille des embeddings réduite (GPT-2 original: 768)
        n_layer=6,            # Nombre de couches réduit (GPT-2 original: 12)
        n_head=4,             # Nombre de heads d'attention réduit
        pad_token_id=tokenizer.pad_token_id,
        bos_token_id=tokenizer.bos_token_id,
        eos_token_id=tokenizer.eos_token_id
    )
    
    model = GPT2LMHeadModel(config=config)
    print(f"Modèle créé avec {model.num_parameters():,} paramètres")
    return model

def train_model(model, tokenizer, train_data):
    """Configure et lance l'entraînement"""
    print("[4/5] Préparation de l'entraînement...")
    
    # Tokenisation du dataset
    tokenized_data = train_data.map(
        tokenize_function(tokenizer),
        batched=True,
        remove_columns=["text"],
        num_proc=4 if not torch.cuda.is_available() else 1,
        load_from_cache_file=False
    )
    
    # Collator pour le masking des tokens
    data_collator = DataCollatorForLanguageModeling(
        tokenizer=tokenizer, mlm=False
    )
    
    # Configuration de l'entraînement
    training_args = TrainingArguments(
        output_dir=MODEL_PATH,
        overwrite_output_dir=True,
        num_train_epochs=2,          # 2 époques pour le test
        per_device_train_batch_size=2,  # Petit batch pour CPU/faible GPU
        gradient_accumulation_steps=8,  # Compensate petit batch size
        learning_rate=5e-4,          # Learning rate plus élevé pour petit modèle
        warmup_steps=100,
        logging_steps=50,
        save_steps=500,
        save_total_limit=2,
        fp16=torch.cuda.is_available(),  # Auto-activation si GPU compatible
        report_to="none",            # Désactive les rapports externes
        disable_tqdm=False,
        dataloader_num_workers=4 if torch.cuda.is_available() else 0
    )
    
    trainer = Trainer(
        model=model,
        args=training_args,
        train_dataset=tokenized_data,
        data_collator=data_collator,
    )
    
    print("[5/5] Démarrage de l'entraînement...")
    trainer.train()
    
    # Sauvegarde finale
    trainer.save_model(MODEL_PATH)
    tokenizer.save_pretrained(MODEL_PATH)
    print(f"Modèle entraîné sauvegardé dans {MODEL_PATH}")
    return trainer

def generate_sample_text(model, tokenizer):
    """Génère un exemple de texte après entraînement"""
    print("\n=== EXEMPLE DE GENERATION ===")
    prompt = "La science est un sujet fascinant car"
    
    inputs = tokenizer(prompt, return_tensors="pt")
    outputs = model.generate(
        **inputs,
        max_new_tokens=50,
        do_sample=True,
        temperature=0.7,
        top_p=0.9,
        pad_token_id=tokenizer.pad_token_id
    )
    print(tokenizer.decode(outputs[0], skip_special_tokens=True))

if __name__ == "__main__":
    print("="*50)
    print("ENTRAINEMENT GPT-2 PERSONNALISE DEPUIS ZERO")
    print("="*50)
    
    # Vérification GPU
    device = "GPU" if torch.cuda.is_available() else "CPU"
    print(f"Utilisation de: {device} - {torch.cuda.get_device_name(0) if torch.cuda.is_available() else 'CPU'}")
    
    # Pipeline complet
    train_data = load_and_prepare_data()
    tokenizer = create_custom_tokenizer(train_data)
    model = create_model(tokenizer).to("cuda" if torch.cuda.is_available() else "cpu")
    trainer = train_model(model, tokenizer, train_data)
    
    # Génération d'exemple
    generate_sample_text(model, tokenizer)
    
    print("\nFORMATION TERMINEE AVEC SUCCES!")
    print(f"Consultez les résultats dans: {MODEL_PATH}")