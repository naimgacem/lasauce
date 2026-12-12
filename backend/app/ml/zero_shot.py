"""Category suggestions for hotel register items, without training anything.

When staff photograph an item, CLIP compares the photo with short English
descriptions of each category ("a photo of a mobile phone") and proposes the
closest ones — zero-shot classification. Without a photo, the item's words
decide: a small lexicon of the nouns staff actually type ("passeport", "مفاتيح",
"laptop charger") names the category when the title contains one, and the
multilingual text model ranks the rest. Measured on typical register titles,
neither model alone reached two in three correct for French and Arabic words;
the lexicon is what makes the text path dependable.

These are *suggestions* shown as chips next to the category picker: a person
always confirms. The ranking itself is plain Python so it can be tested without
loading a model.
"""

from __future__ import annotations

import math
import re
import threading
import unicodedata
from collections.abc import Mapping, Sequence

#: CLIP prompts per category slug (English: CLIP's text tower reads English best).
#: `pets` is left out: hotels do not keep animals in a lost-property register.
IMAGE_PROMPTS: dict[str, tuple[str, ...]] = {
    "phones": ("a photo of a mobile phone", "a photo of a smartphone"),
    "electronics": (
        "a photo of headphones",
        "a photo of a phone charger with its cable",
        "a photo of an electronic device",
    ),
    "laptops-tablets": ("a photo of a laptop computer", "a photo of a tablet computer"),
    "wallets-purses": ("a photo of a wallet", "a photo of a purse"),
    "keys": ("a photo of a set of keys", "a photo of a car key"),
    "bags-luggage": ("a photo of a bag", "a photo of a suitcase", "a photo of a backpack"),
    "jewelry-watches": (
        "a photo of a wristwatch",
        "a photo of a ring",
        "a photo of a necklace",
        "a photo of a bracelet",
    ),
    "documents-cards": (
        "a photo of an identity card",
        "a photo of a passport",
        "a photo of paper documents",
        "a photo of a bank card",
    ),
    "clothing": (
        "a photo of a piece of clothing",
        "a photo of a jacket",
        "a photo of a scarf",
        "a photo of a pair of shoes",
    ),
    "other": ("a photo of an everyday object",),
}

#: Descriptions for the multilingual text model, in the three languages guests use.
TEXT_PROTOTYPES: dict[str, tuple[str, ...]] = {
    "phones": ("téléphone portable smartphone", "هاتف نقال", "mobile phone smartphone"),
    "electronics": (
        "chargeur câble écouteurs appareil électronique",
        "شاحن سماعات",
        "charger headphones electronics",
    ),
    "laptops-tablets": (
        "ordinateur portable tablette",
        "حاسوب محمول لوحي",
        "laptop tablet computer",
    ),
    "wallets-purses": ("portefeuille porte-monnaie", "محفظة", "wallet purse"),
    "keys": ("clés trousseau clé de voiture", "مفاتيح", "keys key ring car key"),
    "bags-luggage": ("sac valise sac à dos bagage", "حقيبة", "bag suitcase backpack luggage"),
    "jewelry-watches": (
        "montre bague collier bracelet bijou",
        "ساعة خاتم سلسلة",
        "watch ring necklace jewellery",
    ),
    "documents-cards": (
        "carte d'identité passeport permis documents carte bancaire",
        "بطاقة التعريف جواز السفر وثائق",
        "identity card passport documents bank card",
    ),
    "clothing": (
        "vêtement veste écharpe chaussures",
        "ملابس سترة حذاء",
        "clothing jacket scarf shoes",
    ),
    "other": ("objet divers", "شيء", "miscellaneous object"),
}

