#!/usr/bin/env python3
"""
Khu Vườn Trên Mây 3D (Sky Garden) — Backend State, Seed Drop Engine,
Watering Cooldowns (Server UTC+7), Harvesting & Playful Fruit Stealing.
"""

from __future__ import annotations

import random
import uuid
from datetime import datetime, timedelta, timezone

VN_TZ = timezone(timedelta(hours=7))

RARITY_ORDER = ["common", "rare", "epic", "legendary", "mythic"]

RARITY_META = {
    "common": {
        "id": "common",
        "label": "Thường",
        "color": "#22c55e",
        "bg": "#dcfce7",
        "potStyle": "terracotta",
        "weight": 50,
    },
    "rare": {
        "id": "rare",
        "label": "Hiếm",
        "color": "#3b82f6",
        "bg": "#dbeafe",
        "potStyle": "ceramic",
        "weight": 28,
    },
    "epic": {
        "id": "epic",
        "label": "Sử thi",
        "color": "#a855f7",
        "bg": "#f3e8ff",
        "potStyle": "amethyst",
        "weight": 15,
    },
    "legendary": {
        "id": "legendary",
        "label": "Huyền thoại",
        "color": "#f59e0b",
        "bg": "#fef3c7",
        "potStyle": "gold",
        "weight": 6,
    },
    "mythic": {
        "id": "mythic",
        "label": "Thần thoại",
        "color": "#ec4899",
        "bg": "#fce7f3",
        "potStyle": "prismatic",
        "weight": 1,
    },
}

CATEGORY_META = {
    "fruit": {
        "id": "fruit",
        "label": "Cây ăn quả",
        "shortLabel": "Ăn quả",
        "harvestUnit": "quả",
        "yieldTitle": "Quả chín hiện có",
        "stealable": True,
        "stealAction": "Hái trộm quả",
        "stealPinLabel": "Trộm quả",
    },
    "flower": {
        "id": "flower",
        "label": "Cây hoa",
        "shortLabel": "Hoa",
        "harvestUnit": "phấn hoa",
        "yieldTitle": "Phấn hoa hiện có",
        "stealable": True,
        "stealAction": "Trộm phấn hoa",
        "stealPinLabel": "Trộm phấn",
    },
    "ornamental": {
        "id": "ornamental",
        "label": "Cây cảnh",
        "shortLabel": "Cây cảnh",
        "harvestUnit": "tinh túy",
        "yieldTitle": "Tinh túy hiện có",
        "stealable": False,
        "stealAction": "",
        "stealPinLabel": "",
    },
}

# 30 species across 5 rarities & 3 categories (12 fruit, 10 flower, 8 ornamental)
# Cooldowns strictly in the 2-4 hour range (105-240 minutes) with unique species traits
PLANT_CATALOG = [
    # =========================================================================
    # COMMON (50%) — 8 loài (3 ăn quả, 2 hoa, 3 cây cảnh)
    # =========================================================================
    {
        "id": "clover",
        "name": "Cỏ Bốn Lá May Mắn",
        "category": "ornamental",
        "rarity": "common",
        "waterNeeded": 3,
        "cooldownMinutes": 120,
        "vitality": 30,
        "fruitName": "Lá Ngọc",
        "fruitPoints": 15,
        "maxFruits": 4,
        "fruitRegenMinutes": 240,
        "modelType": "clover",
        "colors": {"primary": "#22c55e", "secondary": "#86efac", "accent": "#fde047", "fruit": "#4ade80"},
        "trait": {"code": "lucky_water", "name": "Lộc May Mắn", "desc": "Mỗi lần tưới có 25% cơ hội nhận thêm +15 Giọt Nắng thưởng."},
        "desc": "Cụm cỏ bốn lá xanh mướt mang lại may mắn cho mọi bài kiểm tra.",
    },
    {
        "id": "sunflower",
        "name": "Hướng Dương Mặt Trời",
        "category": "flower",
        "rarity": "common",
        "waterNeeded": 3,
        "cooldownMinutes": 120,
        "vitality": 36,
        "fruitName": "Phấn Hướng Dương",
        "fruitPoints": 18,
        "maxFruits": 4,
        "fruitRegenMinutes": 240,
        "modelType": "sunflower",
        "colors": {"primary": "#facc15", "secondary": "#f59e0b", "accent": "#78350f", "fruit": "#fde047"},
        "trait": {"code": "daylight_boost", "name": "Đón Nắng Sớm", "desc": "Tưới vào ban ngày (06:00–17:59) nhận thêm +8 Giọt Nắng."},
        "desc": "Đóa hướng dương rực rỡ luôn xoay mình về phía ánh nắng trên tầng mây.",
    },
    {
        "id": "daisy",
        "name": "Cúc Họa Mi Mây",
        "category": "flower",
        "rarity": "common",
        "waterNeeded": 3,
        "cooldownMinutes": 105,
        "vitality": 32,
        "fruitName": "Phấn Cúc Trắng",
        "fruitPoints": 16,
        "maxFruits": 4,
        "fruitRegenMinutes": 240,
        "modelType": "daisy",
        "colors": {"primary": "#ffffff", "secondary": "#e0f2fe", "accent": "#fbbf24", "fruit": "#fef08a"},
        "trait": {"code": "fast_bloom", "name": "Sương Mai Nhanh Lớn", "desc": "Rút ngắn 15 phút chờ giữa mỗi lần tưới (1g 45p/lần)."},
        "desc": "Những bông cúc trắng tinh khôi đung đưa nhẹ nhàng giữa làn gió sớm.",
    },
    {
        "id": "cactus",
        "name": "Xương Rồng Nở Hoa",
        "category": "ornamental",
        "rarity": "common",
        "waterNeeded": 3,
        "cooldownMinutes": 120,
        "vitality": 40,
        "fruitName": "Giọt Xương Rồng",
        "fruitPoints": 20,
        "maxFruits": 4,
        "fruitRegenMinutes": 240,
        "modelType": "cactus",
        "colors": {"primary": "#16a34a", "secondary": "#4ade80", "accent": "#fb7185", "fruit": "#f43f5e"},
        "trait": {"code": "thorn_guard", "name": "Sức Sống Sa Mạc", "desc": "Miễn nhiễm khô đất (không rũ lá) & tăng +12% Sinh khí vào ban ngày."},
        "desc": "Sức sống bền bỉ trên mây cao, nở bông hoa hồng rực ở đỉnh.",
    },
    {
        "id": "strawberry",
        "name": "Dâu Tây Mây Đỏ",
        "category": "fruit",
        "rarity": "common",
        "waterNeeded": 3,
        "cooldownMinutes": 120,
        "vitality": 34,
        "fruitName": "Quả Dâu Tây",
        "fruitPoints": 17,
        "maxFruits": 4,
        "fruitRegenMinutes": 192,
        "modelType": "berry_bush",
        "colors": {"primary": "#ef4444", "secondary": "#fca5a5", "accent": "#ffffff", "fruit": "#ef4444"},
        "trait": {"code": "sweet_berry", "name": "Hương Dâu Ngọt", "desc": "Kết trái mới nhanh hơn 20% (3g 12p/quả) để thu hoạch liên tục."},
        "desc": "Bụi dâu tây trĩu quả đỏ mọng thơm lừng, rất hay bị bạn bè ghé hái trộm.",
    },
    {
        "id": "orange_tree",
        "name": "Cây Cam Ngọt Nắng Mai",
        "category": "fruit",
        "rarity": "common",
        "waterNeeded": 3,
        "cooldownMinutes": 120,
        "vitality": 38,
        "fruitName": "Quả Cam Vàng",
        "fruitPoints": 19,
        "maxFruits": 4,
        "fruitRegenMinutes": 240,
        "modelType": "citrus_tree",
        "colors": {"primary": "#22c55e", "secondary": "#4ade80", "accent": "#fb923c", "fruit": "#f97316"},
        "trait": {"code": "vitamin_sun", "name": "Trái Cam Rực Nắng", "desc": "Tưới ban ngày (06:00–17:59) nhận thêm +6 Giọt Nắng tươi mát."},
        "desc": "Tán cam tròn xanh mướt sai trĩu những trái cam chín mọng ánh nắng.",
    },
    {
        "id": "apple_red",
        "name": "Cây Táo Đỏ Vườn Mây",
        "category": "fruit",
        "rarity": "common",
        "waterNeeded": 3,
        "cooldownMinutes": 120,
        "vitality": 42,
        "fruitName": "Quả Táo Đỏ",
        "fruitPoints": 20,
        "maxFruits": 4,
        "fruitRegenMinutes": 240,
        "modelType": "tree_fruit",
        "colors": {"primary": "#16a34a", "secondary": "#86efac", "accent": "#ef4444", "fruit": "#dc2626"},
        "trait": {"code": "crisp_harvest", "name": "Táo Giòn Mọng Nước", "desc": "Thu hoạch khi đầy 4/4 quả được thưởng thêm +15% Giọt Nắng."},
        "desc": "Giống táo đỏ giòn ngọt kinh điển của những khu vườn trên tầng mây.",
    },
    {
        "id": "bamboo_cloud",
        "name": "Trúc Mây Thanh Nhã",
        "category": "ornamental",
        "rarity": "common",
        "waterNeeded": 3,
        "cooldownMinutes": 105,
        "vitality": 38,
        "fruitName": "Lộc Trúc Xanh",
        "fruitPoints": 18,
        "maxFruits": 4,
        "fruitRegenMinutes": 240,
        "modelType": "bamboo",
        "colors": {"primary": "#10b981", "secondary": "#6ee7b7", "accent": "#a7f3d0", "fruit": "#34d399"},
        "trait": {"code": "zen_growth", "name": "Trúc Vươn Cao", "desc": "Rút ngắn 15 phút chờ tưới (1g 45p/lần) & thuộc cây cảnh nên không bị trộm."},
        "desc": "Khóm trúc xanh vươn thẳng thanh cao, xào xạc giữa làn gió tầng mây.",
    },
    # =========================================================================
    # RARE (28%) — 8 loài (4 ăn quả, 4 hoa)
    # =========================================================================
    {
        "id": "tulip",
        "name": "Tulip Cầu Vồng",
        "category": "flower",
        "rarity": "rare",
        "waterNeeded": 4,
        "cooldownMinutes": 150,
        "vitality": 78,
        "fruitName": "Phấn Tulip Ngọc",
        "fruitPoints": 32,
        "maxFruits": 4,
        "fruitRegenMinutes": 240,
        "modelType": "tulip",
        "colors": {"primary": "#f43f5e", "secondary": "#fb923c", "accent": "#fde047", "fruit": "#fb7185"},
        "trait": {"code": "full_harvest_bonus", "name": "Sắc Màu Rực Rỡ", "desc": "Thu hoạch khi đầy 4/4 phấn hoa được thưởng thêm +25% Giọt Nắng."},
        "desc": "Bông tulip nhiều sắc màu bung nở rực rỡ mỗi khi đón nắng mai.",
    },
    {
        "id": "lavender",
        "name": "Oải Hương Hoàng Hôn",
        "category": "flower",
        "rarity": "rare",
        "waterNeeded": 4,
        "cooldownMinutes": 150,
        "vitality": 82,
        "fruitName": "Phấn Oải Hương",
        "fruitPoints": 34,
        "maxFruits": 4,
        "fruitRegenMinutes": 240,
        "modelType": "lavender",
        "colors": {"primary": "#8b5cf6", "secondary": "#c4b5fd", "accent": "#6d28d9", "fruit": "#c084fc"},
        "trait": {"code": "twilight_aroma", "name": "Hương Chiều Tím", "desc": "Tưới hoặc thu hoạch khung 17:00–22:59 tăng +20% Giọt Nắng."},
        "desc": "Tỏa hương dịu nhẹ giúp đầu óc tỉnh táo sau những giờ giải toán căng thẳng.",
    },
    {
        "id": "peach",
        "name": "Đào Tiên Mây Trắng",
        "category": "fruit",
        "rarity": "rare",
        "waterNeeded": 4,
        "cooldownMinutes": 150,
        "vitality": 90,
        "fruitName": "Quả Đào Tiên",
        "fruitPoints": 38,
        "maxFruits": 4,
        "fruitRegenMinutes": 180,
        "modelType": "tree_fruit",
        "colors": {"primary": "#f472b6", "secondary": "#fbcfe8", "accent": "#fb7185", "fruit": "#fda4af"},
        "trait": {"code": "bountiful_fruit", "name": "Sai Quả Mùa Mây", "desc": "Kết trái mới nhanh hơn 25% (3 giờ/quả thay vì 4 giờ)."},
        "desc": "Cây đào tiên tán hồng mộng mơ kết những trái đào ngọt lịm dễ bị bạn bè để mắt!",
    },
    {
        "id": "lotus_snow",
        "name": "Sen Tuyết Băng Giá",
        "category": "flower",
        "rarity": "rare",
        "waterNeeded": 4,
        "cooldownMinutes": 150,
        "vitality": 86,
        "fruitName": "Phấn Sen Tuyết",
        "fruitPoints": 36,
        "maxFruits": 4,
        "fruitRegenMinutes": 240,
        "modelType": "lotus",
        "colors": {"primary": "#38bdf8", "secondary": "#e0f2fe", "accent": "#7dd3fc", "fruit": "#bae6fd"},
        "trait": {"code": "frost_shield", "name": "Khiên Băng Bảo Vệ", "desc": "Luôn giữ an toàn tối thiểu 2 phần phấn hoa cuối, chống trộm sạch."},
        "desc": "Đóa sen trong suốt như pha lê tuyết, chỉ nở trên đỉnh mây cao.",
    },
    {
        "id": "mango_gold",
        "name": "Cây Xoài Cát Hoàng Kim",
        "category": "fruit",
        "rarity": "rare",
        "waterNeeded": 4,
        "cooldownMinutes": 150,
        "vitality": 88,
        "fruitName": "Quả Xoài Chín",
        "fruitPoints": 35,
        "maxFruits": 5,
        "fruitRegenMinutes": 240,
        "modelType": "mango_tree",
        "colors": {"primary": "#15803d", "secondary": "#4ade80", "accent": "#facc15", "fruit": "#facc15"},
        "trait": {"code": "tropical_sweet", "name": "Mùa Xoài Chín Rộ", "desc": "Tán rộng chứa tối đa 5 quả/đợt thay vì 4 quả như cây Hiếm khác."},
        "desc": "Những trái xoài vàng ươm ngọt lịm lủng lẳng dưới tán lá xanh mướt.",
    },
    {
        "id": "cherry_tree",
        "name": "Cây Anh Đào Trái Mọng",
        "category": "fruit",
        "rarity": "rare",
        "waterNeeded": 4,
        "cooldownMinutes": 150,
        "vitality": 92,
        "fruitName": "Chùm Cherry Đỏ",
        "fruitPoints": 36,
        "maxFruits": 4,
        "fruitRegenMinutes": 240,
        "modelType": "cherry_tree",
        "colors": {"primary": "#166534", "secondary": "#86efac", "accent": "#e11d48", "fruit": "#e11d48"},
        "trait": {"code": "twin_cherry", "name": "Cherry Song Sinh", "desc": "Mỗi lần thu hoạch có 30% cơ hội nhận thêm +25 Giọt Nắng thưởng."},
        "desc": "Từng cặp cherry đỏ thẫm bóng bẩy treo khắp cành, cực hấp dẫn dân phá vườn.",
    },
    {
        "id": "grape_vine",
        "name": "Giàn Nho Tím Mây Trời",
        "category": "fruit",
        "rarity": "rare",
        "waterNeeded": 4,
        "cooldownMinutes": 150,
        "vitality": 85,
        "fruitName": "Chùm Nho Tím",
        "fruitPoints": 37,
        "maxFruits": 4,
        "fruitRegenMinutes": 192,
        "modelType": "grape_vine",
        "colors": {"primary": "#22c55e", "secondary": "#86efac", "accent": "#9333ea", "fruit": "#7e22ce"},
        "trait": {"code": "vine_bounty", "name": "Chùm Nho Trĩu Quả", "desc": "Kết chùm nho mới nhanh hơn 20% (3g 12p/chùm)."},
        "desc": "Giàn gỗ mini phủ đầy dây nho leo với những chùm nho tím mọng ngọt.",
    },
    {
        "id": "hydrangea",
        "name": "Cẩm Tú Cầu Sương Mai",
        "category": "flower",
        "rarity": "rare",
        "waterNeeded": 4,
        "cooldownMinutes": 150,
        "vitality": 84,
        "fruitName": "Phấn Tú Cầu",
        "fruitPoints": 35,
        "maxFruits": 4,
        "fruitRegenMinutes": 240,
        "modelType": "hydrangea",
        "colors": {"primary": "#60a5fa", "secondary": "#c4b5fd", "accent": "#e0f2fe", "fruit": "#93c5fd"},
        "trait": {"code": "morning_dew", "name": "Đọng Sương Sớm", "desc": "Thu hoạch phấn hoa buổi sáng (05:00–11:59) tăng +25% Giọt Nắng."},
        "desc": "Chùm hoa cẩm tú cầu xanh tím mềm mại như những cụm mây thu nhỏ.",
    },
    # =========================================================================
    # EPIC (15%) — 6 loài (2 ăn quả, 2 hoa, 2 cây cảnh)
    # =========================================================================
    {
        "id": "sakura_bonsai",
        "name": "Bonsai Anh Đào Ánh Trăng",
        "category": "ornamental",
        "rarity": "epic",
        "waterNeeded": 5,
        "cooldownMinutes": 180,
        "vitality": 175,
        "fruitName": "Tinh Hoa Anh Đào",
        "fruitPoints": 65,
        "maxFruits": 4,
        "fruitRegenMinutes": 240,
        "modelType": "bonsai",
        "colors": {"primary": "#ec4899", "secondary": "#fbcfe8", "accent": "#7c2d12", "fruit": "#f472b6"},
        "trait": {"code": "moon_vitality", "name": "Ánh Trăng Đêm", "desc": "Tăng +25% Sinh khí vào ban đêm (18:00–05:59) & không thể bị trộm."},
        "desc": "Dáng bonsai cổ thụ uốn lượn với tán hoa anh đào lung linh phát sáng.",
    },
    {
        "id": "crystal_rose",
        "name": "Hoa Hồng Pha Lê",
        "category": "flower",
        "rarity": "epic",
        "waterNeeded": 5,
        "cooldownMinutes": 180,
        "vitality": 190,
        "fruitName": "Phấn Hồng Pha Lê",
        "fruitPoints": 72,
        "maxFruits": 4,
        "fruitRegenMinutes": 240,
        "modelType": "crystal_rose",
        "colors": {"primary": "#c026d3", "secondary": "#f0abfc", "accent": "#38bdf8", "fruit": "#e879f9"},
        "trait": {"code": "crystal_counter", "name": "Gai Pha Lê Phản Đòn", "desc": "Khi bị trộm phấn hoa, tự động hoàn 30% Giọt Nắng về túi chủ vườn."},
        "desc": "Từng cánh hồng kết tinh từ pha lê tím lấp lánh dưới ánh sao.",
    },
    {
        "id": "lantern_shroom",
        "name": "Nấm Đèn Lồng Đom Đóm",
        "category": "ornamental",
        "rarity": "epic",
        "waterNeeded": 5,
        "cooldownMinutes": 180,
        "vitality": 185,
        "fruitName": "Bào Tử Đom Đóm",
        "fruitPoints": 68,
        "maxFruits": 4,
        "fruitRegenMinutes": 240,
        "modelType": "mushroom",
        "colors": {"primary": "#06b6d4", "secondary": "#67e8f9", "accent": "#818cf8", "fruit": "#22d3ee"},
        "trait": {"code": "firefly_night", "name": "Đom Đóm Dẫn Đường", "desc": "Mỗi lần tưới buổi tối (18:00–05:59) được thưởng thêm +20 Giọt Nắng."},
        "desc": "Cụm nấm phát quang rực rỡ như những chiếc đèn lồng giữa trời đêm.",
    },
    {
        "id": "dragon_fruit",
        "name": "Thanh Long Ruột Đỏ",
        "category": "fruit",
        "rarity": "epic",
        "waterNeeded": 5,
        "cooldownMinutes": 180,
        "vitality": 188,
        "fruitName": "Quả Thanh Long",
        "fruitPoints": 70,
        "maxFruits": 4,
        "fruitRegenMinutes": 240,
        "modelType": "dragon_fruit",
        "colors": {"primary": "#16a34a", "secondary": "#4ade80", "accent": "#ec4899", "fruit": "#db2777"},
        "trait": {"code": "ruby_thorns", "name": "Vỏ Gai Hồng Ngọc", "desc": "Giảm 25% Giọt Nắng của kẻ lén hái trộm quả trên chậu này."},
        "desc": "Nhánh thanh long xanh rũ duyên dáng kết những trái đỏ rực bắt mắt.",
    },
    {
        "id": "pomegranate",
        "name": "Cây Lựu Ngọc Bảo",
        "category": "fruit",
        "rarity": "epic",
        "waterNeeded": 5,
        "cooldownMinutes": 180,
        "vitality": 195,
        "fruitName": "Quả Lựu Ngọc",
        "fruitPoints": 74,
        "maxFruits": 4,
        "fruitRegenMinutes": 240,
        "modelType": "tree_fruit",
        "colors": {"primary": "#15803d", "secondary": "#4ade80", "accent": "#f43f5e", "fruit": "#be123c"},
        "trait": {"code": "jewel_seeds", "name": "Hạt Ngọc Đầy Quả", "desc": "Thu hoạch khi đầy 4/4 quả được thưởng thêm +30% Giọt Nắng."},
        "desc": "Cây lựu quý kết trái đỏ mọng chứa hàng trăm hạt lấp lánh như hồng ngọc.",
    },
    {
        "id": "moon_orchid",
        "name": "Lan Hồ Điệp Ánh Trăng",
        "category": "flower",
        "rarity": "epic",
        "waterNeeded": 5,
        "cooldownMinutes": 180,
        "vitality": 192,
        "fruitName": "Phấn Lan Trăng",
        "fruitPoints": 73,
        "maxFruits": 4,
        "fruitRegenMinutes": 240,
        "modelType": "orchid",
        "colors": {"primary": "#f8fafc", "secondary": "#e9d5ff", "accent": "#a855f7", "fruit": "#d8b4fe"},
        "trait": {"code": "lunar_pollen", "name": "Hương Lan Đêm", "desc": "Thu hoạch phấn hoa vào ban đêm (18:00–05:59) tăng +25% Giọt Nắng."},
        "desc": "Nhành lan hồ điệp kiêu sa tỏa hương thanh khiết mỗi khi trăng lên.",
    },
    # =========================================================================
    # LEGENDARY (6%) — 5 loài (2 ăn quả, 1 hoa, 2 cây cảnh)
    # =========================================================================
    {
        "id": "galaxy_tree",
        "name": "Cây Ngân Hà Tinh Vân",
        "category": "ornamental",
        "rarity": "legendary",
        "waterNeeded": 5,
        "cooldownMinutes": 210,
        "vitality": 370,
        "fruitName": "Tinh Vân Vũ Trụ",
        "fruitPoints": 135,
        "maxFruits": 5,
        "fruitRegenMinutes": 240,
        "modelType": "galaxy",
        "colors": {"primary": "#6366f1", "secondary": "#38bdf8", "accent": "#fde047", "fruit": "#facc15"},
        "trait": {"code": "cosmic_aura", "name": "Hấp Dẫn Vũ Trụ", "desc": "Khi trưởng thành, cộng thêm +5% Sinh khí cho toàn bộ đảo mây."},
        "desc": "Tán cây chứa cả dải ngân hà thu nhỏ với những hành tinh quay xung quanh.",
    },
    {
        "id": "phoenix_bloom",
        "name": "Hoa Phượng Hoàng Lửa",
        "category": "flower",
        "rarity": "legendary",
        "waterNeeded": 5,
        "cooldownMinutes": 210,
        "vitality": 395,
        "fruitName": "Phấn Phượng Hoàng",
        "fruitPoints": 142,
        "maxFruits": 5,
        "fruitRegenMinutes": 240,
        "modelType": "phoenix",
        "colors": {"primary": "#f97316", "secondary": "#ef4444", "accent": "#fde047", "fruit": "#fb923c"},
        "trait": {"code": "ember_rebirth", "name": "Tái Sinh Rực Cháy", "desc": "Bền bỉ hơn các loài khác: tăng thêm +1 đợt thu hoạch (tổng 4 lần thay vì 3 lần)."},
        "desc": "Cánh hoa rực cháy như đôi cánh phượng hoàng vươn cao trên tầng mây.",
    },
    {
        "id": "golden_apple",
        "name": "Cây Táo Vàng Huyền Thoại",
        "category": "fruit",
        "rarity": "legendary",
        "waterNeeded": 5,
        "cooldownMinutes": 210,
        "vitality": 420,
        "fruitName": "Quả Táo Vàng",
        "fruitPoints": 150,
        "maxFruits": 5,
        "fruitRegenMinutes": 240,
        "modelType": "golden_tree",
        "colors": {"primary": "#f59e0b", "secondary": "#fde047", "accent": "#fef08a", "fruit": "#fbbf24"},
        "trait": {"code": "golden_bounty", "name": "Kho Báu Hoàng Kim", "desc": "Giá trị mỗi quả cực cao (150 Giọt Nắng/quả), tâm điểm săn lùng của cả lớp."},
        "desc": "Mục tiêu săn lùng số 1 của mọi tay trộm quả trong lớp!",
    },
    {
        "id": "star_melon",
        "name": "Dưa Hoàng Kim Tinh Tú",
        "category": "fruit",
        "rarity": "legendary",
        "waterNeeded": 5,
        "cooldownMinutes": 210,
        "vitality": 405,
        "fruitName": "Quả Dưa Hoàng Kim",
        "fruitPoints": 145,
        "maxFruits": 5,
        "fruitRegenMinutes": 240,
        "modelType": "melon_vine",
        "colors": {"primary": "#16a34a", "secondary": "#86efac", "accent": "#fbbf24", "fruit": "#f59e0b"},
        "trait": {"code": "royal_melon", "name": "Vỏ Hoàng Kim", "desc": "Luôn giữ an toàn tối thiểu 2 quả cuối khi bị bạn bè ghé hái trộm."},
        "desc": "Giống dưa quý hiếm vỏ ánh vàng mật ngọt, phát hương thơm khắp đảo mây.",
    },
    {
        "id": "pine_ancient",
        "name": "Tùng La Hán Cổ Thụ",
        "category": "ornamental",
        "rarity": "legendary",
        "waterNeeded": 5,
        "cooldownMinutes": 210,
        "vitality": 410,
        "fruitName": "Ngọc Tùng Cổ",
        "fruitPoints": 140,
        "maxFruits": 5,
        "fruitRegenMinutes": 240,
        "modelType": "ancient_pine",
        "colors": {"primary": "#065f46", "secondary": "#10b981", "accent": "#78350f", "fruit": "#34d399"},
        "trait": {"code": "ancient_vigor", "name": "Khí Phách Cổ Thụ", "desc": "Cộng thêm +6% Sinh khí toàn đảo mây & là cây cảnh nên không bị trộm."},
        "desc": "Cây tùng cổ thế rồng bay trăm năm tuổi, biểu trưng cho sự bền bỉ vững vàng.",
    },
    # =========================================================================
    # MYTHIC (1%) — 3 loài (1 ăn quả, 1 hoa, 1 cây cảnh)
    # =========================================================================
    {
        "id": "eternal_wisdom",
        "name": "Cây Tri Thức Vĩnh Cửu",
        "category": "ornamental",
        "rarity": "mythic",
        "waterNeeded": 6,
        "cooldownMinutes": 240,
        "vitality": 860,
        "fruitName": "Tinh Hoa Toán Học",
        "fruitPoints": 280,
        "maxFruits": 5,
        "fruitRegenMinutes": 240,
        "modelType": "wisdom_tree",
        "colors": {"primary": "#ec4899", "secondary": "#38bdf8", "accent": "#fde047", "fruit": "#f472b6"},
        "trait": {"code": "scholar_aura", "name": "Hào Quang Học Giả", "desc": "Tăng +10% Sinh khí toàn đảo & thêm +1 lượt phá vườn/ngày cho chủ vườn."},
        "desc": "Cổ thụ ngũ sắc tỏa hào quang vĩnh cửu — biểu tượng tối thượng của học giả.",
    },
    {
        "id": "starlight_lotus",
        "name": "Liên Hoa Tinh Tú",
        "category": "flower",
        "rarity": "mythic",
        "waterNeeded": 6,
        "cooldownMinutes": 240,
        "vitality": 920,
        "fruitName": "Phấn Liên Hoa",
        "fruitPoints": 300,
        "maxFruits": 5,
        "fruitRegenMinutes": 160,
        "modelType": "star_lotus",
        "colors": {"primary": "#a855f7", "secondary": "#f472b6", "accent": "#38bdf8", "fruit": "#fde047"},
        "trait": {"code": "star_ward", "name": "Kết Giới Tinh Tú", "desc": "Miễn nhiễm hoàn toàn nạn trộm phấn hoa & kết phấn nhanh gấp 1,5 lần."},
        "desc": "Đóa liên hoa tinh tú nghìn năm có một, tỏa ánh sáng cầu vồng khắp đảo mây.",
    },
    {
        "id": "ambrosia_tree",
        "name": "Cây Tiên Quả Thiên Đường",
        "category": "fruit",
        "rarity": "mythic",
        "waterNeeded": 6,
        "cooldownMinutes": 240,
        "vitality": 950,
        "fruitName": "Tiên Quả Cầu Vồng",
        "fruitPoints": 310,
        "maxFruits": 5,
        "fruitRegenMinutes": 200,
        "modelType": "ambrosia_tree",
        "colors": {"primary": "#f472b6", "secondary": "#38bdf8", "accent": "#fde047", "fruit": "#fde047"},
        "trait": {"code": "heavenly_fruit", "name": "Tiên Quả Vô Song", "desc": "Giá trị 310 Giọt Nắng/quả & tăng thêm +1 đợt thu hoạch (tổng 4 lần thay vì 3 lần)."},
        "desc": "Thần mộc kết những trái tiên quả lấp lánh ngũ sắc trên đỉnh tầng mây cao nhất.",
    },
]

for _sp in PLANT_CATALOG:
    _cat = CATEGORY_META.get(_sp.get("category") or "ornamental", CATEGORY_META["ornamental"])
    _sp["categoryLabel"] = _cat["label"]
    _sp["categoryShort"] = _cat["shortLabel"]
    _sp["harvestUnit"] = _cat["harvestUnit"]
    _sp["stealableCategory"] = bool(_cat["stealable"])
    _sp["stealAction"] = _cat["stealAction"]

PLANTS_BY_ID = {p["id"]: p for p in PLANT_CATALOG}
PLANTS_BY_RARITY = {
    r: [p for p in PLANT_CATALOG if p["rarity"] == r] for r in RARITY_ORDER
}

TOTAL_SLOTS = 9
INITIAL_UNLOCKED_SLOTS = 6
SLOT_UNLOCK_COSTS = {6: 120, 7: 300, 8: 600}
MAX_DAILY_STEALS = 5
THIRSTY_AFTER_HOURS = 24
MAX_HARVESTS_DEFAULT = 3
ORNAMENTAL_LIFESPAN_HOURS = 12
PERIODIC_GIFT_INTERVAL_DAYS = 3
WORM_DELAY_MINUTES = 30
GUARD_DOG_COST = 120
GUARD_DOG_HOURS = 24

# =============================================================================
# PERSONALIZATION & SHOP CATALOG (Free + Giọt Nắng + Achievement Unlocks)
# =============================================================================
ROOF_COLORS = [
    {"id": "coral", "label": "Ngói San Hô", "hex": "#d97757"},
    {"id": "crimson", "label": "Đỏ Thẫm", "hex": "#dc2626"},
    {"id": "amber", "label": "Vàng Mật Ong", "hex": "#f59e0b"},
    {"id": "emerald", "label": "Ngọc Lục Bảo", "hex": "#10b981"},
    {"id": "mint", "label": "Xanh Bạc Hà", "hex": "#14b8a6"},
    {"id": "sky", "label": "Xanh Trời Mây", "hex": "#38bdf8"},
    {"id": "navy", "label": "Xanh Hoàng Gia", "hex": "#2563eb"},
    {"id": "lavender", "label": "Tím Oải Hương", "hex": "#8b5cf6"},
    {"id": "rose", "label": "Hồng Anh Đào", "hex": "#ec4899"},
    {"id": "slate", "label": "Xám Đá Phiến", "hex": "#475569"},
]
ROOF_COLOR_IDS = {c["id"] for c in ROOF_COLORS}

SIGN_ICONS = [
    {"id": "none", "label": "Không"},
]
SIGN_ICON_IDS = {"none"}