#: The nouns staff type for each category, by language ("any": brands and
#: loanwords shared by all three). Matching folds case, accents and Arabic letter
#: variants, so "Clés", "cles" and "CLÉS" are one word, as are "أساور" and "اساور".
#: Multi-word entries win over their parts: "clé USB" is electronics, not keys,
#: and "ordinateur portable" is a laptop, not a phone. Glasses go to "other",
#: as in the public reports.
KEYWORDS: dict[str, dict[str, tuple[str, ...]]] = {
    "phones": {
        "fr": ("téléphone", "téléphone portable", "smartphone", "portable", "gsm"),
        "ar": ("هاتف", "هواتف", "جوال", "نقال", "موبايل", "تلفون", "تليفون"),
        "en": ("phone", "cellphone", "cell phone", "mobile phone"),
        "any": (
            "iphone",
            "samsung",
            "galaxy",
            "huawei",
            "xiaomi",
            "redmi",
            "oppo",
            "nokia",
            "realme",
            "mobile",
        ),
    },
    "electronics": {
        "fr": (
            "chargeur",
            "câble",
            "écouteur",
            "écouteurs",
            "oreillettes",
            "casque",
            "casque audio",
            "enceinte",
            "haut-parleur",
            "batterie",
            "batterie externe",
            "appareil photo",
            "caméra",
            "clé usb",
            "disque dur",
            "souris",
            "télécommande",
            "adaptateur",
            "prise",
            "multiprise",
            "liseuse",
            "console",
            "manette",
            "sèche-cheveux",
            "rasoir électrique",
            "tondeuse",
        ),
        "ar": (
            "شاحن",
            "شواحن",
            "سماعة",
            "سماعات",
            "كابل",
            "بطارية",
            "باور بنك",
            "كاميرا",
            "آلة تصوير",
            "فلاش ديسك",
            "فلاشة",
            "مفتاح usb",
            "ريموت",
            "جهاز تحكم",
            "مكبر صوت",
        ),
        "en": (
            "charger",
            "cable",
            "earphones",
            "earbuds",
            "headphones",
            "headset",
            "speaker",
            "battery",
            "flash drive",
            "usb stick",
            "usb key",
            "hard drive",
            "mouse",
            "remote",
            "adapter",
            "plug",
            "e-reader",
            "controller",
            "hair dryer",
            "shaver",
        ),
        "any": ("airpods", "powerbank", "power bank", "camera", "gopro", "usb", "kindle"),
    },
    "laptops-tablets": {
        "fr": ("ordinateur", "ordinateur portable", "pc", "pc portable", "tablette"),
        "ar": (
            "حاسوب",
            "حاسوب محمول",
            "كمبيوتر",
            "كمبيوتر محمول",
            "لابتوب",
            "تابلت",
            "لوحة رقمية",
            "لوحة إلكترونية",
            "آيباد",
        ),
        "en": ("computer", "tablet", "notebook computer"),
        "any": ("laptop", "ipad", "macbook"),
    },
    "wallets-purses": {
        "fr": ("portefeuille", "porte-monnaie", "porte-cartes", "porte-carte", "bourse"),
        "ar": ("محفظة", "محافظ", "جزدان", "بزطام", "حافظة بطاقات"),
        "en": ("wallet", "purse", "card holder", "cardholder", "coin purse"),
        "any": (),
    },
    "keys": {
        "fr": ("clé", "clef", "trousseau", "porte-clé", "porte-clés", "clé de voiture"),
        "ar": ("مفتاح", "مفاتيح", "سلسلة مفاتيح"),
        "en": ("key", "keyring", "key ring", "car key", "key fob"),
        "any": (),
    },
    "bags-luggage": {
        "fr": (
            "sac",
            "sac à dos",
            "sac à main",
            "sac de sport",
            "sac banane",
            "sacoche",
            "valise",
            "bagage",
            "cartable",
            "cabas",
        ),
        "ar": ("حقيبة", "حقائب", "شنطة", "حقيبة ظهر", "حقيبة يد"),
        "en": (
            "bag",
            "backpack",
            "rucksack",
            "handbag",
            "suitcase",
            "luggage",
            "briefcase",
            "tote",
            "duffel bag",
            "satchel",
        ),
        "any": (),
    },
    "jewelry-watches": {
        "fr": (
            "montre",
            "bague",
            "collier",
            "bracelet",
            "boucle d'oreille",
            "boucles d'oreilles",
            "bijou",
            "pendentif",
            "chaîne",
            "chaînette",
            "alliance",
            "broche",
            "gourmette",
        ),
        "ar": (
            "ساعة",
            "ساعة يد",
            "خاتم",
            "خواتم",
            "قلادة",
            "سوار",
            "أساور",
            "سلسلة",
            "حلق",
            "أقراط",
            "مجوهرات",
            "دبلة",
        ),
        "en": (
            "watch",
            "wristwatch",
            "ring",
            "necklace",
            "earring",
            "earrings",
            "jewellery",
            "jewelry",
            "pendant",
            "chain",
        ),
        "any": (),
    },
    "documents-cards": {
        "fr": (
            "passeport",
            "carte d'identité",
            "carte nationale",
            "cni",
            "permis",
            "permis de conduire",
            "carte grise",
            "carte bancaire",
            "carte de crédit",
            "carte chifa",
            "carte d'étudiant",
            "carte",
            "papiers",
            "document",
            "documents",
            "dossier",
            "diplôme",
            "chéquier",
            "attestation",
        ),
        "ar": (
            "جواز",
            "جواز سفر",
            "جوازات",
            "بطاقة",
            "بطاقة تعريف",
            "بطاقة التعريف",
            "بطاقة هوية",
            "بطاقة بنكية",
            "بطاقة الشفاء",
            "رخصة",
            "رخصة سياقة",
            "رخصة قيادة",
            "وثيقة",
            "وثائق",
            "أوراق",
            "شهادة",
            "دفتر شيكات",
        ),
        "en": (
            "passport",
            "id",
            "id card",
            "identity card",
            "driving licence",
            "driving license",
            "driver's license",
            "licence",
            "license",
            "credit card",
            "bank card",
            "debit card",
            "card",
            "papers",
            "certificate",
            "chequebook",
            "checkbook",
        ),
        "any": (),
    },
    "clothing": {
        "fr": (
            "vêtement",
            "veste",
            "manteau",
            "blouson",
            "doudoune",
            "pull",
            "gilet",
            "chemise",
            "t-shirt",
            "tee-shirt",
            "robe",
            "jupe",
            "pantalon",
            "jean",
            "short",
            "écharpe",
            "foulard",
            "châle",
            "chapeau",
            "casquette",
            "bonnet",
            "gant",
            "chaussure",
            "basket",
            "sandale",
            "claquette",
            "pantoufle",
            "pyjama",
            "maillot",
            "maillot de bain",
            "ceinture",
            "cravate",
            "chaussette",
            "hijab",
            "djellaba",
            "kachabia",
            "burnous",
            "gandoura",
            "survêtement",
            "jogging",
        ),
        "ar": (
            "ملابس",
            "لباس",
            "سترة",
            "جاكيت",
            "معطف",
            "قميص",
            "سروال",
            "بنطلون",
            "فستان",
            "تنورة",
            "حذاء",
            "أحذية",
            "صندل",
            "قبعة",
            "طاقية",
            "وشاح",
            "شال",
            "قفازات",
            "حزام",
            "جوارب",
            "حجاب",
            "عباءة",
            "جلابة",
            "قندورة",
            "برنوس",
            "قشابية",
            "بيجامة",
            "لباس سباحة",
        ),
        "en": (
            "clothes",
            "clothing",
            "jacket",
            "coat",
            "sweater",
            "jumper",
            "hoodie",
            "cardigan",
            "shirt",
            "t-shirt",
            "dress",
            "skirt",
            "trousers",
            "pants",
            "jeans",
            "shorts",
            "scarf",
            "hat",
            "cap",
            "beanie",
            "glove",
            "shoe",
            "sneaker",
            "trainers",
            "boot",
            "sandal",
            "slipper",
            "flip flops",
            "pyjamas",
            "swimsuit",
            "belt",
            "tie",
            "sock",
        ),
        "any": (),
    },
    "other": {
        "fr": (
            "lunettes",
            "lunettes de soleil",
            "lunettes de vue",
            "parapluie",
            "peluche",
            "doudou",
            "jouet",
            "poupée",
            "livre",
            "cahier",
            "trousse",
            "trousse de toilette",
            "trousse de maquillage",
            "maquillage",
            "parfum",
            "gourde",
            "bouteille",
            "thermos",
            "médicament",
            "oreiller",
            "coussin",
            "brosse à dents",
            "brosse",
            "peigne",
            "poussette",
            "siège auto",
            "serviette",
        ),
        "ar": (
            "نظارات",
            "نظارة",
            "نظارات شمسية",
            "مظلة",
            "شمسية",
            "لعبة",
            "دمية",
            "كتاب",
            "دفتر",
            "عطر",
            "قارورة",
            "زجاجة",
            "دواء",
            "أدوية",
            "وسادة",
            "مشط",
            "فرشاة أسنان",
        ),
        "en": (
            "glasses",
            "sunglasses",
            "spectacles",
            "umbrella",
            "toy",
            "teddy",
            "teddy bear",
            "doll",
            "book",
            "perfume",
            "bottle",
            "water bottle",
            "flask",
            "medicine",
            "pillow",
            "toiletry bag",
            "makeup",
            "make-up",
            "hairbrush",
            "comb",
            "stroller",
            "towel",
        ),
        "any": (),
    },
}