COSMETIC_CATALOG = [
    # --- Kiểu Nhà 3D trên đỉnh đảo (10 mẫu kiến trúc riêng biệt) ---
    {"id": "house_cottage", "category": "houseStyle", "value": "cottage", "name": "Nhà Gỗ Ấm Cúng", "desc": "Ngôi nhà mái ngói cổ tích thân thuộc với cửa gỗ và ống khói gạch ấm áp.", "price": 0, "free": True, "supportsRoofColor": True, "accent": "#d97757"},
    {"id": "house_villa", "category": "houseStyle", "value": "villa", "name": "Biệt Thự Địa Trung Hải", "desc": "Biệt thự tường trắng hai tầng mái ngói rộng, hàng hiên vòm thanh lịch và ban công hoa.", "price": 480, "supportsRoofColor": True, "accent": "#0ea5e9"},
    {"id": "house_windmill", "category": "houseStyle", "value": "windmill", "name": "Cối Xay Gió Hà Lan", "desc": "Tháp cối xay gió châu Âu với 4 cánh quạt gỗ quay êm ái theo làn gió mây.", "price": 580, "supportsRoofColor": True, "accent": "#f59e0b"},
    {"id": "house_mushroom", "category": "houseStyle", "value": "mushroom", "name": "Nhà Nấm Cổ Tích", "desc": "Mũ nấm chấm bi dễ thương với cửa tròn nhỏ xinh và bậc thềm đá trên đỉnh mây.", "price": 250, "supportsRoofColor": False, "accent": "#ef4444"},
    {"id": "house_teahouse", "category": "houseStyle", "value": "teahouse", "name": "Trà Thất Nhật Bản", "desc": "Mái ngói 2 tầng cong thanh thoát, vách giấy Shoji tỏa ánh đèn ấm ban đêm.", "price": 400, "supportsRoofColor": False, "accent": "#dc2626"},
    {"id": "house_treehouse", "category": "houseStyle", "value": "treehouse", "name": "Nhà Trên Cây Cổ Thụ", "desc": "Ngôi nhà gỗ nép trong tán cổ thụ xum xuê cùng thang dây và đèn lồng treo.", "price": 520, "supportsRoofColor": False, "accent": "#65a30d"},
    {"id": "house_greenhouse", "category": "houseStyle", "value": "greenhouse", "name": "Nhà Kính Pha Lê", "desc": "Vòm kính trong suốt chứa vườn hoa phát sáng rực rỡ giữa trời sao.", "price": 600, "supportsRoofColor": False, "accent": "#0ea5e9"},
    {"id": "house_observatory", "category": "houseStyle", "value": "observatory", "name": "Đài Thiên Văn Sao Băng", "desc": "Tháp đá mái vòm đồng mở hé với ống kính thiên văn và vòng tinh cầu xoay.", "price": 750, "supportsRoofColor": False, "accent": "#0284c7"},
    {"id": "house_lighthouse", "category": "houseStyle", "value": "lighthouse", "name": "Hải Đăng Đảo Mây", "desc": "Tháp hải đăng sọc đỏ trắng với luồng đèn pha vàng quét ngang bầu trời đêm.", "price": 820, "supportsRoofColor": False, "accent": "#e11d48"},
    {"id": "house_castle", "category": "houseStyle", "value": "castle", "name": "Lâu Đài Mây Mini", "desc": "Ba tòa tháp hoàng gia mái nhọn có cờ bay phấp phới trên đỉnh tầng mây.", "price": 900, "supportsRoofColor": False, "accent": "#6366f1"},

    # --- Chủ đề Đảo 3D (Island Biome — đổi trọn cảnh quan, cây cối & chất liệu đảo) ---
    {"id": "theme_meadow", "category": "islandTheme", "value": "meadow", "name": "Thảo Nguyên Xanh", "desc": "Thảm cỏ xanh mướt, hoa dại nở rộ cùng cọc gỗ và nấm nhỏ ven bờ đảo.", "price": 0, "free": True, "accent": "#22c55e"},
    {"id": "theme_sakura", "category": "islandTheme", "value": "sakura", "name": "Rừng Anh Đào Hồng", "desc": "Hàng cây anh đào 3D nở rộ quanh đảo, đèn đá Nhật Bản và mưa cánh hoa hồng.", "price": 350, "accent": "#f472b6"},
    {"id": "theme_autumn", "category": "islandTheme", "value": "autumn", "name": "Mùa Thu Lá Phong", "desc": "Rừng phong đỏ cam 3D, thảm lá rụng ấm áp, đá đất nung và lá phong bay gió.", "price": 350, "accent": "#f59e0b"},
    {"id": "theme_snow", "category": "islandTheme", "value": "snow", "name": "Đảo Tuyết Bắc Cực", "desc": "Thông phủ tuyết 3D, nhũ băng rủ dưới gầm đảo, pha lê băng và tuyết rơi lung linh.", "price": 450, "accent": "#38bdf8"},
    {"id": "theme_galaxy", "category": "islandTheme", "value": "galaxy", "name": "Đảo Pha Lê Ngân Hà", "desc": "Trụ thạch anh dạ quang, mảnh pha lê bay lơ lửng và vòng ánh sao quanh tầng đảo.", "price": 650, "accent": "#8b5cf6"},

    # --- Thú cưng / Sinh vật đồng hành 3D (có thể thả nhiều thú cưng cùng lúc!) ---
    {"id": "pet_bunny", "category": "pet", "value": "bunny", "name": "Thỏ Mây Trắng", "desc": "Chú thỏ bông tai dài nhảy bật giữa các tầng đảo, hay dựng tai ngó quanh và cuộn ngủ.", "price": 420, "accent": "#ec4899"},
    {"id": "pet_shiba", "category": "pet", "value": "shiba", "name": "Cún Shiba Cam", "desc": "Chú cún Shiba đuôi cuộn tròn chạy khắp các tầng, vẫy đuôi vui vẻ và nằm ngủ êm.", "price": 450, "accent": "#ea580c"},
    {"id": "pet_corgi", "category": "pet", "value": "corgi", "name": "Cún Corgi Chân Ngắn", "desc": "Corgi vàng trắng tai vểnh mông tròn chạy lon ton leo bậc thang siêu cưng.", "price": 480, "accent": "#f59e0b"},
    {"id": "pet_husky", "category": "pet", "value": "husky", "name": "Cún Husky Sói Tuyết", "desc": "Husky xám trắng mắt xanh băng sải bước oai vệ tuần tra qua các tầng vườn.", "price": 550, "accent": "#475569"},
    {"id": "pet_calico", "category": "pet", "value": "calico", "name": "Mèo Tam Thể", "desc": "Cô mèo tam thể trắng-cam-đen đi dạo uyển chuyển, hay dừng chải lông và cuộn tròn ngủ.", "price": 450, "accent": "#f97316"},
    {"id": "pet_ragdoll", "category": "pet", "value": "ragdoll", "name": "Mèo Ragdoll Mắt Xanh", "desc": "Mèo Ragdoll lông kem mịn mắt xanh ngọc bước nhẹ nhàng, thích nằm phơi mây.", "price": 520, "accent": "#38bdf8"},
    {"id": "pet_fox", "category": "pet", "value": "fox", "name": "Cáo Đỏ Mùa Thu", "desc": "Chú cáo đỏ tinh anh đuôi bông chóp trắng chạy lướt nhanh nhẹn và hay nhảy rình mồi.", "price": 560, "accent": "#dc2626"},
    {"id": "pet_horse", "category": "pet", "value": "horse", "name": "Ngựa Bạch Đảo Mây", "desc": "Chú ngựa bạch bờm vàng thanh thoát phi nước kiệu, dừng gặm cỏ và nghỉ ngơi dưới mây.", "price": 680, "accent": "#a855f7"},
    {"id": "pet_dragon", "category": "pet", "value": "dragon", "name": "Thần Long Phương Đông", "desc": "Rồng phương Đông thân uốn lượn uy nghiêm có sừng hươu, râu vàng bay lượn trên mây và thỉnh thoảng phun lửa rực rỡ!", "price": 2400, "accent": "#10b981"},

    # --- Khung Bảng Tên Nhà (8 kiểu dáng 3D độc đáo hoàn toàn khác biệt) ---
    {"id": "frame_wood", "category": "signFrame", "value": "wood", "name": "Khung Gỗ Cổ Điển", "desc": "Bảng gỗ kem ấm áp đóng đinh đồng trên hai cột gỗ mộc mạc.", "price": 0, "free": True, "accent": "#b45309"},
    {"id": "frame_vine", "category": "signFrame", "value": "vine", "name": "Cổng Hoa Leo Mộc Mạc", "desc": "Vòm gỗ lũa uốn cong quấn dây thường xuân, hoa hồng nhỏ và bóng đèn đom đóm.", "price": 260, "accent": "#16a34a"},
    {"id": "frame_crystal", "category": "signFrame", "value": "crystal", "name": "Tinh Thể Pha Lê", "desc": "Tấm pha lê lục giác trong suốt kèm cụm thạch anh băng phát sáng hai bên.", "price": 280, "accent": "#06b6d4"},
    {"id": "frame_scroll", "category": "signFrame", "value": "scroll", "name": "Cuốn Thư Cổ Điển", "desc": "Cuộn giấy cổ thư có hai trục gỗ sơn mài và dây tua rua lụa đỏ rủ mềm mại.", "price": 300, "accent": "#b91c1c"},
    {"id": "frame_sakura", "category": "signFrame", "value": "sakura", "name": "Cổng Hoa Anh Đào", "desc": "Bảng sơn son chạm khắc kèm cành hoa anh đào 3D nở rộ ở hai góc khung.", "price": 320, "accent": "#ec4899"},
    {"id": "frame_neon", "category": "signFrame", "value": "neon", "name": "Bảng Neon Đô Thị", "desc": "Tấm kính đen hiện đại viền ống đèn neon xanh-hồng phát sáng rực rỡ ban đêm.", "price": 340, "accent": "#a855f7"},
    {"id": "frame_cloud", "category": "signFrame", "value": "cloud", "name": "Mây Bồng Bềnh Thiên Đường", "desc": "Bảng tên viền mây nổi 3D bồng bềnh cùng tia nắng vàng và vòng hào quang phía trên.", "price": 360, "accent": "#38bdf8"},
    {"id": "frame_gold_mythic", "category": "signFrame", "value": "gold_mythic", "name": "Huy Hiệu Hoàng Gia", "desc": "Khiên vàng chạm khắc vương miện 3D, đôi cánh thiên thần và hồng ngọc danh dự.", "price": 0, "requires": {"type": "mythic", "count": 1, "label": "Sở hữu 1 loài Thần thoại"}, "accent": "#f59e0b"},

    # --- Hiệu ứng Bầu Trời (Kết hợp Thành tích + Giọt Nắng) ---
    {"id": "sky_none", "category": "skyEffect", "value": "none", "name": "Bầu Trời Tự Nhiên", "desc": "Ngày, hoàng hôn và đêm sao đổi tự động theo giờ thực.", "price": 0, "free": True, "accent": "#64748b"},
    {"id": "sky_rainbow", "category": "skyEffect", "value": "rainbow", "name": "Cầu Vồng Đôi Rực Rỡ", "desc": "Vòng cầu vồng quang phổ đôi trong suốt lung linh kèm hạt ánh sáng bay trong mây.", "price": 300, "requires": {"type": "discovered", "count": 15, "label": "Sưu tầm 15/30 loài"}, "accent": "#ec4899"},
    {"id": "sky_aurora", "category": "skyEffect", "value": "aurora", "name": "Cực Quang Bắc Cực", "desc": "Ba dải rèm cực quang lục bảo – tím biếc uốn lượn mềm mại rực rỡ khắp bầu trời.", "price": 500, "requires": {"type": "vitality", "count": 1000, "label": "Đạt 1.000 Sinh khí"}, "accent": "#14b8a6"},

    # --- Phụ kiện trang trí góc đảo (6 món độc lập, bật/tắt nhiều món cùng lúc) ---
    {"id": "decor_swing", "category": "decor", "value": "swing", "name": "Xích Đu Hoa Gỗ", "desc": "Xích đu gỗ quấn dây hoa đặt trên bệ đá nhỏ, đung đưa êm ái bên rìa tầng 1.", "price": 220, "accent": "#a855f7"},
    {"id": "decor_campfire", "category": "decor", "value": "campfire", "name": "Trại Lửa Đêm Mây", "desc": "Bếp lửa trại viền đá cuội bập bùng tia lửa ấm cùng hai băng ghế gỗ nhỏ.", "price": 260, "accent": "#f97316"},
    {"id": "decor_koi_pond", "category": "decor", "value": "koi_pond", "name": "Hồ Cá Koi Nhật Bản", "desc": "Hồ nước ngọc lam viền đá, lá sen hồng và đôi cá Koi bơi lội vòng tròn.", "price": 340, "accent": "#0ea5e9"},
    {"id": "decor_telescope_deck", "category": "decor", "value": "telescope_deck", "name": "Ghế Trăng & Kính Sao", "desc": "Ghế trăng lưỡi liềm phát sáng bên kính thiên văn đồng ngắm bầu trời đêm.", "price": 380, "accent": "#eab308"},
    {"id": "decor_gazebo", "category": "decor", "value": "gazebo", "name": "Chòi Trà Đá Trắng", "desc": "Chòi nghỉ mái vòm trắng thanh thoát với bàn trà nhỏ và đèn lồng treo ấm áp.", "price": 420, "accent": "#14b8a6"},
    {"id": "decor_balloon", "category": "decor", "value": "balloon", "name": "Khinh Khí Cầu Mini", "desc": "Khinh khí cầu sọc pastel neo dây lơ lửng bồng bềnh bên rìa đảo mây.", "price": 480, "accent": "#ec4899"},
]
COSMETICS_BY_ID = {c["id"]: c for c in COSMETIC_CATALOG}
FREE_COSMETIC_IDS = [c["id"] for c in COSMETIC_CATALOG if c.get("free")]
VALID_DECOR_VALUES = {c["value"] for c in COSMETIC_CATALOG if c["category"] == "decor"}
VALID_PET_VALUES = {c["value"] for c in COSMETIC_CATALOG if c["category"] == "pet"}
ROOF_COLOR_SUPPORTED_HOUSES = {c["value"] for c in COSMETIC_CATALOG if c["category"] == "houseStyle" and c.get("supportsRoofColor")}

# =========================================================================
# HOUSE INTERIOR CATALOG, CRAFTING & FOCUS STUDY ROOM CONFIG
# =========================================================================
STUDY_DURATION_REWARDS = {
    20: 60,
    25: 85,
    30: 115,
}
CRAFT_MIRACLE_WATER_COST = 80
CRAFT_WARD_CHARM_COST = 120
WARD_CHARM_HOURS = 12
GUESTBOOK_STICKERS = {"heart", "star", "trophy", "flower", "spark", "clover"}

HOUSE_INTERIOR_CATALOG = [
    # --- Phong cách phòng (Tường & Sàn) ---
    {"id": "int_theme_nordic", "category": "roomTheme", "value": "nordic", "name": "Bắc Âu Ánh Sáng", "desc": "Tường kem ấm, sàn gỗ sồi sáng và nẹp gỗ thanh lịch.", "price": 0, "free": True, "accent": "#f59e0b"},
    {"id": "int_theme_walnut", "category": "roomTheme", "value": "walnut", "name": "Gỗ Ấm Nhật Bản", "desc": "Sàn gỗ óc chó trầm, tường giấy washi và ánh đèn vàng dịu.", "price": 260, "accent": "#b45309"},
    {"id": "int_theme_sakura", "category": "roomTheme", "value": "sakura", "name": "Phòng Trà Anh Đào", "desc": "Tông hồng phấn nhẹ nhàng kết hợp gỗ sáng tinh tế.", "price": 320, "accent": "#ec4899"},
    {"id": "int_theme_galaxy", "category": "roomTheme", "value": "galaxy", "name": "Đêm Thiên Hà", "desc": "Tường chàm sâu điểm sao, viền ánh sáng xanh tím hiện đại.", "price": 420, "accent": "#6366f1"},

    # --- Thảm trải sàn ---
    {"id": "int_rug_cream", "category": "rug", "value": "cream_circle", "name": "Thảm Tròn Kem Mịn", "desc": "Thảm dệt tròn màu kem trung tính ấm chân.", "price": 0, "free": True, "accent": "#d97706"},
    {"id": "int_rug_geo", "category": "rug", "value": "geo_mint", "name": "Thảm Dệt Hình Học", "desc": "Thảm chữ nhật hiện đại họa tiết hình học xanh bạc hà.", "price": 160, "accent": "#10b981"},
    {"id": "int_rug_cloud", "category": "rug", "value": "cloud_blue", "name": "Thảm Mây Xanh Biếc", "desc": "Thảm dáng đám mây bồng bềnh sắc xanh da trời.", "price": 220, "accent": "#38bdf8"},
    {"id": "int_rug_star", "category": "rug", "value": "star_indigo", "name": "Thảm Chòm Sao Vàng", "desc": "Thảm nhung xanh thẫm thêu chòm sao ánh kim sang trọng.", "price": 290, "accent": "#6366f1"},

    # --- Đèn phòng ---
    {"id": "int_lamp_minimal", "category": "lamp", "value": "minimal_desk", "name": "Đèn Sàn Tối Giản", "desc": "Đèn đứng thân gỗ chao vải sáng thanh thoát.", "price": 0, "free": True, "accent": "#f59e0b"},
    {"id": "int_lamp_arc", "category": "lamp", "value": "arc_gold", "name": "Đèn Vòm Đồng Sang", "desc": "Đèn vòm cong mạ đồng tỏa ánh sáng vàng ấm áp.", "price": 210, "accent": "#eab308"},
    {"id": "int_lamp_moon", "category": "lamp", "value": "moon_crystal", "name": "Đèn Cầu Mặt Trăng", "desc": "Quả cầu mặt trăng nổi phát sáng dịu giữa góc phòng.", "price": 280, "accent": "#38bdf8"},
    {"id": "int_lamp_neon", "category": "lamp", "value": "neon_study", "name": "Đèn Vòng Halo Hiện Đại", "desc": "Vòng LED mảnh chuẩn studio hiện đại, đổi ánh nhẹ nhàng.", "price": 340, "accent": "#a855f7"},

    # --- Tranh treo tường ---
    {"id": "int_art_math", "category": "wallArt", "value": "math_geo", "name": "Tranh Hình Học Vàng", "desc": "Tranh trừu tượng tỷ lệ vàng & hình học tối giản.", "price": 0, "free": True, "accent": "#0ea5e9"},
    {"id": "int_art_sunset", "category": "wallArt", "value": "cloud_sunset", "name": "Hoàng Hôn Đảo Mây", "desc": "Bức tranh sơn dầu hoàng hôn rực rỡ trên tầng mây.", "price": 170, "accent": "#f97316"},
    {"id": "int_art_starmap", "category": "wallArt", "value": "star_map", "name": "Bản Đồ Chòm Sao", "desc": "Bản đồ thiên văn màu xanh đậm in nhũ vàng tinh xảo.", "price": 240, "accent": "#6366f1"},
    {"id": "int_art_sakura", "category": "wallArt", "value": "sakura_ink", "name": "Thủy Mặc Anh Đào", "desc": "Tranh thủy mặc cành hoa anh đào thanh tao khung gỗ.", "price": 240, "accent": "#ec4899"},

    # --- Cây cảnh trong nhà ---
    {"id": "int_plant_cactus", "category": "indoorPlant", "value": "mini_cactus", "name": "Chậu Xương Rồng Mini", "desc": "Chậu gốm trắng nhỏ xinh đặt cạnh cửa sổ nắng.", "price": 0, "free": True, "accent": "#22c55e"},
    {"id": "int_plant_monstera", "category": "indoorPlant", "value": "monstera", "name": "Trầu Bà Lá Xẻ", "desc": "Chậu Monstera xanh mướt đúng chuẩn nội thất Bắc Âu.", "price": 180, "accent": "#16a34a"},
    {"id": "int_plant_bonsai", "category": "indoorPlant", "value": "sakura_bonsai_pot", "name": "Bonsai Hoa Đào", "desc": "Chậu bonsai hoa anh đào mini nở rộ trong nhà.", "price": 260, "accent": "#f472b6"},
    {"id": "int_plant_crystal", "category": "indoorPlant", "value": "crystal_terrarium", "name": "Bình Pha Lê Phát Sáng", "desc": "Bình thủy tinh nuôi rêu và tinh thể phát quang huyền ảo.", "price": 350, "accent": "#06b6d4"},
]
HOUSE_INTERIOR_BY_ID = {c["id"]: c for c in HOUSE_INTERIOR_CATALOG}
FREE_HOUSE_INTERIOR_IDS = [c["id"] for c in HOUSE_INTERIOR_CATALOG if c.get("free")]


def _default_house() -> dict:
    return {
        "interior": {
            "roomTheme": "nordic",
            "rug": "cream_circle",
            "lamp": "minimal_desk",
            "wallArt": "math_geo",
            "indoorPlant": "mini_cactus",
            "owned": list(FREE_HOUSE_INTERIOR_IDS),
        },
        "items": {
            "miracle_water": 0,
            "ward_charm": 0,
        },
        "guestbook": [],
        "study": {
            "lastDate": None,
            "totalSessions": 0,
            "totalMinutes": 0,
            "activeSession": None,
        },
    }


def _normalize_house(g: dict) -> dict:
    raw = g.get("house")
    if not isinstance(raw, dict):
        raw = _default_house()
        g["house"] = raw
    inter = raw.get("interior")
    if not isinstance(inter, dict):
        inter = _default_house()["interior"]
        raw["interior"] = inter
    inter.setdefault("roomTheme", "nordic")
    inter.setdefault("rug", "cream_circle")
    inter.setdefault("lamp", "minimal_desk")
    inter.setdefault("wallArt", "math_geo")
    inter.setdefault("indoorPlant", "mini_cactus")
    owned = inter.get("owned")
    if not isinstance(owned, list):
        owned = list(FREE_HOUSE_INTERIOR_IDS)
    else:
        for fid in FREE_HOUSE_INTERIOR_IDS:
            if fid not in owned:
                owned.append(fid)
    inter["owned"] = owned

    items = raw.get("items")
    if not isinstance(items, dict):
        items = {"miracle_water": 0, "ward_charm": 0}
        raw["items"] = items
    items["miracle_water"] = max(0, int(items.get("miracle_water") or 0))
    items["ward_charm"] = max(0, int(items.get("ward_charm") or 0))

    gb = raw.get("guestbook")
    if not isinstance(gb, list):
        gb = []
        raw["guestbook"] = gb

    study = raw.get("study")
    if not isinstance(study, dict):
        study = {"lastDate": None, "totalSessions": 0, "totalMinutes": 0, "activeSession": None}
        raw["study"] = study
    study.setdefault("lastDate", None)
    study["totalSessions"] = max(0, int(study.get("totalSessions") or 0))
    study["totalMinutes"] = max(0, int(study.get("totalMinutes") or 0))
    if not isinstance(study.get("activeSession"), dict):
        study["activeSession"] = None
    return raw


def _is_slot_warded(slot: dict | None, now_dt: datetime) -> tuple[bool, int]:
    if not isinstance(slot, dict):
        return False, 0
    until_dt = parse_iso(slot.get("wardUntil"))
    if until_dt is not None and until_dt > now_dt:
        return True, max(0, int((until_dt - now_dt).total_seconds()))
    return False, 0


def _default_customization() -> dict:
    return {
        "greeting": "",
        "signIcon": "none",
        "roofColor": "coral",
        "houseStyle": "cottage",
        "islandTheme": "meadow",
        "pet": "none",
        "pets": [],
        "signFrame": "wood",
        "skyEffect": "none",
        "decor": [],
        "owned": list(FREE_COSMETIC_IDS),
        "guardDogUntil": None,
    }