#: How much a lexicon hit outweighs the text model when both have a say.
LEXICON_WEIGHT = 0.75
#: The noun that names the object takes this share when a title names several.
HEAD_SHARE = 0.7

_ARABIC_PREFIXES = ("وال", "بال", "فال", "كال")
_TOKEN = re.compile(r"\w+")


def _fold(text: str) -> str:
    """Lower case without accents, Arabic short vowels or letter variants."""
    decomposed = unicodedata.normalize("NFKD", text.lower())
    stripped = "".join(c for c in decomposed if not unicodedata.combining(c))
    return stripped.replace("ـ", "").replace("ى", "ي").replace("ة", "ه")


def _tokens(text: str) -> list[str]:
    out = []
    for token in _TOKEN.findall(_fold(text)):
        #  The Arabic article and its proclitics: "المفاتيح" and "مفاتيح" are one word.
        if len(token) > 4 and token.startswith(_ARABIC_PREFIXES):
            token = token[3:]
        elif len(token) > 3 and token.startswith(("ال", "لل")):
            token = token[2:]
        out.append(token)
    return out


def _same(token: str, word: str) -> bool:
    """Equal, or equal once a final plural mark is dropped ("clés" / "clé", "bijoux")."""
    if token == word:
        return True
    return min(len(token), len(word)) >= 3 and token.rstrip("sx") == word.rstrip("sx")