def _normalize_customization(g: dict) -> dict:
    raw = g.get("customization")
    if not isinstance(raw, dict):
        raw = _default_customization()
        g["customization"] = raw
    raw.setdefault("greeting", "")
    if not isinstance(raw.get("greeting"), str):
        raw["greeting"] = ""
    raw["signIcon"] = "none"
    if raw.get("roofColor") not in ROOF_COLOR_IDS:
        raw["roofColor"] = "coral"
    owned = raw.get("owned")
    if not isinstance(owned, list):
        owned = list(FREE_COSMETIC_IDS)
    else:
        if "house_hobbit" in owned and "house_villa" not in owned:
            owned.append("house_villa")
        for fid in FREE_COSMETIC_IDS:
            if fid not in owned:
                owned.append(fid)
    raw["owned"] = owned
    if raw.get("houseStyle") == "hobbit":
        raw["houseStyle"] = "villa"
    raw.setdefault("houseStyle", "cottage")
    raw.setdefault("islandTheme", "meadow")
    raw.setdefault("pet", "none")
    # Multi-pet list migration & normalization
    pets_raw = raw.get("pets")
    if not isinstance(pets_raw, list):
        legacy_pet = str(raw.get("pet") or "").strip()
        pets_list = [legacy_pet] if legacy_pet in VALID_PET_VALUES else []
    else:
        pets_list = []
        for pv in pets_raw:
            s = str(pv or "").strip()
            if s in VALID_PET_VALUES and s not in pets_list:
                pets_list.append(s)
    raw["pets"] = pets_list
    raw["pet"] = pets_list[0] if pets_list else "none"
    raw.setdefault("signFrame", "wood")
    raw.setdefault("skyEffect", "none")
    if not isinstance(raw.get("decor"), list):
        raw["decor"] = []
    else:
        raw["decor"] = [d for d in raw["decor"] if d in VALID_DECOR_VALUES]
    raw.setdefault("guardDogUntil", None)
    return raw


def _is_guard_dog_active(g: dict, now_dt: datetime) -> tuple[bool, int]:
    cust = _normalize_customization(g)
    until_dt = parse_iso(cust.get("guardDogUntil"))
    if until_dt is not None and until_dt > now_dt:
        return True, max(0, int((until_dt - now_dt).total_seconds()))
    return False, 0


def _check_cosmetic_requirement(item: dict, g: dict, vitality: int) -> tuple[bool, str]:
    req = item.get("requires")
    if not isinstance(req, dict):
        return True, ""
    rtype = req.get("type")
    cnt = int(req.get("count") or 1)
    if rtype == "discovered":
        cur = len(set(g.get("discovered") or []))
        if cur >= cnt:
            return True, ""
        return False, f"Cần sưu tầm {cur}/{cnt} loài trong Sổ tay"
    if rtype == "vitality":
        if vitality >= cnt:
            return True, ""
        return False, f"Cần đạt {vitality}/{cnt} Sinh khí"
    if rtype == "mythic":
        has_mythic = any(
            (PLANTS_BY_ID.get(str(sid)) or {}).get("rarity") == "mythic"
            for sid in (g.get("discovered") or [])
        )
        if has_mythic:
            return True, ""
        return False, "Cần sở hữu ít nhất 1 loài Thần thoại (1%)"
    return True, ""


def now_vn() -> datetime:
    return datetime.now(VN_TZ)


def now_iso() -> str:
    return now_vn().isoformat(timespec="seconds")


def today_vn_str() -> str:
    return now_vn().strftime("%Y-%m-%d")


def parse_iso(ts: str | None) -> datetime | None:
    if not ts:
        return None
    try:
        dt = datetime.fromisoformat(str(ts).replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=VN_TZ)
        return dt.astimezone(VN_TZ)
    except Exception:
        return None


def gen_sg_id(prefix: str) -> str:
    return f"{prefix}-{uuid.uuid4().hex[:8]}"


def ensure_sky_garden(db: dict) -> dict:
    sg = db.get("sky_garden")
    if not isinstance(sg, dict):
        sg = {"gardens": {}}
        db["sky_garden"] = sg
    if not isinstance(sg.get("gardens"), dict):
        sg["gardens"] = {}
    return sg


def _make_empty_garden(user_id: str) -> dict:
    """New student gets a welcoming starter island: 6 slots unlocked, 1 seedling ready to water + 2 starter seeds."""
    past_3h = (now_vn() - timedelta(hours=3)).isoformat(timespec="seconds")
    slots: list[dict | None] = [None] * TOTAL_SLOTS
    # Slot 0 starts with a fresh Sunflower seedling ready to water right away!
    slots[0] = {
        "potId": gen_sg_id("pot"),
        "speciesId": "sunflower",
        "plantedAt": past_3h,
        "waterCount": 1,
        "lastWateredAt": past_3h,
        "matureAt": None,
        "fruits": 0,
        "lastFruitRegenAt": None,
        "stolenBy": [],
    }
    return {
        "userId": user_id,
        "unlockedSlots": INITIAL_UNLOCKED_SLOTS,
        "points": 50,
        "seeds": {
            "clover": 1,
            "tulip": 1,
        },
        "pendingBoxes": [],
        "slots": slots,
        "discovered": ["sunflower", "clover", "tulip"],
        "trophyShelf": [],
        "legacyVitality": 0,
        "lastPeriodicGiftAt": None,
        "claimedSources": [],
        "theftLog": [],
        "unreadThefts": 0,
        "stealTracker": {"date": today_vn_str(), "count": 0},
        "stats": {
            "totalPlanted": 1,
            "totalWatered": 1,
            "totalHarvested": 0,
            "totalStolen": 0,
            "timesStolenFrom": 0,
        },
        "updatedAt": now_iso(),
    }


def _seed_demo_neighbor_gardens_if_local(db: dict, sg: dict) -> None:
    """For built-in demo accounts (u-hs02, u-hs03) in local dev, give lush mature fruiting gardens so stealing can be tested immediately."""
    users = db.get("users") if isinstance(db.get("users"), list) else []
    user_ids = {str(u.get("id") or "") for u in users if isinstance(u, dict)}
    past_6h = (now_vn() - timedelta(hours=6)).isoformat(timespec="seconds")
    past_12h = (now_vn() - timedelta(hours=12)).isoformat(timespec="seconds")

    demo_specs = {
        "u-hs02": [
            ("peach", 4, 4, 4),
            ("golden_apple", 5, 5, 5),
            ("crystal_rose", 5, 5, 4),
            ("lavender", 2, 4, 0),
        ],
        "u-hs03": [
            ("galaxy_tree", 5, 5, 5),
            ("sakura_bonsai", 5, 5, 4),
            ("tulip", 4, 4, 4),
            ("sunflower", 3, 3, 4),
        ],
    }
    for uid, plants in demo_specs.items():
        if uid not in user_ids or uid in sg["gardens"]:
            continue
        g = _make_empty_garden(uid)
        g["points"] = 420 if uid == "u-hs02" else 540
        g["unlockedSlots"] = 7
        g["slots"] = [None] * TOTAL_SLOTS
        disc = set(g["discovered"])
        for idx, (sp_id, w_cnt, w_need, fruits) in enumerate(plants):
            mature = w_cnt >= w_need
            disc.add(sp_id)
            g["slots"][idx] = {
                "potId": gen_sg_id("pot"),
                "speciesId": sp_id,
                "plantedAt": past_12h,
                "waterCount": w_cnt,
                "lastWateredAt": past_6h,
                "matureAt": past_6h if mature else None,
                "fruits": fruits if mature else 0,
                "lastFruitRegenAt": past_6h if mature else None,
                "stolenBy": [],
            }
        g["discovered"] = sorted(disc)
        g["stats"]["totalPlanted"] = len(plants)
        g["stats"]["totalHarvested"] = 6
        sg["gardens"][uid] = g


def get_or_create_garden(db: dict, user_id: str) -> tuple[dict, bool]:
    sg = ensure_sky_garden(db)
    _seed_demo_neighbor_gardens_if_local(db, sg)
    uid = str(user_id or "")
    created = False
    g = sg["gardens"].get(uid)
    if not isinstance(g, dict):
        g = _make_empty_garden(uid)
        sg["gardens"][uid] = g
        created = True
    # Normalize structure safely
    slots = g.get("slots")
    if not isinstance(slots, list):
        slots = [None] * TOTAL_SLOTS
    if len(slots) < TOTAL_SLOTS:
        slots.extend([None] * (TOTAL_SLOTS - len(slots)))
    elif len(slots) > TOTAL_SLOTS:
        slots = slots[:TOTAL_SLOTS]
    g["slots"] = slots
    g.setdefault("unlockedSlots", INITIAL_UNLOCKED_SLOTS)
    g.setdefault("points", 0)
    if not isinstance(g.get("gardenName"), str):
        g["gardenName"] = ""
    if not isinstance(g.get("seeds"), dict):
        g["seeds"] = {}
    if not isinstance(g.get("pendingBoxes"), list):
        g["pendingBoxes"] = []
    if not isinstance(g.get("discovered"), list):
        g["discovered"] = []
    if not isinstance(g.get("trophyShelf"), list):
        g["trophyShelf"] = []
    g.setdefault("legacyVitality", 0)
    g.setdefault("lastPeriodicGiftAt", None)
    if not isinstance(g.get("claimedSources"), list):
        g["claimedSources"] = []
    if not isinstance(g.get("theftLog"), list):
        g["theftLog"] = []
    g.setdefault("unreadThefts", 0)
    _normalize_customization(g)
    _normalize_house(g)
    if not isinstance(g.get("housePrank"), dict):
        g["housePrank"] = None
    if not isinstance(g.get("stealTracker"), dict):
        g["stealTracker"] = {"date": today_vn_str(), "count": 0}
    if not isinstance(g.get("stats"), dict):
        g["stats"] = {"totalPlanted": 0, "totalWatered": 0, "totalHarvested": 0, "totalStolen": 0, "timesStolenFrom": 0}
    return g, created


def _max_harvests_for_species(sp: dict) -> int:
    if (sp.get("category") or "ornamental") == "ornamental":
        return 0
    tcode = (sp.get("trait") or {}).get("code") or ""
    return 4 if tcode in ("ember_rebirth", "heavenly_fruit") else MAX_HARVESTS_DEFAULT


def _sync_garden_slots_lifecycle(garden: dict, now_dt: datetime) -> bool:
    """Expire mature ornamental trees after 12 hours and normalize lifecycle fields on mature slots."""
    changed = False
    slots = garden.get("slots") or []
    for idx in range(len(slots)):
        slot = slots[idx]
        if not isinstance(slot, dict):
            continue
        sp = PLANTS_BY_ID.get(str(slot.get("speciesId") or ""))
        if not sp:
            continue
        w_cnt = int(slot.get("waterCount") or 0)
        if w_cnt < int(sp["waterNeeded"]):
            continue
        cat_id = sp.get("category") or "ornamental"
        if cat_id == "ornamental":
            slot["fruits"] = 0
            slot["needsReWater"] = False
            exp_dt = parse_iso(slot.get("expiresAt"))
            if exp_dt is None:
                base_m = parse_iso(slot.get("matureAt")) or now_dt
                exp_dt = base_m + timedelta(hours=ORNAMENTAL_LIFESPAN_HOURS)
                slot["expiresAt"] = exp_dt.isoformat(timespec="seconds")
                changed = True
            if now_dt >= exp_dt:
                # Ornamental plant finished its 12-hour mature lifespan -> clear pot & credit legacy vitality
                garden["legacyVitality"] = int(garden.get("legacyVitality") or 0) + int(round(int(sp["vitality"]) * 0.20))
                slots[idx] = None
                changed = True
        else:
            slot.setdefault("harvestCount", 0)
            slot.setdefault("needsReWater", False)
            max_f = int(sp["maxFruits"])
            cur_f = max(0, min(max_f, int(slot.get("fruits") or 0)))
            if not slot["needsReWater"] and cur_f <= 0:
                slot["needsReWater"] = True
                changed = True
            slot["fruits"] = 0 if slot["needsReWater"] else cur_f
    return changed


def compute_slot_view(slot: dict | None, slot_idx: int, now_dt: datetime, viewer_id: str, owner_id: str, viewer_steals_left: int) -> dict | None:
    if not isinstance(slot, dict):
        return None
    sp = PLANTS_BY_ID.get(str(slot.get("speciesId") or ""))
    if not sp:
        return None

    w_cnt = int(slot.get("waterCount") or 0)
    w_need = int(sp["waterNeeded"])
    is_mature = w_cnt >= w_need
    cd_min = int(sp["cooldownMinutes"])
    cat_id = sp.get("category") or "ornamental"
    cat_meta = CATEGORY_META.get(cat_id, CATEGORY_META["ornamental"])
    is_ornamental = cat_id == "ornamental"

    if is_mature:
        stage = 3
    elif w_cnt == 0:
        stage = 0
    elif w_cnt / float(w_need) < 0.55:
        stage = 1
    else:
        stage = 2

    needs_rewater = bool(is_mature and (not is_ornamental) and slot.get("needsReWater"))
    sabotage = slot.get("sabotage") if isinstance(slot.get("sabotage"), dict) else None
    has_worm = bool(sabotage and sabotage.get("kind") == "worm")
    has_weed = bool(sabotage and sabotage.get("kind") == "weed")
    last_w = parse_iso(slot.get("lastWateredAt")) or parse_iso(slot.get("plantedAt")) or now_dt
    extra_delay_min = WORM_DELAY_MINUTES if has_worm else 0
    next_w = last_w + timedelta(minutes=cd_min + extra_delay_min)
    waiting_for_water = (not is_mature) or needs_rewater
    secs_until_water = max(0, int((next_w - now_dt).total_seconds())) if waiting_for_water else 0
    hours_since_water = max(0.0, (now_dt - last_w).total_seconds() / 3600.0)
    trait_code = (sp.get("trait") or {}).get("code") or ""
    # Cactus is immune to drying out!
    is_thirsty = waiting_for_water and (trait_code != "thorn_guard") and hours_since_water >= THIRSTY_AFTER_HOURS
    can_water = waiting_for_water and secs_until_water <= 0

    max_harvests = _max_harvests_for_species(sp)
    harvest_count = int(slot.get("harvestCount") or 0)
    fruits = 0 if (not is_mature or is_ornamental or needs_rewater) else int(slot.get("fruits") or 0)
    max_f = 0 if is_ornamental else int(sp["maxFruits"])

    secs_until_expire = 0
    expires_at_iso = None
    if is_mature and is_ornamental:
        exp_dt = parse_iso(slot.get("expiresAt")) or ((parse_iso(slot.get("matureAt")) or now_dt) + timedelta(hours=ORNAMENTAL_LIFESPAN_HOURS))
        expires_at_iso = exp_dt.isoformat(timespec="seconds")
        secs_until_expire = max(0, int((exp_dt - now_dt).total_seconds()))

    stolen_by = slot.get("stolenBy") if isinstance(slot.get("stolenBy"), list) else []
    viewer_already_stole = any(isinstance(x, dict) and str(x.get("thiefId")) == str(viewer_id) for x in stolen_by)
    ward_active, ward_secs = _is_slot_warded(slot, now_dt)
    is_owner = str(viewer_id) == str(owner_id)
    is_stealable_cat = bool(cat_meta["stealable"])
    steal_immune = (not is_stealable_cat) or (trait_code == "star_ward") or ward_active
    steal_block_reason = ""
    if ward_active:
        steal_block_reason = "ward_charm"
    elif not is_stealable_cat:
        steal_block_reason = "not_stealable_category"
    elif trait_code == "star_ward":
        steal_block_reason = "star_ward"
    min_keep_fruits = 2 if trait_code in ("frost_shield", "royal_melon") else 1
    can_steal = (
        (not is_owner)
        and (not ward_active)
        and is_stealable_cat
        and (trait_code != "star_ward")
        and is_mature
        and (not needs_rewater)
        and fruits > min_keep_fruits
        and (not viewer_already_stole)
        and viewer_steals_left > 0
    )

    # All-stage playful sabotage:
    # - Growing / waiting for water -> Thả Sâu Lười (+30m delay, +6 Giọt Nắng)
    # - Mature ornamental or mature without stealable fruit -> Gieo Cỏ Dại (-15% vitality until cleaned, +5 Giọt Nắng)
    can_sabotage = False
    sabotage_kind = ""
    if (not is_owner) and (not ward_active) and (not can_steal) and (sabotage is None) and viewer_steals_left > 0:
        if not is_mature:
            can_sabotage = True
            sabotage_kind = "worm"
        elif is_ornamental or needs_rewater or fruits <= min_keep_fruits or trait_code == "star_ward":
            can_sabotage = True
            sabotage_kind = "weed"

    if is_mature:
        if is_ornamental:
            status = "ornamental_mature"
        elif needs_rewater:
            status = "needs_water" if can_water else "rewater_wait"
        else:
            status = "ripe"
    elif is_thirsty:
        status = "thirsty"
    elif can_water:
        status = "needs_water"
    else:
        status = "growing"

    return {
        "slotIndex": slot_idx,
        "potId": slot.get("potId") or f"pot-{slot_idx}",
        "speciesId": sp["id"],
        "name": sp["name"],
        "category": cat_id,
        "categoryLabel": cat_meta["label"],
        "categoryShort": cat_meta["shortLabel"],
        "harvestUnit": cat_meta["harvestUnit"],
        "yieldTitle": cat_meta["yieldTitle"],
        "stealAction": cat_meta["stealAction"],
        "stealPinLabel": cat_meta["stealPinLabel"],
        "rarity": sp["rarity"],
        "rarityLabel": RARITY_META[sp["rarity"]]["label"],
        "rarityColor": RARITY_META[sp["rarity"]]["color"],
        "potStyle": RARITY_META[sp["rarity"]]["potStyle"],
        "modelType": sp["modelType"],
        "colors": sp["colors"],
        "waterCount": w_cnt,
        "waterNeeded": w_need,
        "cooldownMinutes": cd_min,
        "stage": stage,
        "isMature": is_mature,
        "status": status,
        "canWater": can_water,
        "needsReWater": needs_rewater,
        "isThirsty": is_thirsty,
        "secondsUntilWater": secs_until_water,
        "nextWaterAt": next_w.isoformat(timespec="seconds") if waiting_for_water else None,
        "fruits": fruits,
        "maxFruits": max_f,
        "harvestCount": harvest_count,
        "maxHarvests": max_harvests,
        "fruitName": sp["fruitName"],
        "fruitPoints": sp["fruitPoints"],
        "secondsUntilFruit": 0,
        "secondsUntilExpire": secs_until_expire,
        "expiresAt": expires_at_iso,
        "lifespanHours": ORNAMENTAL_LIFESPAN_HOURS if is_ornamental else 0,
        "canHarvest": is_owner and is_mature and (not is_ornamental) and (not needs_rewater) and fruits > 0,
        "canSteal": can_steal,
        "sabotage": sabotage,
        "canSabotage": can_sabotage,
        "sabotageKind": sabotage_kind,
        "canCleanSabotage": is_owner and (sabotage is not None),
        "wardActive": ward_active,
        "wardSecondsLeft": ward_secs,
        "stealableCategory": is_stealable_cat,
        "stealImmune": steal_immune,
        "stealBlockReason": steal_block_reason,
        "minKeepFruits": min_keep_fruits,
        "alreadyStole": viewer_already_stole,
        "stolenCount": len(stolen_by),
        "vitality": sp["vitality"],
        "trait": sp.get("trait") or None,
        "plantedAt": slot.get("plantedAt"),
        "lastWateredAt": slot.get("lastWateredAt"),
    }


def compute_garden_vitality(garden: dict) -> int:
    total = 0
    hour_now = now_vn().hour
    is_night = hour_now >= 18 or hour_now < 6
    is_day = 6 <= hour_now < 18
    aura_mult = 1.0
    for slot in garden.get("slots") or []:
        if not isinstance(slot, dict):
            continue
        sp = PLANTS_BY_ID.get(str(slot.get("speciesId") or ""))
        if not sp:
            continue
        w_cnt = int(slot.get("waterCount") or 0)
        tcode = (sp.get("trait") or {}).get("code") or ""
        if w_cnt >= sp["waterNeeded"]:
            v = int(sp["vitality"])
            if tcode == "moon_vitality" and is_night:
                v = int(round(v * 1.25))
            elif tcode == "thorn_guard" and is_day:
                v = int(round(v * 1.12))
            # Pots that were recently stolen from suffer a -10% vitality dip until harvested/regrown
            if isinstance(slot.get("stolenBy"), list) and len(slot.get("stolenBy")) > 0:
                v = int(round(v * 0.90))
            # Pots with weeds suffer a temporary -15% vitality dip until owner pulls them
            sab = slot.get("sabotage") if isinstance(slot.get("sabotage"), dict) else None
            if sab and sab.get("kind") == "weed":
                v = int(round(v * 0.85))
            total += v
            if tcode == "cosmic_aura":
                aura_mult += 0.05
            elif tcode == "ancient_vigor":
                aura_mult += 0.06
            elif tcode == "scholar_aura":
                aura_mult += 0.10
        else:
            total += max(5, int(sp["vitality"] * 0.25 * (w_cnt / max(1, sp["waterNeeded"]))))
    for item in garden.get("trophyShelf") or []:
        sp = PLANTS_BY_ID.get(str(item.get("speciesId") or "")) if isinstance(item, dict) else None
        if sp:
            total += int(sp["vitality"] * 0.5)
    total += int(garden.get("legacyVitality") or 0)
    return int(round(total * aura_mult))


def get_max_daily_steals(viewer_garden: dict) -> int:
    bonus = 0
    for slot in viewer_garden.get("slots") or []:
        if not isinstance(slot, dict):
            continue
        sp = PLANTS_BY_ID.get(str(slot.get("speciesId") or ""))
        if sp and (sp.get("trait") or {}).get("code") == "scholar_aura":
            if int(slot.get("waterCount") or 0) >= int(sp["waterNeeded"]):
                bonus = 1
                break
    return MAX_DAILY_STEALS + bonus


def get_steals_remaining(viewer_garden: dict) -> int:
    max_s = get_max_daily_steals(viewer_garden)
    tracker = viewer_garden.get("stealTracker")
    today = today_vn_str()
    if not isinstance(tracker, dict) or tracker.get("date") != today:
        return max_s
    return max(0, max_s - int(tracker.get("count") or 0))


def sync_periodic_gift(db: dict, user_id: str) -> dict | None:
    """Grant 1 Elite Seed Box (same rates as >=80% box) every 3 days (UTC+7)."""
    uid = str(user_id or "")
    if not uid:
        return None
    g, _ = get_or_create_garden(db, uid)
    now_dt = now_vn()
    last_dt = parse_iso(g.get("lastPeriodicGiftAt"))
    if last_dt is not None and now_dt < last_dt + timedelta(days=PERIODIC_GIFT_INTERVAL_DAYS):
        return None
    species = roll_species(tier="elite")
    box = {
        "id": gen_sg_id("box"),
        "speciesId": species["id"],
        "speciesName": species["name"],
        "rarity": species["rarity"],
        "rarityLabel": RARITY_META[species["rarity"]]["label"],
        "rarityColor": RARITY_META[species["rarity"]]["color"],
        "sourceType": "periodic_3day",
        "sourceLabel": "Quà định kỳ 3 ngày (Hộp Tinh Anh)",
        "tier": "elite",
        "earnedAt": now_dt.isoformat(timespec="seconds"),
    }
    g.setdefault("pendingBoxes", []).insert(0, box)
    g["lastPeriodicGiftAt"] = now_dt.isoformat(timespec="seconds")
    g["updatedAt"] = now_dt.isoformat(timespec="seconds")
    return box


def serialize_garden_view(db: dict, owner_user: dict, viewer_user: dict) -> dict:
    owner_id = str(owner_user.get("id") or "")
    viewer_id = str(viewer_user.get("id") or "")
    is_owner = owner_id == viewer_id
    g, _ = get_or_create_garden(db, owner_id)
    vg, _ = get_or_create_garden(db, viewer_id)
    now_dt = now_vn()
    _sync_garden_slots_lifecycle(g, now_dt)
    steals_left = get_steals_remaining(vg)

    slots_out = []
    needs_water_count = 0
    ripe_count = 0
    stealable_count = 0
    mature_count = 0
    for idx in range(TOTAL_SLOTS):
        sv = compute_slot_view(g["slots"][idx], idx, now_dt, viewer_id, owner_id, steals_left)
        slots_out.append(sv)
        if sv:
            if sv["canWater"]:
                needs_water_count += 1
            if sv["isMature"]:
                mature_count += 1
            if sv["fruits"] > 0:
                ripe_count += 1
            if sv["canSteal"]:
                stealable_count += 1

    vitality = compute_garden_vitality(g)
    unlocked_slots = max(INITIAL_UNLOCKED_SLOTS, min(TOTAL_SLOTS, int(g.get("unlockedSlots") or INITIAL_UNLOCKED_SLOTS)))
    next_slot_cost = SLOT_UNLOCK_COSTS.get(unlocked_slots) if unlocked_slots < TOTAL_SLOTS else None
    last_pg = parse_iso(g.get("lastPeriodicGiftAt"))
    next_pg = (last_pg + timedelta(days=PERIODIC_GIFT_INTERVAL_DAYS)) if last_pg else now_dt
    secs_until_pg = max(0, int((next_pg - now_dt).total_seconds()))

    custom_name = str(g.get("gardenName") or "").strip()[:24]
    owner_full = str(owner_user.get("fullName") or owner_user.get("username") or "Học sinh").strip()
    short_first = owner_full.split()[-1] if owner_full else "Mây"
    display_garden_name = custom_name or f"Nhà của {short_first}"

    cust = _normalize_customization(g)
    guard_active, guard_secs = _is_guard_dog_active(g, now_dt)
    house_prank = g.get("housePrank") if isinstance(g.get("housePrank"), dict) else None
    can_prank_house = (not is_owner) and (house_prank is None) and (steals_left > 0)

    # Auto-grant mythic gold frame once unlocked
    if "frame_gold_mythic" not in cust["owned"]:
        ok_myth, _ = _check_cosmetic_requirement(COSMETICS_BY_ID["frame_gold_mythic"], g, vitality)
        if ok_myth:
            cust["owned"].append("frame_gold_mythic")

    cosmetic_catalog_view = []
    if is_owner:
        owned_set = set(cust.get("owned") or [])
        decor_set = set(cust.get("decor") or [])
        pets_set = set(cust.get("pets") or [])
        for item in COSMETIC_CATALOG:
            unlocked, req_msg = _check_cosmetic_requirement(item, g, vitality)
            is_owned = item["id"] in owned_set
            cat = item["category"]
            val = item["value"]
            if cat == "decor":
                is_equipped = val in decor_set
            elif cat == "pet":
                is_equipped = val in pets_set
            else:
                is_equipped = cust.get(cat) == val
            cosmetic_catalog_view.append({
                **item,
                "owned": is_owned,
                "equipped": is_equipped,
                "unlocked": unlocked or is_owned,
                "reqReason": "" if (unlocked or is_owned) else req_msg,
            })

    cur_house_style = cust.get("houseStyle") or "cottage"
    house_view = build_house_payload(db, owner_user, viewer_user, g, now_dt)
    return {
        "owner": {
            "id": owner_id,
            "fullName": owner_full,
            "username": str(owner_user.get("username") or ""),
            "className": str(owner_user.get("className") or ""),
            "role": str(owner_user.get("role") or "student"),
            "avatar": str(owner_user.get("avatarUrl") or owner_user.get("avatar") or "").strip(),
        },
        "gardenName": custom_name,
        "displayGardenName": display_garden_name,
        "customization": {
            "greeting": cust.get("greeting") or "",
            "signIcon": cust.get("signIcon") or "none",
            "roofColor": cust.get("roofColor") or "coral",
            "houseStyle": cur_house_style,
            "supportsRoofColor": cur_house_style in ROOF_COLOR_SUPPORTED_HOUSES,
            "islandTheme": cust.get("islandTheme") or "meadow",
            "pet": cust.get("pet") or "none",
            "pets": list(cust.get("pets") or []),
            "signFrame": cust.get("signFrame") or "wood",
            "skyEffect": cust.get("skyEffect") or "none",
            "decor": list(cust.get("decor") or []),
            "guardDogActive": guard_active,
            "guardDogSecondsLeft": guard_secs,
        },
        "cosmeticCatalog": cosmetic_catalog_view,
        "roofColors": ROOF_COLORS,
        "signIcons": SIGN_ICONS,
        "guardDogCost": GUARD_DOG_COST,
        "housePrank": house_prank,
        "canPrankHouse": can_prank_house,
        "canCleanHousePrank": is_owner and (house_prank is not None),
        "house": house_view,
        "isOwner": is_owner,
        "serverNow": now_dt.isoformat(timespec="seconds"),
        "serverHour": now_dt.hour,
        "unlockedSlots": unlocked_slots,
        "totalSlots": TOTAL_SLOTS,
        "nextSlotCost": next_slot_cost,
        "points": int(g.get("points") or 0),
        "vitality": vitality,
        "seeds": g.get("seeds") if is_owner else {},
        "pendingBoxes": g.get("pendingBoxes") if is_owner else [],
        "periodicGiftDays": PERIODIC_GIFT_INTERVAL_DAYS,
        "nextPeriodicGiftAt": next_pg.isoformat(timespec="seconds") if is_owner else None,
        "secondsUntilPeriodicGift": secs_until_pg if is_owner else 0,
        "slots": slots_out,
        "discovered": g.get("discovered") or [],
        "trophyShelf": g.get("trophyShelf") or [],
        "theftLog": (g.get("theftLog") or [])[:25] if is_owner else [],
        "unreadThefts": int(g.get("unreadThefts") or 0) if is_owner else 0,
        "viewerStealsRemaining": steals_left,
        "maxDailySteals": get_max_daily_steals(vg),
        "viewerPoints": int(vg.get("points") or 0),
        "counts": {
            "planted": sum(1 for x in slots_out if x is not None),
            "mature": mature_count,
            "needsWater": needs_water_count,
            "ripe": ripe_count,
            "stealable": stealable_count,
            "sabotaged": sum(1 for x in slots_out if x is not None and x.get("sabotage")),
            "seedTotal": sum(int(v or 0) for v in (g.get("seeds") or {}).values()),
            "boxTotal": len(g.get("pendingBoxes") or []),
            "discovered": len(set(g.get("discovered") or [])),
            "catalogTotal": len(PLANT_CATALOG),
        },
        "stats": g.get("stats") or {},
    }


def rename_garden(db: dict, user_id: str, raw_name: str) -> tuple[dict | None, str | None]:
    name = " ".join(str(raw_name or "").strip().split())
    if len(name) > 24:
        return None, "Tên bảng nhà tối đa 24 ký tự để hiển thị đẹp trên đảo."
    g, _ = get_or_create_garden(db, user_id)
    g["gardenName"] = name
    g["updatedAt"] = now_iso()
    return {"gardenName": name}, None


def roll_species(tier: str = "normal", min_rarity: str | None = None, specific_species_id: str | None = None) -> dict:
    if specific_species_id and specific_species_id in PLANTS_BY_ID:
        return PLANTS_BY_ID[specific_species_id]

    if tier == "low":
        weights = {"common": 92, "rare": 8, "epic": 0, "legendary": 0, "mythic": 0}
    elif tier == "elite":
        weights = {"common": 32, "rare": 34, "epic": 22, "legendary": 10, "mythic": 2}
    else:
        weights = {"common": 50, "rare": 28, "epic": 15, "legendary": 6, "mythic": 1}

    if min_rarity in RARITY_ORDER:
        min_idx = RARITY_ORDER.index(min_rarity)
        for i, r in enumerate(RARITY_ORDER):
            if i < min_idx:
                weights[r] = 0
        if sum(weights.values()) <= 0:
            weights[min_rarity] = 100

    rarities = [r for r in RARITY_ORDER if weights.get(r, 0) > 0 and PLANTS_BY_RARITY.get(r)]
    w_vals = [weights[r] for r in rarities]
    chosen_rarity = random.choices(rarities, weights=w_vals, k=1)[0]
    return random.choice(PLANTS_BY_RARITY[chosen_rarity])


def grant_seed_box_for_source(
    db: dict,
    user_id: str,
    source_key: str,
    source_type: str,
    source_label: str,
    score_10: float | None = None,
) -> dict | None:
    """Award 1 seed box strictly once per source_key (test / homework / study-game)."""
    uid = str(user_id or "")
    if not uid or not source_key:
        return None
    g, _ = get_or_create_garden(db, uid)
    claimed = g.setdefault("claimedSources", [])
    if source_key in claimed:
        return None

    # Determine drop tier: >= 80% (score_10 >= 8.0) earns Hộp Tinh Anh across all sources!
    tier = "normal"
    if score_10 is not None:
        if score_10 < 2.0:
            tier = "low"
        elif score_10 >= 8.0:
            tier = "elite"

    species = roll_species(tier=tier)
    box = {
        "id": gen_sg_id("box"),
        "speciesId": species["id"],
        "speciesName": species["name"],
        "rarity": species["rarity"],
        "rarityLabel": RARITY_META[species["rarity"]]["label"],
        "rarityColor": RARITY_META[species["rarity"]]["color"],
        "sourceType": source_type,
        "sourceLabel": str(source_label or "").strip() or "Hoàn thành nhiệm vụ",
        "tier": tier,
        "earnedAt": now_iso(),
    }
    claimed.append(source_key)
    g["pendingBoxes"].insert(0, box)
    g["updatedAt"] = now_iso()
    return box


def open_seed_box(db: dict, user_id: str, box_id: str | None = None) -> tuple[dict | None, str | None]:
    g, _ = get_or_create_garden(db, user_id)
    boxes = g.get("pendingBoxes") or []
    if not boxes:
        return None, "Bạn hiện không có hộp hạt giống nào chưa mở."
    idx = 0
    if box_id:
        idx = next((i for i, b in enumerate(boxes) if isinstance(b, dict) and b.get("id") == box_id), -1)
        if idx < 0:
            return None, "Không tìm thấy hộp hạt giống này."
    box = boxes.pop(idx)
    sp_id = str(box.get("speciesId") or "clover")
    if sp_id not in PLANTS_BY_ID:
        sp_id = "clover"
    sp = PLANTS_BY_ID[sp_id]
    seeds = g.setdefault("seeds", {})
    seeds[sp_id] = int(seeds.get(sp_id) or 0) + 1
    if sp_id not in g["discovered"]:
        g["discovered"].append(sp_id)
    g["updatedAt"] = now_iso()
    return {
        "box": box,
        "species": sp,
        "rarityMeta": RARITY_META[sp["rarity"]],
    }, None


def plant_seed(db: dict, user_id: str, slot_index: int, species_id: str) -> tuple[dict | None, str | None]:
    g, _ = get_or_create_garden(db, user_id)
    unlocked = int(g.get("unlockedSlots") or INITIAL_UNLOCKED_SLOTS)
    if slot_index < 0 or slot_index >= unlocked:
        return None, "Ô trồng này chưa được mở khóa."
    if g["slots"][slot_index] is not None:
        return None, "Ô trồng này đã có cây rồi."
    sp = PLANTS_BY_ID.get(str(species_id or ""))
    if not sp:
        return None, "Loại hạt giống không hợp lệ."
    seeds = g.setdefault("seeds", {})
    have = int(seeds.get(sp["id"]) or 0)
    if have <= 0:
        return None, f"Bạn đã hết hạt {sp['name']}."
    seeds[sp["id"]] = have - 1
    if seeds[sp["id"]] <= 0:
        seeds.pop(sp["id"], None)

    # Planted seed is immediately ready for its FIRST watering so the student gets instant 3D feedback!
    past_cd = (now_vn() - timedelta(minutes=int(sp["cooldownMinutes"]) + 1)).isoformat(timespec="seconds")
    now_str = now_iso()
    pot = {
        "potId": gen_sg_id("pot"),
        "speciesId": sp["id"],
        "plantedAt": now_str,
        "waterCount": 0,
        "lastWateredAt": past_cd,
        "matureAt": None,
        "fruits": 0,
        "lastFruitRegenAt": None,
        "stolenBy": [],
    }
    g["slots"][slot_index] = pot
    if sp["id"] not in g["discovered"]:
        g["discovered"].append(sp["id"])
    g["stats"]["totalPlanted"] = int(g["stats"].get("totalPlanted") or 0) + 1
    g["updatedAt"] = now_str
    return pot, None