#: (words, category, language), longest entries first so they claim their words.
_LEXICON: list[tuple[tuple[str, ...], str, str]] = sorted(
    (
        (tuple(_tokens(entry)), slug, lang)
        for slug, by_lang in KEYWORDS.items()
        for lang, entries in by_lang.items()
        for entry in entries
    ),
    key=lambda row: -len(row[0]),
)


def keyword_categories(text: str) -> list[str]:
    """Categories the words of `text` name, the object's own noun first.

    French and Arabic put the noun that names the object first ("chargeur
    d'ordinateur", "شاحن حاسوب"); English puts it last ("laptop charger"). So
    the head is the first hit unless every hit is English or a shared brand.
    """
    tokens = _tokens(text)
    used = [False] * len(tokens)
    hits: list[tuple[int, str, str]] = []
    for words, slug, lang in _LEXICON:
        size = len(words)
        for start in range(len(tokens) - size + 1):
            if any(used[start : start + size]):
                continue
            if all(_same(tokens[start + k], words[k]) for k in range(size)):
                hits.append((start, slug, lang))
                used[start : start + size] = [True] * size
    hits.sort()
    if hits and all(lang in ("en", "any") for _, _, lang in hits):
        hits.reverse()
    ordered: list[str] = []
    for _, slug, _ in hits:
        if slug not in ordered:
            ordered.append(slug)
    return ordered