def water_slot(db: dict, user_id: str, slot_index: int, bypass_cooldown: bool = False) -> tuple[dict | None, str | None]:
    g, _ = get_or_create_garden(db, user_id)
    if slot_index < 0 or slot_index >= TOTAL_SLOTS:
        return None, "Ô trồng không hợp lệ."
    now_dt = now_vn()
    _sync_garden_slots_lifecycle(g, now_dt)
    slot = g["slots"][slot_index]
    if not isinstance(slot, dict):
        return None, "Ô này chưa trồng cây."
    sp = PLANTS_BY_ID.get(str(slot.get("speciesId") or ""))
    if not sp:
        return None, "Dữ liệu cây không hợp lệ."

    cat_id = sp.get("category") or "ornamental"
    is_ornamental = cat_id == "ornamental"
    w_cnt = int(slot.get("waterCount") or 0)
    w_need = int(sp["waterNeeded"])
    is_mature = w_cnt >= w_need
    needs_rewater = bool(is_mature and (not is_ornamental) and slot.get("needsReWater"))

    if is_mature and not needs_rewater:
        if is_ornamental:
            return None, "Cây cảnh đã trưởng thành và đang tỏa Sinh khí trong 12 giờ!"
        return None, "Cây đang có quả/phấn chín sẵn sàng thu hoạch — hãy thu hoạch trước rồi mới tưới tiếp nhé!"

    last_w = parse_iso(slot.get("lastWateredAt")) or parse_iso(slot.get("plantedAt")) or now_dt
    next_w = last_w + timedelta(minutes=int(sp["cooldownMinutes"]))
    if (not bypass_cooldown) and now_dt < next_w:
        rem = int((next_w - now_dt).total_seconds())
        hh = rem // 3600
        mm = (rem % 3600) // 60
        return None, f"Cây vẫn còn ẩm đất. Hãy quay lại tưới sau {hh}g {mm:02d}p nữa nhé!"

    bonus_pts = 10
    trait_note = ""
    tcode = (sp.get("trait") or {}).get("code") or ""
    hr = now_dt.hour
    if tcode == "lucky_water" and random.random() < 0.25:
        bonus_pts += 15
        trait_note = "Lộc May Mắn +15"
    elif tcode == "daylight_boost" and 6 <= hr < 18:
        bonus_pts += 8
        trait_note = "Đón Nắng Sớm +8"
    elif tcode == "vitamin_sun" and 6 <= hr < 18:
        bonus_pts += 6
        trait_note = "Trái Cam Rực Nắng +6"
    elif tcode == "twilight_aroma" and 17 <= hr < 23:
        bonus_pts += 2
        trait_note = "Hương Chiều Tím +20%"
    elif tcode == "firefly_night" and (hr >= 18 or hr < 6):
        bonus_pts += 20
        trait_note = "Đom Đóm Dẫn Đường +20"

    just_matured = False
    regrew_batch = False
    slot["lastWateredAt"] = now_dt.isoformat(timespec="seconds")
    if isinstance(slot.get("sabotage"), dict) and slot["sabotage"].get("kind") == "worm":
        slot["sabotage"] = None

    if needs_rewater:
        # Mature fruit/flower plant watered between harvests -> immediately blooms next full batch!
        regrew_batch = True
        slot["needsReWater"] = False
        slot["fruits"] = int(sp["maxFruits"])
        slot["stolenBy"] = []
    else:
        w_cnt += 1
        slot["waterCount"] = w_cnt
        if w_cnt >= w_need:
            just_matured = True
            slot["matureAt"] = now_dt.isoformat(timespec="seconds")
            slot["stolenBy"] = []
            if is_ornamental:
                slot["fruits"] = 0
                slot["needsReWater"] = False
                slot["expiresAt"] = (now_dt + timedelta(hours=ORNAMENTAL_LIFESPAN_HOURS)).isoformat(timespec="seconds")
                bonus_pts += 25 + int(sp["fruitPoints"]) * 2
            else:
                slot["fruits"] = int(sp["maxFruits"])
                slot["harvestCount"] = 0
                slot["needsReWater"] = False
                bonus_pts += 25

    g["points"] = int(g.get("points") or 0) + bonus_pts
    g["stats"]["totalWatered"] = int(g["stats"].get("totalWatered") or 0) + 1
    g["updatedAt"] = now_dt.isoformat(timespec="seconds")
    return {
        "slotIndex": slot_index,
        "species": sp,
        "waterCount": w_cnt,
        "waterNeeded": w_need,
        "justMatured": just_matured,
        "regrewBatch": regrew_batch,
        "harvestCount": int(slot.get("harvestCount") or 0),
        "maxHarvests": _max_harvests_for_species(sp),
        "pointsEarned": bonus_pts,
        "traitNote": trait_note,
    }, None


def harvest_slot(db: dict, user_id: str, slot_index: int) -> tuple[dict | None, str | None]:
    g, _ = get_or_create_garden(db, user_id)
    if slot_index < 0 or slot_index >= TOTAL_SLOTS:
        return None, "Ô trồng không hợp lệ."
    now_dt = now_vn()
    _sync_garden_slots_lifecycle(g, now_dt)
    slot = g["slots"][slot_index]
    if not isinstance(slot, dict):
        return None, "Ô này chưa có cây."
    sp = PLANTS_BY_ID.get(str(slot.get("speciesId") or ""))
    if not sp:
        return None, "Dữ liệu cây không hợp lệ."

    if (sp.get("category") or "ornamental") == "ornamental":
        return None, "Cây cảnh không thu hoạch quả/phấn — cây sẽ tỏa Sinh khí trong 12 giờ rồi tự biến mất."
    if int(slot.get("waterCount") or 0) < int(sp["waterNeeded"]):
        return None, "Cây chưa trưởng thành để thu hoạch."
    if slot.get("needsReWater"):
        return None, "Hãy tưới nước để cây kết đợt quả/phấn tiếp theo trước khi thu hoạch!"
    fruits = int(slot.get("fruits") or 0)
    if fruits <= 0:
        return None, "Cây hiện chưa có quả/phấn chín để thu hoạch."

    earned = fruits * int(sp["fruitPoints"])
    tcode = (sp.get("trait") or {}).get("code") or ""
    trait_note = ""
    hr = now_dt.hour
    if tcode == "full_harvest_bonus" and fruits >= int(sp["maxFruits"]):
        earned = int(round(earned * 1.25))
        trait_note = "Sắc Màu Rực Rỡ +25%"
    elif tcode == "crisp_harvest" and fruits >= int(sp["maxFruits"]):
        earned = int(round(earned * 1.15))
        trait_note = "Táo Giòn Mọng Nước +15%"
    elif tcode == "jewel_seeds" and fruits >= int(sp["maxFruits"]):
        earned = int(round(earned * 1.30))
        trait_note = "Hạt Ngọc Đầy Quả +30%"
    elif tcode == "twilight_aroma" and 17 <= hr < 23:
        earned = int(round(earned * 1.20))
        trait_note = "Hương Chiều Tím +20%"
    elif tcode == "morning_dew" and 5 <= hr < 12:
        earned = int(round(earned * 1.25))
        trait_note = "Đọng Sương Sớm +25%"
    elif tcode == "lunar_pollen" and (hr >= 18 or hr < 6):
        earned = int(round(earned * 1.25))
        trait_note = "Hương Lan Đêm +25%"
    elif tcode == "twin_cherry" and random.random() < 0.30:
        earned += 25
        trait_note = "Cherry Song Sinh +25"

    max_harvests = _max_harvests_for_species(sp)
    harvest_num = int(slot.get("harvestCount") or 0) + 1
    plant_finished = harvest_num >= max_harvests

    if plant_finished:
        # Completed full lifecycle (3 harvests, or 4 with special trait) -> free pot & credit legacy vitality
        g["slots"][slot_index] = None
        g["legacyVitality"] = int(g.get("legacyVitality") or 0) + int(round(int(sp["vitality"]) * 0.20))
    else:
        slot["harvestCount"] = harvest_num
        slot["fruits"] = 0
        slot["needsReWater"] = True
        slot["lastWateredAt"] = now_dt.isoformat(timespec="seconds")
        slot["stolenBy"] = []

    g["points"] = int(g.get("points") or 0) + earned
    g["stats"]["totalHarvested"] = int(g["stats"].get("totalHarvested") or 0) + fruits
    g["updatedAt"] = now_dt.isoformat(timespec="seconds")
    return {
        "slotIndex": slot_index,
        "species": sp,
        "fruitsHarvested": fruits,
        "pointsEarned": earned,
        "harvestNumber": harvest_num,
        "maxHarvests": max_harvests,
        "plantFinished": plant_finished,
        "traitNote": trait_note,
    }, None


def steal_from_slot(db: dict, thief_user: dict, owner_user: dict, slot_index: int) -> tuple[dict | None, str | None]:
    thief_id = str(thief_user.get("id") or "")
    owner_id = str(owner_user.get("id") or "")
    if thief_id == owner_id:
        return None, "Không thể tự hái trộm vườn của chính mình!"
    if slot_index < 0 or slot_index >= TOTAL_SLOTS:
        return None, "Ô trồng không hợp lệ."

    thief_g, _ = get_or_create_garden(db, thief_id)
    owner_g, _ = get_or_create_garden(db, owner_id)

    today = today_vn_str()
    max_s = get_max_daily_steals(thief_g)
    tracker = thief_g.get("stealTracker")
    if not isinstance(tracker, dict) or tracker.get("date") != today:
        tracker = {"date": today, "count": 0}
        thief_g["stealTracker"] = tracker
    if int(tracker.get("count") or 0) >= max_s:
        return None, f"Hôm nay bạn đã dùng hết {max_s} lượt hái trộm rồi! Ngày mai quay lại phá tiếp nhé."

    now_dt = now_vn()
    _sync_garden_slots_lifecycle(owner_g, now_dt)
    slot = owner_g["slots"][slot_index]
    if not isinstance(slot, dict):
        return None, "Ô này đang trống."
    sp = PLANTS_BY_ID.get(str(slot.get("speciesId") or ""))
    if not sp:
        return None, "Dữ liệu cây không hợp lệ."

    ward_active, _ = _is_slot_warded(slot, now_dt)
    if ward_active:
        return None, f"Chậu {sp['name']} đang được Bùa Che Chở bảo vệ, không thể hái trộm!"

    cat_id = sp.get("category") or "ornamental"
    cat_meta = CATEGORY_META.get(cat_id, CATEGORY_META["ornamental"])
    if not cat_meta["stealable"]:
        return None, f"{sp['name']} là cây cảnh (không phải cây ăn quả hay cây hoa) nên không thể trộm!"

    unit_label = cat_meta["harvestUnit"]
    if int(slot.get("waterCount") or 0) < int(sp["waterNeeded"]):
        return None, f"Cây này còn nhỏ chưa có {unit_label} để trộm!"
    if slot.get("needsReWater"):
        return None, f"Cây đang chờ chủ vườn tưới dưỡng để ra đợt {unit_label} mới!"
    tcode = (sp.get("trait") or {}).get("code") or ""
    if tcode == "star_ward":
        return None, "Liên Hoa Tinh Tú có Kết Giới Tinh Tú — miễn nhiễm hoàn toàn nạn trộm phấn hoa!"
    min_keep = 2 if tcode in ("frost_shield", "royal_melon") else 1
    fruits = int(slot.get("fruits") or 0)
    if fruits <= min_keep:
        if min_keep == 2:
            return None, f"{sp['name']} có khiên bảo vệ — luôn giữ lại ít nhất 2 {unit_label} cuối!"
        return None, f"Cây chỉ còn lại 1 {unit_label} cuối cùng — chừa lại cho chủ vườn chứ đừng lấy sạch nhé!"

    stolen_by = slot.setdefault("stolenBy", [])
    if any(isinstance(x, dict) and str(x.get("thiefId")) == thief_id for x in stolen_by):
        return None, f"Bạn đã lẻn trộm chậu này ở đợt {unit_label} hiện tại rồi!"

    thief_name = str(thief_user.get("fullName") or thief_user.get("username") or "Ẩn danh")
    thief_class = str(thief_user.get("className") or "")
    now_str = now_dt.isoformat(timespec="seconds")

    # Check Owner's Guard Dog (45% chance to bark & chase away the thief!)
    guard_active, _ = _is_guard_dog_active(owner_g, now_dt)
    if guard_active and random.random() < 0.45:
        tracker["count"] = int(tracker.get("count") or 0) + 1
        thief_g["updatedAt"] = now_str
        owner_g["theftLog"].insert(
            0,
            {
                "id": gen_sg_id("thf"),
                "eventType": "guard_blocked",
                "thiefId": thief_id,
                "thiefName": thief_name,
                "thiefClass": thief_class,
                "speciesId": sp["id"],
                "speciesName": sp["name"],
                "category": cat_id,
                "harvestUnit": unit_label,
                "fruitName": sp["fruitName"],
                "rarity": sp["rarity"],
                "points": 0,
                "pointsLost": 0,
                "at": now_str,
            },
        )
        owner_g["theftLog"] = owner_g["theftLog"][:30]
        owner_g["unreadThefts"] = int(owner_g.get("unreadThefts") or 0) + 1
        owner_g["updatedAt"] = now_str
        return {
            "slotIndex": slot_index,
            "blockedByGuardDog": True,
            "species": sp,
            "ownerName": str(owner_user.get("fullName") or "bạn"),
            "stealsRemaining": max(0, max_s - tracker["count"]),
            "pointsEarned": 0,
            "ownerPointsLost": 0,
        }, None

    # Execute playful theft with species counter-traits & real Giọt Nắng deduction!
    slot["fruits"] = fruits - 1
    pts = int(sp["fruitPoints"])
    trait_note = ""
    owner_pts_before = int(owner_g.get("points") or 0)
    points_lost = 0
    if tcode == "ruby_thorns":
        pts = max(1, int(round(pts * 0.75)))
        points_lost = min(owner_pts_before, max(5, int(round(pts * 0.50))))
        owner_g["points"] = max(0, owner_pts_before - points_lost)
        trait_note = "Vỏ Gai Hồng Ngọc giảm 25% điểm!"
    elif tcode == "crystal_counter":
        reflect = max(1, int(round(pts * 0.30)))
        owner_g["points"] = owner_pts_before + reflect
        trait_note = f"Gai Pha Lê chống trừ tiền & hoàn +{reflect} Giọt Nắng cho chủ vườn!"
    else:
        points_lost = min(owner_pts_before, max(5, int(round(pts * 0.50))))
        owner_g["points"] = max(0, owner_pts_before - points_lost)

    stolen_by.append({"thiefId": thief_id, "thiefName": thief_name, "at": now_str})
    tracker["count"] = int(tracker.get("count") or 0) + 1
    thief_g["points"] = int(thief_g.get("points") or 0) + pts
    thief_g["stats"]["totalStolen"] = int(thief_g["stats"].get("totalStolen") or 0) + 1
    thief_g["updatedAt"] = now_str

    owner_g["stats"]["timesStolenFrom"] = int(owner_g["stats"].get("timesStolenFrom") or 0) + 1
    owner_g["theftLog"].insert(
        0,
        {
            "id": gen_sg_id("thf"),
            "eventType": "steal",
            "thiefId": thief_id,
            "thiefName": thief_name,
            "thiefClass": thief_class,
            "speciesId": sp["id"],
            "speciesName": sp["name"],
            "category": cat_id,
            "harvestUnit": unit_label,
            "fruitName": sp["fruitName"],
            "rarity": sp["rarity"],
            "points": pts,
            "pointsLost": points_lost,
            "at": now_str,
        },
    )
    owner_g["theftLog"] = owner_g["theftLog"][:30]
    owner_g["unreadThefts"] = int(owner_g.get("unreadThefts") or 0) + 1
    owner_g["updatedAt"] = now_str

    return {
        "slotIndex": slot_index,
        "species": sp,
        "category": cat_id,
        "harvestUnit": unit_label,
        "stealAction": cat_meta["stealAction"],
        "fruitName": sp["fruitName"],
        "pointsEarned": pts,
        "ownerPointsLost": points_lost,
        "ownerName": str(owner_user.get("fullName") or "bạn"),
        "stealsRemaining": max(0, max_s - tracker["count"]),
        "traitNote": trait_note,
    }, None


def sabotage_slot(db: dict, actor_user: dict, owner_user: dict, slot_index: int) -> tuple[dict | None, str | None]:
    """Playful all-stage sabotage: drop Worm on growing plants (+30m delay) or Weed on mature non-stealable pots (-15% vitality)."""
    actor_id = str(actor_user.get("id") or "")
    owner_id = str(owner_user.get("id") or "")
    if actor_id == owner_id:
        return None, "Không thể tự phá vườn của chính mình!"
    if slot_index < 0 or slot_index >= TOTAL_SLOTS:
        return None, "Ô trồng không hợp lệ."

    actor_g, _ = get_or_create_garden(db, actor_id)
    owner_g, _ = get_or_create_garden(db, owner_id)

    today = today_vn_str()
    max_s = get_max_daily_steals(actor_g)
    tracker = actor_g.get("stealTracker")
    if not isinstance(tracker, dict) or tracker.get("date") != today:
        tracker = {"date": today, "count": 0}
        actor_g["stealTracker"] = tracker
    if int(tracker.get("count") or 0) >= max_s:
        return None, f"Hôm nay bạn đã dùng hết {max_s} lượt phá vườn rồi! Mai quay lại nghịch tiếp nhé."

    now_dt = now_vn()
    _sync_garden_slots_lifecycle(owner_g, now_dt)
    slot = owner_g["slots"][slot_index]
    if not isinstance(slot, dict):
        return None, "Ô này đang trống."
    sp = PLANTS_BY_ID.get(str(slot.get("speciesId") or ""))
    if not sp:
        return None, "Dữ liệu cây không hợp lệ."
    if isinstance(slot.get("sabotage"), dict):
        return None, "Chậu cây này đang bị phá rồi — không thể phá chồng thêm nhé!"
    ward_active, _ = _is_slot_warded(slot, now_dt)
    if ward_active:
        return None, f"Chậu {sp['name']} đang được Bùa Che Chở bảo vệ, không thể thả sâu hay gieo cỏ!"

    w_cnt = int(slot.get("waterCount") or 0)
    is_mature = w_cnt >= int(sp["waterNeeded"])
    kind = "weed" if is_mature else "worm"
    reward_pts = 5 if kind == "weed" else 6

    actor_name = str(actor_user.get("fullName") or actor_user.get("username") or "Ẩn danh")
    actor_class = str(actor_user.get("className") or "")
    now_str = now_dt.isoformat(timespec="seconds")

    # Guard dog has 50% chance to chase away worms/weeds!
    guard_active, _ = _is_guard_dog_active(owner_g, now_dt)
    if guard_active and random.random() < 0.50:
        tracker["count"] = int(tracker.get("count") or 0) + 1
        actor_g["updatedAt"] = now_str
        owner_g["theftLog"].insert(
            0,
            {
                "id": gen_sg_id("thf"),
                "eventType": "guard_blocked",
                "thiefId": actor_id,
                "thiefName": actor_name,
                "thiefClass": actor_class,
                "speciesId": sp["id"],
                "speciesName": sp["name"],
                "sabotageKind": kind,
                "points": 0,
                "pointsLost": 0,
                "at": now_str,
            },
        )
        owner_g["theftLog"] = owner_g["theftLog"][:30]
        owner_g["unreadThefts"] = int(owner_g.get("unreadThefts") or 0) + 1
        owner_g["updatedAt"] = now_str
        return {
            "slotIndex": slot_index,
            "kind": kind,
            "blockedByGuardDog": True,
            "species": sp,
            "ownerName": str(owner_user.get("fullName") or "bạn"),
            "stealsRemaining": max(0, max_s - tracker["count"]),
            "pointsEarned": 0,
        }, None

    slot["sabotage"] = {
        "kind": kind,
        "byUserId": actor_id,
        "byName": actor_name,
        "at": now_str,
    }
    tracker["count"] = int(tracker.get("count") or 0) + 1
    actor_g["points"] = int(actor_g.get("points") or 0) + reward_pts
    actor_g["stats"]["totalStolen"] = int(actor_g["stats"].get("totalStolen") or 0) + 1
    actor_g["updatedAt"] = now_str

    owner_g["theftLog"].insert(
        0,
        {
            "id": gen_sg_id("thf"),
            "eventType": kind,
            "thiefId": actor_id,
            "thiefName": actor_name,
            "thiefClass": actor_class,
            "speciesId": sp["id"],
            "speciesName": sp["name"],
            "rarity": sp["rarity"],
            "points": reward_pts,
            "pointsLost": 0,
            "at": now_str,
        },
    )
    owner_g["theftLog"] = owner_g["theftLog"][:30]
    owner_g["unreadThefts"] = int(owner_g.get("unreadThefts") or 0) + 1
    owner_g["updatedAt"] = now_str

    return {
        "slotIndex": slot_index,
        "kind": kind,
        "species": sp,
        "pointsEarned": reward_pts,
        "ownerName": str(owner_user.get("fullName") or "bạn"),
        "stealsRemaining": max(0, max_s - tracker["count"]),
    }, None


def clean_slot_sabotage(db: dict, user_id: str, slot_index: int) -> tuple[dict | None, str | None]:
    g, _ = get_or_create_garden(db, user_id)
    if slot_index < 0 or slot_index >= TOTAL_SLOTS:
        return None, "Ô trồng không hợp lệ."
    slot = g["slots"][slot_index]
    if not isinstance(slot, dict) or not isinstance(slot.get("sabotage"), dict):
        return None, "Chậu cây này đã sạch sẽ rồi!"
    kind = str(slot["sabotage"].get("kind") or "worm")
    slot["sabotage"] = None
    g["points"] = int(g.get("points") or 0) + 2
    g["updatedAt"] = now_iso()
    return {"slotIndex": slot_index, "cleanedKind": kind, "pointsEarned": 2}, None


def prank_house(db: dict, actor_user: dict, owner_user: dict, kind: str = "paint") -> tuple[dict | None, str | None]:
    actor_id = str(actor_user.get("id") or "")
    owner_id = str(owner_user.get("id") or "")
    if actor_id == owner_id:
        return None, "Không thể tự trêu nhà của chính mình!"
    prank_kind = "cobweb" if str(kind or "").strip().lower() == "cobweb" else "paint"

    actor_g, _ = get_or_create_garden(db, actor_id)
    owner_g, _ = get_or_create_garden(db, owner_id)

    today = today_vn_str()
    max_s = get_max_daily_steals(actor_g)
    tracker = actor_g.get("stealTracker")
    if not isinstance(tracker, dict) or tracker.get("date") != today:
        tracker = {"date": today, "count": 0}
        actor_g["stealTracker"] = tracker
    if int(tracker.get("count") or 0) >= max_s:
        return None, f"Hôm nay bạn đã dùng hết {max_s} lượt phá vườn rồi!"

    if isinstance(owner_g.get("housePrank"), dict):
        return None, "Ngôi nhà này đang bị trêu rồi — đợi chủ nhà dọn sạch đã nhé!"

    now_dt = now_vn()
    now_str = now_dt.isoformat(timespec="seconds")
    actor_name = str(actor_user.get("fullName") or actor_user.get("username") or "Ẩn danh")
    actor_class = str(actor_user.get("className") or "")

    guard_active, _ = _is_guard_dog_active(owner_g, now_dt)
    if guard_active and random.random() < 0.40:
        tracker["count"] = int(tracker.get("count") or 0) + 1
        actor_g["updatedAt"] = now_str
        owner_g["theftLog"].insert(
            0,
            {
                "id": gen_sg_id("thf"),
                "eventType": "guard_blocked",
                "thiefId": actor_id,
                "thiefName": actor_name,
                "thiefClass": actor_class,
                "speciesName": "Ngôi nhà đỉnh mây",
                "points": 0,
                "pointsLost": 0,
                "at": now_str,
            },
        )
        owner_g["theftLog"] = owner_g["theftLog"][:30]
        owner_g["unreadThefts"] = int(owner_g.get("unreadThefts") or 0) + 1
        owner_g["updatedAt"] = now_str
        return {
            "kind": prank_kind,
            "blockedByGuardDog": True,
            "ownerName": str(owner_user.get("fullName") or "bạn"),
            "stealsRemaining": max(0, max_s - tracker["count"]),
            "pointsEarned": 0,
        }, None

    owner_g["housePrank"] = {
        "kind": prank_kind,
        "byUserId": actor_id,
        "byName": actor_name,
        "at": now_str,
    }
    tracker["count"] = int(tracker.get("count") or 0) + 1
    actor_g["points"] = int(actor_g.get("points") or 0) + 3
    actor_g["updatedAt"] = now_str

    owner_g["theftLog"].insert(
        0,
        {
            "id": gen_sg_id("thf"),
            "eventType": "house_prank",
            "prankKind": prank_kind,
            "thiefId": actor_id,
            "thiefName": actor_name,
            "thiefClass": actor_class,
            "speciesName": "Ngôi nhà đỉnh mây",
            "points": 3,
            "pointsLost": 0,
            "at": now_str,
        },
    )
    owner_g["theftLog"] = owner_g["theftLog"][:30]
    owner_g["unreadThefts"] = int(owner_g.get("unreadThefts") or 0) + 1
    owner_g["updatedAt"] = now_str

    return {
        "kind": prank_kind,
        "pointsEarned": 3,
        "ownerName": str(owner_user.get("fullName") or "bạn"),
        "stealsRemaining": max(0, max_s - tracker["count"]),
    }, None


def clean_house_prank(db: dict, user_id: str) -> tuple[dict | None, str | None]:
    g, _ = get_or_create_garden(db, user_id)
    if not isinstance(g.get("housePrank"), dict):
        return None, "Ngôi nhà của bạn đang sạch đẹp rồi!"
    kind = str(g["housePrank"].get("kind") or "paint")
    g["housePrank"] = None
    g["points"] = int(g.get("points") or 0) + 2
    g["updatedAt"] = now_iso()
    return {"cleanedKind": kind, "pointsEarned": 2}, None


def swap_slots(db: dict, user_id: str, slot_a: int, slot_b: int) -> tuple[dict | None, str | None]:
    g, _ = get_or_create_garden(db, user_id)
    unlocked = max(INITIAL_UNLOCKED_SLOTS, min(TOTAL_SLOTS, int(g.get("unlockedSlots") or INITIAL_UNLOCKED_SLOTS)))
    if slot_a < 0 or slot_a >= unlocked or slot_b < 0 or slot_b >= unlocked:
        return None, "Chỉ có thể đổi chỗ giữa các ô đất đã mở khóa."
    if slot_a == slot_b:
        return None, "Hai ô trùng nhau."
    g["slots"][slot_a], g["slots"][slot_b] = g["slots"][slot_b], g["slots"][slot_a]
    g["updatedAt"] = now_iso()
    return {"slotA": slot_a, "slotB": slot_b}, None


def update_customization(db: dict, user_id: str, payload: dict) -> tuple[dict | None, str | None]:
    g, _ = get_or_create_garden(db, user_id)
    cust = _normalize_customization(g)
    now_dt = now_vn()
    vitality = compute_garden_vitality(g)
    action = str(payload.get("action") or "free").strip().lower()

    if action == "free":
        if "gardenName" in payload:
            name = " ".join(str(payload.get("gardenName") or "").strip().split())
            if len(name) > 24:
                return None, "Tên bảng nhà tối đa 24 ký tự."
            g["gardenName"] = name
        if "greeting" in payload:
            gr = " ".join(str(payload.get("greeting") or "").strip().split())[:60]
            cust["greeting"] = gr
        if "signIcon" in payload:
            si = str(payload.get("signIcon") or "none").strip()
            if si in SIGN_ICON_IDS:
                cust["signIcon"] = si
        if "roofColor" in payload:
            rc = str(payload.get("roofColor") or "coral").strip()
            if rc in ROOF_COLOR_IDS:
                cust["roofColor"] = rc
        g["updatedAt"] = now_dt.isoformat(timespec="seconds")
        return {"action": "free"}, None

    if action == "buy_guard_dog":
        pts = int(g.get("points") or 0)
        if pts < GUARD_DOG_COST:
            return None, f"Cần {GUARD_DOG_COST} Giọt Nắng để thuê Cún Canh Vườn 24 giờ (hiện có {pts})."
        g["points"] = pts - GUARD_DOG_COST
        cur_until = parse_iso(cust.get("guardDogUntil"))
        base_dt = cur_until if (cur_until is not None and cur_until > now_dt) else now_dt
        new_until = base_dt + timedelta(hours=GUARD_DOG_HOURS)
        cust["guardDogUntil"] = new_until.isoformat(timespec="seconds")
        g["updatedAt"] = now_dt.isoformat(timespec="seconds")
        return {"action": "buy_guard_dog", "cost": GUARD_DOG_COST, "guardDogUntil": cust["guardDogUntil"]}, None

    item_id = str(payload.get("itemId") or "").strip()
    item = COSMETICS_BY_ID.get(item_id)
    if not item:
        return None, "Không tìm thấy vật phẩm trang trí này."

    owned = cust.setdefault("owned", list(FREE_COSMETIC_IDS))
    cat = item["category"]
    val = item["value"]

    if action == "buy":
        if item_id not in owned:
            ok_req, req_msg = _check_cosmetic_requirement(item, g, vitality)
            if not ok_req:
                return None, req_msg
            price = int(item.get("price") or 0)
            pts = int(g.get("points") or 0)
            if pts < price:
                return None, f"Cần {price} Giọt Nắng để mở khóa {item['name']} (hiện có {pts})."
            g["points"] = pts - price
            owned.append(item_id)
        # Auto-equip immediately after buying!
        if cat == "decor":
            if val not in cust["decor"]:
                cust["decor"].append(val)
        elif cat == "pet":
            if val not in cust["pets"]:
                cust["pets"].append(val)
            cust["pet"] = cust["pets"][0] if cust["pets"] else "none"
        else:
            cust[cat] = val
        g["updatedAt"] = now_dt.isoformat(timespec="seconds")
        return {"action": "buy", "item": item, "pointsLeft": g["points"]}, None

    if action == "equip":
        if item_id not in owned:
            return None, "Bạn chưa sở hữu vật phẩm này."
        if cat == "decor":
            if val in cust["decor"]:
                cust["decor"] = [d for d in cust["decor"] if d != val]
            else:
                cust["decor"].append(val)
        elif cat == "pet":
            if val in cust["pets"]:
                cust["pets"] = [p for p in cust["pets"] if p != val]
            else:
                cust["pets"].append(val)
            cust["pet"] = cust["pets"][0] if cust["pets"] else "none"
        else:
            cust[cat] = val
        g["updatedAt"] = now_dt.isoformat(timespec="seconds")
        return {"action": "equip", "item": item}, None

    return None, "Hành động tùy chỉnh không hợp lệ."


def unlock_next_slot(db: dict, user_id: str) -> tuple[dict | None, str | None]:
    g, _ = get_or_create_garden(db, user_id)
    cur = int(g.get("unlockedSlots") or INITIAL_UNLOCKED_SLOTS)
    if cur >= TOTAL_SLOTS:
        return None, "Bạn đã mở khóa toàn bộ 9 ô trồng trên đảo mây!"
    cost = SLOT_UNLOCK_COSTS.get(cur, 300)
    pts = int(g.get("points") or 0)
    if pts < cost:
        return None, f"Cần {cost} Giọt Nắng để mở ô mây số {cur + 1} (bạn đang có {pts})."
    g["points"] = pts - cost
    g["unlockedSlots"] = cur + 1
    g["updatedAt"] = now_iso()
    return {"unlockedSlots": g["unlockedSlots"], "cost": cost, "pointsLeft": g["points"]}, None


def clear_or_store_slot(db: dict, user_id: str, slot_index: int) -> tuple[dict | None, str | None]:
    g, _ = get_or_create_garden(db, user_id)
    if slot_index < 0 or slot_index >= TOTAL_SLOTS:
        return None, "Ô trồng không hợp lệ."
    slot = g["slots"][slot_index]
    if not isinstance(slot, dict):
        return None, "Ô trồng này đang trống."
    sp = PLANTS_BY_ID.get(str(slot.get("speciesId") or ""))
    stored = False
    if sp and int(slot.get("waterCount") or 0) >= int(sp["waterNeeded"]):
        g["trophyShelf"].insert(0, {"speciesId": sp["id"], "storedAt": now_iso()})
        g["trophyShelf"] = g["trophyShelf"][:40]
        stored = True
    g["slots"][slot_index] = None
    g["updatedAt"] = now_iso()
    return {"slotIndex": slot_index, "storedToShelf": stored, "speciesName": sp["name"] if sp else ""}, None


def build_neighbors_and_ranking(db: dict, viewer_user: dict) -> list[dict]:
    sg = ensure_sky_garden(db)
    _seed_demo_neighbor_gardens_if_local(db, sg)
    viewer_id = str(viewer_user.get("id") or "")
    vg, _ = get_or_create_garden(db, viewer_id)
    steals_left = get_steals_remaining(vg)
    now_dt = now_vn()

    rows = []
    for u in db.get("users") or []:
        if not isinstance(u, dict) or u.get("role") != "student":
            continue
        uid = str(u.get("id") or "")
        g = sg["gardens"].get(uid)
        if not isinstance(g, dict):
            # Include students with zero activity cleanly at the bottom
            rows.append({
                "userId": uid,
                "fullName": str(u.get("fullName") or u.get("username") or "Học sinh"),
                "username": str(u.get("username") or ""),
                "className": str(u.get("className") or ""),
                "avatar": str(u.get("avatarUrl") or u.get("avatar") or "").strip(),
                "isMe": uid == viewer_id,
                "vitality": 0,
                "points": 0,
                "plantedCount": 0,
                "matureCount": 0,
                "stealableCount": 0,
                "discoveredCount": 0,
                "totalStolen": 0,
                "rarest": None,
                "hasGarden": False,
            })
            continue

        _sync_garden_slots_lifecycle(g, now_dt)
        stealable = 0
        sabotageable = 0
        mature = 0
        planted = 0
        best_r_idx = -1
        best_sp = None
        for idx, slot in enumerate(g.get("slots") or []):
            sv = compute_slot_view(slot, idx, now_dt, viewer_id, uid, steals_left)
            if not sv:
                continue
            planted += 1
            if sv["isMature"]:
                mature += 1
            if sv["canSteal"]:
                stealable += 1
            elif sv.get("canSabotage"):
                sabotageable += 1
            r_idx = RARITY_ORDER.index(sv["rarity"]) if sv["rarity"] in RARITY_ORDER else 0
            if r_idx > best_r_idx:
                best_r_idx = r_idx
                best_sp = {"id": sv["speciesId"], "name": sv["name"], "rarity": sv["rarity"], "rarityLabel": sv["rarityLabel"], "rarityColor": sv["rarityColor"]}

        guard_on, _ = _is_guard_dog_active(g, now_dt)
        rows.append({
            "userId": uid,
            "fullName": str(u.get("fullName") or u.get("username") or "Học sinh"),
            "username": str(u.get("username") or ""),
            "className": str(u.get("className") or ""),
            "avatar": str(u.get("avatarUrl") or u.get("avatar") or "").strip(),
            "gardenName": str(g.get("gardenName") or "").strip(),
            "isMe": uid == viewer_id,
            "vitality": compute_garden_vitality(g),
            "points": int(g.get("points") or 0),
            "plantedCount": planted,
            "matureCount": mature,
            "stealableCount": stealable,
            "sabotageableCount": sabotageable,
            "guardDogActive": guard_on,
            "discoveredCount": len(set(g.get("discovered") or [])),
            "totalStolen": int((g.get("stats") or {}).get("totalStolen") or 0),
            "rarest": best_sp,
            "hasGarden": True,
        })

    rows.sort(key=lambda r: (-r["vitality"], -r["points"], -r["stealableCount"], r["fullName"].lower()))
    for rank_idx, row in enumerate(rows, start=1):
        row["rank"] = rank_idx
    return rows


def admin_grant_seed(
    db: dict,
    target_user_id: str,
    species_id: str | None = None,
    min_rarity: str | None = None,
    count: int = 1,
    note: str = "",
) -> tuple[list[dict], str | None]:
    users = db.get("users") if isinstance(db.get("users"), list) else []
    target = next((u for u in users if isinstance(u, dict) and str(u.get("id") or "") == str(target_user_id)), None)
    if not target:
        return [], "Không tìm thấy học sinh này."
    cnt = max(1, min(5, int(count or 1)))
    g, _ = get_or_create_garden(db, target_user_id)
    granted = []
    for _ in range(cnt):
        sp = roll_species(tier="elite", min_rarity=min_rarity, specific_species_id=species_id)
        box = {
            "id": gen_sg_id("box"),
            "speciesId": sp["id"],
            "speciesName": sp["name"],
            "rarity": sp["rarity"],
            "rarityLabel": RARITY_META[sp["rarity"]]["label"],
            "rarityColor": RARITY_META[sp["rarity"]]["color"],
            "sourceType": "teacher_gift",
            "sourceLabel": note.strip() or "Quà thưởng từ Thầy Hoàng",
            "tier": "elite",
            "earnedAt": now_iso(),
        }
        g["pendingBoxes"].insert(0, box)
        granted.append(box)
    g["updatedAt"] = now_iso()
    return granted, None