def blend(
    named: Sequence[str], model: Mapping[str, float], *, top: int = 3
) -> list[tuple[str, float]]:
    """Mix lexicon hits (head first) with the text model's distribution."""
    lexicon: dict[str, float] = {}
    if named:
        rest = named[1:]
        lexicon[named[0]] = HEAD_SHARE if rest else 1.0
        for slug in rest:
            lexicon[slug] = (1.0 - HEAD_SHARE) / len(rest)
    weight = LEXICON_WEIGHT if lexicon else 0.0
    scores = {
        slug: weight * lexicon.get(slug, 0.0) + (1.0 - weight) * model.get(slug, 0.0)
        for slug in set(model) | set(lexicon)
    }
    return sorted(scores.items(), key=lambda pair: -pair[1])[:top]


#: CLIP similarities cluster in a narrow band; this sharpens them into a
#: readable distribution (the value CLIP itself was trained with).
IMAGE_TEMPERATURE = 100.0
#: Sentence-embedding similarities are spread wider, so they need less.
TEXT_TEMPERATURE = 20.0
TOP = 3


def _normalise(vector: Sequence[float]) -> list[float]:
    norm = math.sqrt(sum(v * v for v in vector)) or 1.0
    return [v / norm for v in vector]


def _mean(vectors: Sequence[Sequence[float]]) -> list[float]:
    count = len(vectors)
    return _normalise([sum(column) / count for column in zip(*vectors, strict=True)])


def rank(
    vector: Sequence[float],
    prototypes: Mapping[str, Sequence[float]],
    *,
    temperature: float,
    top: int = TOP,
) -> list[tuple[str, float]]:
    """Softmax over cosine similarities to each prototype, best first."""
    query = _normalise(vector)
    scores = {
        slug: sum(a * b for a, b in zip(query, _normalise(proto), strict=True))
        for slug, proto in prototypes.items()
    }
    peak = max(scores.values())
    weights = {slug: math.exp(temperature * (s - peak)) for slug, s in scores.items()}
    total = sum(weights.values())
    ranked = sorted(((slug, w / total) for slug, w in weights.items()), key=lambda p: -p[1])
    return ranked[:top]


_lock = threading.Lock()
_image_prototypes: dict[str, list[float]] | None = None
_text_prototypes: dict[str, list[float]] | None = None


def _image_protos() -> dict[str, list[float]]:
    global _image_prototypes
    with _lock:
        if _image_prototypes is None:
            from app.ml.registry import get_image_model

            model = get_image_model()
            _image_prototypes = {
                slug: _mean(model.encode(list(prompts), normalize_embeddings=True).tolist())
                for slug, prompts in IMAGE_PROMPTS.items()
            }
    return _image_prototypes


def _text_protos() -> dict[str, list[float]]:
    global _text_prototypes
    with _lock:
        if _text_prototypes is None:
            from app.ml.text import encode

            _text_prototypes = {
                slug: _mean(encode(list(phrases))) for slug, phrases in TEXT_PROTOTYPES.items()
            }
    return _text_prototypes


def suggest_from_image(vector: Sequence[float]) -> list[dict[str, object]]:
    """Category suggestions for a CLIP image vector."""
    return [
        {"slug": slug, "score": round(score, 4), "source": "image"}
        for slug, score in rank(vector, _image_protos(), temperature=IMAGE_TEMPERATURE)
    ]


def suggest_from_text(
    vector: Sequence[float],
    *,
    title: str = "",
    description: str | None = None,
    is_document: bool = False,
) -> list[dict[str, object]]:
    """Category suggestions from an item's words: the lexicon first, then the model.

    The title is read first; the description only when the title names nothing
    (it often mentions other objects: "found under a bag"). Staff ticking
    "identity document" is the strongest evidence of all.
    """
    protos = _text_protos()
    model = dict(rank(vector, protos, temperature=TEXT_TEMPERATURE, top=len(protos)))
    named = keyword_categories(title) or keyword_categories(description or "")
    if is_document:
        named = ["documents-cards", *(slug for slug in named if slug != "documents-cards")]
    return [
        {"slug": slug, "score": round(score, 4), "source": "text"}
        for slug, score in blend(named, model)
    ]