# =========================================================================
# HOUSE INTERIOR: SHOWCASE, DECOR, GUESTBOOK, CRAFT BENCH & DAILY STUDY ROOM
# =========================================================================
def build_house_showcase(db: dict, owner_user: dict, g: dict) -> dict:
    owner_id = str(owner_user.get("id") or "")
    # 1. Rare & Mythic Plants discovered (displayed as mini 3D botanical specimens in the glass cabinet!)
    disc_set = set(str(x) for x in (g.get("discovered") or []))
    for item in g.get("trophyShelf") or []:
        if isinstance(item, dict) and item.get("speciesId"):
            disc_set.add(str(item["speciesId"]))

    rare_plants = []
    mythic_count = 0
    legendary_count = 0
    for sp in PLANT_CATALOG:
        if sp["id"] in disc_set and sp["rarity"] in ("legendary", "mythic"):
            if sp["rarity"] == "mythic":
                mythic_count += 1
            else:
                legendary_count += 1
            rare_plants.append({
                "id": sp["id"],
                "name": sp["name"],
                "rarity": sp["rarity"],
                "rarityLabel": RARITY_META[sp["rarity"]]["label"],
                "rarityColor": RARITY_META[sp["rarity"]]["color"],
                "modelType": sp["modelType"],
                "colors": sp["colors"],
            })
    rare_plants.sort(key=lambda x: (0 if x["rarity"] == "mythic" else 1, x["name"]))

    # 2. Kho Game Trophies from db["study_game_progress"]
    games_by_id = {
        str(gm.get("id") or ""): gm
        for gm in (db.get("study_games") or [])
        if isinstance(gm, dict) and gm.get("id")
    }
    game_trophies = []
    sg_prog = db.get("study_game_progress")
    if isinstance(sg_prog, dict):
        for _k, entry in sg_prog.items():
            if not isinstance(entry, dict) or str(entry.get("userId") or "") != owner_id:
                continue
            total_q = max(1, int(entry.get("totalCount") or 0))
            solved_cnt = len(entry.get("solvedIds") or [])
            pct = round((solved_cnt / total_q) * 100)
            if solved_cnt <= 0:
                continue
            gm = games_by_id.get(str(entry.get("gameId") or "")) or {}
            title = str(gm.get("title") or gm.get("name") or entry.get("gameId") or "Thử thách Toán")
            tier = "gold" if pct >= 95 else ("silver" if pct >= 70 else "bronze")
            game_trophies.append({
                "gameId": str(entry.get("gameId") or ""),
                "title": title,
                "solved": solved_cnt,
                "total": total_q,
                "percent": min(100, pct),
                "tier": tier,
            })
    game_trophies.sort(key=lambda x: (-x["percent"], -x["solved"]))

    # 3. Exam 9-10 Score Medals from db["submissions"]
    exams_by_id = {
        str(ex.get("id") or ""): ex
        for ex in (db.get("exams") or [])
        if isinstance(ex, dict) and ex.get("id")
    }
    exam_medals = []
    for sub in db.get("submissions") or []:
        if not isinstance(sub, dict) or str(sub.get("studentId") or "") != owner_id:
            continue
        res = sub.get("result") if isinstance(sub.get("result"), dict) else {}
        try:
            score = float(res.get("totalScore") or 0)
            max_s = float(res.get("maxScore") or 10)
        except (TypeError, ValueError):
            continue
        if max_s <= 0:
            continue
        score10 = round((score / max_s) * 10.0, 2)
        if score10 < 9.0:
            continue
        ex = exams_by_id.get(str(sub.get("examId") or "")) or {}
        snap = sub.get("examSnapshot") if isinstance(sub.get("examSnapshot"), dict) else {}
        title = str(snap.get("title") or ex.get("title") or "Đề kiểm tra")
        exam_medals.append({
            "id": str(sub.get("id") or ""),
            "title": title,
            "score10": score10,
            "isPerfect": score10 >= 9.95,
            "submittedAt": str(sub.get("submittedAt") or ""),
        })
    exam_medals.sort(key=lambda x: (-x["score10"], x["submittedAt"]), reverse=False)
    exam_medals = exam_medals[:12]

    house = _normalize_house(g)
    study = house.get("study") or {}
    return {
        "rarePlants": rare_plants[:10],
        "gameTrophies": game_trophies[:8],
        "examMedals": exam_medals[:10],
        "summary": {
            "rareCount": len(rare_plants),
            "mythicCount": mythic_count,
            "legendaryCount": legendary_count,
            "trophyCount": len(game_trophies),
            "medalCount": len(exam_medals),
            "totalStudySessions": int(study.get("totalSessions") or 0),
            "totalStudyMinutes": int(study.get("totalMinutes") or 0),
            "discoveredCount": len(disc_set),
            "vitality": compute_garden_vitality(g),
        },
    }


def build_house_payload(db: dict, owner_user: dict, viewer_user: dict, g: dict, now_dt: datetime) -> dict:
    owner_id = str(owner_user.get("id") or "")
    viewer_id = str(viewer_user.get("id") or "")
    is_owner = owner_id == viewer_id
    house = _normalize_house(g)
    inter = house["interior"]
    owned_set = set(inter.get("owned") or [])

    interior_catalog_view = []
    if is_owner:
        for item in HOUSE_INTERIOR_CATALOG:
            cat = item["category"]
            val = item["value"]
            interior_catalog_view.append({
                **item,
                "owned": item["id"] in owned_set,
                "equipped": inter.get(cat) == val,
            })

    # Count available common seeds for Seed Fusion recipe (3 common -> 1 Elite Seed!)
    common_seed_total = 0
    if is_owner:
        for sid, cnt in (g.get("seeds") or {}).items():
            sp = PLANTS_BY_ID.get(str(sid))
            if sp and sp.get("rarity") == "common":
                common_seed_total += max(0, int(cnt or 0))

    today = now_dt.strftime("%Y-%m-%d")
    study = house["study"]
    done_today = str(study.get("lastDate") or "") == today
    active_sess = study.get("activeSession") if isinstance(study.get("activeSession"), dict) else None
    if active_sess and str(active_sess.get("date") or "") != today:
        active_sess = None
        study["activeSession"] = None

    gb_list = list(house.get("guestbook") or [])
    gb_list.sort(key=lambda x: (0 if x.get("pinned") else 1, -(1 if x.get("at") else 0)))
    # Preserve pinned first, newest first within each group
    pinned_notes = [n for n in house.get("guestbook") or [] if isinstance(n, dict) and n.get("pinned")]
    normal_notes = [n for n in house.get("guestbook") or [] if isinstance(n, dict) and not n.get("pinned")]
    guestbook_out = (pinned_notes + normal_notes)[:40]

    return {
        "interior": {
            "roomTheme": inter.get("roomTheme") or "nordic",
            "rug": inter.get("rug") or "cream_circle",
            "lamp": inter.get("lamp") or "minimal_desk",
            "wallArt": inter.get("wallArt") or "math_geo",
            "indoorPlant": inter.get("indoorPlant") or "mini_cactus",
        },
        "interiorCatalog": interior_catalog_view,
        "items": {
            "miracle_water": int((house.get("items") or {}).get("miracle_water") or 0),
            "ward_charm": int((house.get("items") or {}).get("ward_charm") or 0),
        } if is_owner else {},
        "craftInfo": {
            "commonSeedTotal": common_seed_total,
            "fuseRequired": 3,
            "miracleWaterCost": CRAFT_MIRACLE_WATER_COST,
            "wardCharmCost": CRAFT_WARD_CHARM_COST,
            "wardCharmHours": WARD_CHARM_HOURS,
        } if is_owner else {},
        "guestbook": guestbook_out,
        "canSignGuestbook": not is_owner,
        "study": {
            "doneToday": done_today,
            "lastDate": study.get("lastDate"),
            "totalSessions": int(study.get("totalSessions") or 0),
            "totalMinutes": int(study.get("totalMinutes") or 0),
            "activeSession": active_sess if is_owner else None,
            "durations": [
                {"minutes": m, "reward": r}
                for m, r in STUDY_DURATION_REWARDS.items()
            ],
        },
        "showcase": build_house_showcase(db, owner_user, g),
    }


def update_house_interior(db: dict, user_id: str, payload: dict) -> tuple[dict | None, str | None]:
    g, _ = get_or_create_garden(db, user_id)
    house = _normalize_house(g)
    inter = house["interior"]
    action = str(payload.get("action") or "equip").strip().lower()
    item_id = str(payload.get("itemId") or "").strip()
    item = HOUSE_INTERIOR_BY_ID.get(item_id)
    if not item:
        return None, "Không tìm thấy món nội thất này."

    owned = inter.setdefault("owned", list(FREE_HOUSE_INTERIOR_IDS))
    cat = item["category"]
    val = item["value"]

    if action == "buy":
        if item_id not in owned:
            price = int(item.get("price") or 0)
            pts = int(g.get("points") or 0)
            if pts < price:
                return None, f"Cần {price} Giọt Nắng để mở khóa {item['name']} (hiện có {pts})."
            g["points"] = pts - price
            owned.append(item_id)
        inter[cat] = val
        g["updatedAt"] = now_iso()
        return {"action": "buy", "item": item, "pointsLeft": g["points"]}, None

    if action == "equip":
        if item_id not in owned:
            return None, "Bạn chưa sở hữu món nội thất này."
        inter[cat] = val
        g["updatedAt"] = now_iso()
        return {"action": "equip", "item": item}, None

    return None, "Hành động nội thất không hợp lệ."


def craft_house_item(db: dict, user_id: str, recipe: str) -> tuple[dict | None, str | None]:
    g, _ = get_or_create_garden(db, user_id)
    house = _normalize_house(g)
    items = house["items"]
    rec = str(recipe or "").strip().lower()

    if rec == "fuse_seeds":
        seeds = g.setdefault("seeds", {})
        common_pool = []
        for sid, cnt in list(seeds.items()):
            sp = PLANTS_BY_ID.get(str(sid))
            c = int(cnt or 0)
            if sp and sp.get("rarity") == "common" and c > 0:
                common_pool.append((sid, c))
        # Prefer consuming from largest duplicate stacks first
        common_pool.sort(key=lambda x: -x[1])
        total_common = sum(c for _, c in common_pool)
        if total_common < 3:
            return None, f"Cần ít nhất 3 hạt giống Thường để ghép (hiện có {total_common}/3)."

        need = 3
        consumed = []
        for sid, _c in common_pool:
            while need > 0 and int(seeds.get(sid) or 0) > 0:
                seeds[sid] = int(seeds[sid]) - 1
                if seeds[sid] <= 0:
                    seeds.pop(sid, None)
                consumed.append(PLANTS_BY_ID[sid]["name"])
                need -= 1
            if need <= 0:
                break

        # Roll a guaranteed Rare+ / Elite seed directly into the student's seed pouch!
        rolled = roll_species(tier="elite", min_rarity="rare")
        seeds[rolled["id"]] = int(seeds.get(rolled["id"]) or 0) + 1
        if rolled["id"] not in g["discovered"]:
            g["discovered"].append(rolled["id"])
        g["updatedAt"] = now_iso()
        return {
            "recipe": "fuse_seeds",
            "consumed": consumed,
            "rewardSpecies": {
                "id": rolled["id"],
                "name": rolled["name"],
                "rarity": rolled["rarity"],
                "rarityLabel": RARITY_META[rolled["rarity"]]["label"],
                "rarityColor": RARITY_META[rolled["rarity"]]["color"],
            },
        }, None

    if rec == "miracle_water":
        pts = int(g.get("points") or 0)
        if pts < CRAFT_MIRACLE_WATER_COST:
            return None, f"Cần {CRAFT_MIRACLE_WATER_COST} Giọt Nắng để pha Bình Nước Thần (hiện có {pts})."
        g["points"] = pts - CRAFT_MIRACLE_WATER_COST
        items["miracle_water"] = int(items.get("miracle_water") or 0) + 1
        g["updatedAt"] = now_iso()
        return {"recipe": "miracle_water", "cost": CRAFT_MIRACLE_WATER_COST, "count": items["miracle_water"]}, None

    if rec == "ward_charm":
        pts = int(g.get("points") or 0)
        if pts < CRAFT_WARD_CHARM_COST:
            return None, f"Cần {CRAFT_WARD_CHARM_COST} Giọt Nắng để chế Bùa Che Chở (hiện có {pts})."
        g["points"] = pts - CRAFT_WARD_CHARM_COST
        items["ward_charm"] = int(items.get("ward_charm") or 0) + 1
        g["updatedAt"] = now_iso()
        return {"recipe": "ward_charm", "cost": CRAFT_WARD_CHARM_COST, "count": items["ward_charm"]}, None

    return None, "Công thức chế tạo không hợp lệ."


def use_house_item_on_slot(db: dict, user_id: str, item_type: str, slot_index: int) -> tuple[dict | None, str | None]:
    g, _ = get_or_create_garden(db, user_id)
    house = _normalize_house(g)
    items = house["items"]
    itype = str(item_type or "").strip().lower()

    if slot_index < 0 or slot_index >= TOTAL_SLOTS:
        return None, "Ô trồng không hợp lệ."
    slot = g["slots"][slot_index]
    if not isinstance(slot, dict):
        return None, "Ô này đang trống — hãy trồng cây trước nhé!"

    if itype == "miracle_water":
        if int(items.get("miracle_water") or 0) <= 0:
            return None, "Bạn chưa có Bình Nước Thần — hãy vào nhà pha chế nhé!"
        res, err = water_slot(db, user_id, slot_index, bypass_cooldown=True)
        if err:
            return None, err
        items["miracle_water"] = max(0, int(items.get("miracle_water") or 0) - 1)
        g["updatedAt"] = now_iso()
        return {"itemType": "miracle_water", "remaining": items["miracle_water"], "waterResult": res}, None

    if itype == "ward_charm":
        if int(items.get("ward_charm") or 0) <= 0:
            return None, "Bạn chưa có Bùa Che Chở — hãy vào nhà chế tạo nhé!"
        now_dt = now_vn()
        cur_until = parse_iso(slot.get("wardUntil"))
        base_dt = cur_until if (cur_until is not None and cur_until > now_dt) else now_dt
        new_until = base_dt + timedelta(hours=WARD_CHARM_HOURS)
        slot["wardUntil"] = new_until.isoformat(timespec="seconds")
        items["ward_charm"] = max(0, int(items.get("ward_charm") or 0) - 1)
        g["updatedAt"] = now_dt.isoformat(timespec="seconds")
        return {
            "itemType": "ward_charm",
            "slotIndex": slot_index,
            "wardUntil": slot["wardUntil"],
            "remaining": items["ward_charm"],
        }, None

    return None, "Vật phẩm không hợp lệ."


def manage_house_guestbook(db: dict, actor_user: dict, owner_user: dict, payload: dict) -> tuple[dict | None, str | None]:
    actor_id = str(actor_user.get("id") or "")
    owner_id = str(owner_user.get("id") or "")
    is_owner = actor_id == owner_id
    g, _ = get_or_create_garden(db, owner_id)
    house = _normalize_house(g)
    gb = house["guestbook"]
    action = str(payload.get("action") or "sign").strip().lower()

    if action == "sign":
        if is_owner:
            return None, "Sổ lưu bút dành cho bạn bè ghé thăm nhà để lại lời nhắn!"
        text = " ".join(str(payload.get("text") or "").strip().split())
        if not text:
            return None, "Hãy nhập lời nhắn vui vẻ trước khi ký lưu bút nhé!"
        if len(text) > 140:
            return None, "Lời nhắn tối đa 140 ký tự."
        sticker = str(payload.get("sticker") or "heart").strip().lower()
        if sticker not in GUESTBOOK_STICKERS:
            sticker = "heart"
        today = today_vn_str()
        now_str = now_iso()
        author_name = str(actor_user.get("fullName") or actor_user.get("username") or "Bạn học")
        author_class = str(actor_user.get("className") or "")

        # Update if same friend already signed today, else insert new note
        existing = next(
            (n for n in gb if isinstance(n, dict) and str(n.get("authorId")) == actor_id and str(n.get("date")) == today),
            None,
        )
        if existing:
            existing["text"] = text
            existing["sticker"] = sticker
            existing["at"] = now_str
            note_out = existing
        else:
            note_out = {
                "id": gen_sg_id("gb"),
                "authorId": actor_id,
                "authorName": author_name,
                "authorClass": author_class,
                "text": text,
                "sticker": sticker,
                "date": today,
                "at": now_str,
                "pinned": False,
            }
            gb.insert(0, note_out)
            house["guestbook"] = gb[:40]
        g["updatedAt"] = now_str
        return {"action": "sign", "note": note_out}, None

    note_id = str(payload.get("noteId") or "").strip()
    if not is_owner:
        return None, "Chỉ chủ nhà mới có thể ghim hoặc xóa lưu bút."

    if action == "pin":
        target = next((n for n in gb if isinstance(n, dict) and str(n.get("id")) == note_id), None)
        if not target:
            return None, "Không tìm thấy lời nhắn này."
        target["pinned"] = not bool(target.get("pinned"))
        g["updatedAt"] = now_iso()
        return {"action": "pin", "noteId": note_id, "pinned": target["pinned"]}, None

    if action == "delete":
        before = len(gb)
        house["guestbook"] = [n for n in gb if not (isinstance(n, dict) and str(n.get("id")) == note_id)]
        if len(house["guestbook"]) == before:
            return None, "Không tìm thấy lời nhắn này."
        g["updatedAt"] = now_iso()
        return {"action": "delete", "noteId": note_id}, None

    return None, "Hành động lưu bút không hợp lệ."


def start_house_study(db: dict, user_id: str, duration_min: int) -> tuple[dict | None, str | None]:
    if duration_min not in STUDY_DURATION_REWARDS:
        return None, "Chỉ hỗ trợ mốc tập trung 20, 25 hoặc 30 phút."
    g, _ = get_or_create_garden(db, user_id)
    house = _normalize_house(g)
    study = house["study"]
    today = today_vn_str()
    if str(study.get("lastDate") or "") == today:
        return None, "Hôm nay bạn đã hoàn thành phiên tập trung rồi! Ngày mai quay lại học tiếp nhé."

    sess = {
        "startedAt": now_iso(),
        "durationMin": duration_min,
        "reward": STUDY_DURATION_REWARDS[duration_min],
        "date": today,
    }
    study["activeSession"] = sess
    g["updatedAt"] = now_iso()
    return {"session": sess}, None


def complete_house_study(db: dict, user_id: str, duration_min: int) -> tuple[dict | None, str | None]:
    if duration_min not in STUDY_DURATION_REWARDS:
        return None, "Mốc tập trung không hợp lệ."
    g, _ = get_or_create_garden(db, user_id)
    house = _normalize_house(g)
    study = house["study"]
    today = today_vn_str()
    if str(study.get("lastDate") or "") == today:
        return None, "Hôm nay bạn đã nhận thưởng phiên tập trung rồi!"

    active = study.get("activeSession") if isinstance(study.get("activeSession"), dict) else None
    if not active or str(active.get("date") or "") != today:
        return None, "Chưa có phiên tập trung hợp lệ hôm nay — hãy bấm Bắt đầu trước nhé!"

    sess_min = int(active.get("durationMin") or duration_min)
    if sess_min not in STUDY_DURATION_REWARDS:
        sess_min = duration_min
    started_dt = parse_iso(active.get("startedAt"))
    now_dt = now_vn()
    if started_dt is not None:
        elapsed = (now_dt - started_dt).total_seconds()
        # Allow a tiny 20s tolerance for client timer drift
        if elapsed < sess_min * 60 - 20:
            rem_min = max(1, int((sess_min * 60 - elapsed + 59) // 60))
            return None, f"Phiên tập trung chưa đủ thời gian (còn khoảng {rem_min} phút nữa)!"

    reward = STUDY_DURATION_REWARDS[sess_min]
    g["points"] = int(g.get("points") or 0) + reward
    study["lastDate"] = today
    study["totalSessions"] = int(study.get("totalSessions") or 0) + 1
    study["totalMinutes"] = int(study.get("totalMinutes") or 0) + sess_min
    study["activeSession"] = None
    g["updatedAt"] = now_dt.isoformat(timespec="seconds")
    return {
        "durationMin": sess_min,
        "pointsEarned": reward,
        "totalSessions": study["totalSessions"],
        "totalMinutes": study["totalMinutes"],
    }, None
